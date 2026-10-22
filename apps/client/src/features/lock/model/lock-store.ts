import { create } from 'zustand';

import { signOut } from '@/entities/session';
import { secureStorage } from '@/shared/lib';

import { createPinRepository, type PinRepository } from '../api/pin-repository';

import {
  NO_ATTEMPTS,
  registerFailure,
  remainingLockoutMs,
  shouldLockOnReturn,
  type PinAttempts,
} from './lock-rules';

// Bloqueo local (ADR 0024, GLB-02). Máquina de estados chica sobre la sesión:
//   off      sin sesión: no hay nada que bloquear.
//   setup    con sesión y sin PIN: hay que crearlo antes de seguir.
//   locked   con PIN y bloqueada: al abrir la app o al volver tras el tiempo elegido.
//   unlocked con PIN y desbloqueada.
// application/ lo muestra como una capa encima de toda la app (las pantallas siguen montadas).

export type LockStatus = 'off' | 'setup' | 'locked' | 'unlocked';

interface LockState {
  status: LockStatus;
  /** Cuenta del PIN activo; `null` sin sesión. */
  userId: string | null;
  attempts: PinAttempts;
  /** Cuándo pasó la app a segundo plano, para el bloqueo automático. */
  backgroundAt: number | null;
}

const INITIAL: LockState = {
  status: 'off',
  userId: null,
  attempts: NO_ATTEMPTS,
  backgroundAt: null,
};

export const useLockStore = create<LockState>()(() => INITIAL);

let repository: PinRepository = createPinRepository(secureStorage);

/** Cambia dónde se guarda el PIN (las pruebas usan uno en memoria). */
export function setPinRepository(next: PinRepository): void {
  repository = next;
}

/** Pausas del bloqueo automático en curso (el diálogo de biometría puede mandar la app atrás). */
let suspensions = 0;

/**
 * Lee el PIN de la cuenta. Al abrir la app con sesión (`lockIfPin`) queda bloqueada; justo después
 * de entrar con la contraseña, no. Sin PIN, pide crearlo. Si no se puede leer, pide crearlo.
 */
export async function loadLock(userId: string, { lockIfPin }: { lockIfPin: boolean }) {
  const [hasPin, attempts] = await Promise.all([
    repository.hasPin(userId).catch(() => false),
    repository.readAttempts().catch(() => NO_ATTEMPTS),
  ]);
  const status: LockStatus = !hasPin ? 'setup' : lockIfPin ? 'locked' : 'unlocked';
  useLockStore.setState({ status, userId, attempts, backgroundAt: null });
}

/** Sin sesión: no hay bloqueo. El PIN guardado sigue para cuando esa cuenta vuelva a entrar. */
export function resetLock(): void {
  useLockStore.setState(INITIAL);
}

function currentUserId(): string {
  const { userId } = useLockStore.getState();
  if (userId === null) throw new Error('Lock: no account to protect');
  return userId;
}

/** Guarda el PIN nuevo de la cuenta. La creación termina con `finishPinSetup`. */
export async function createPin(pin: string): Promise<void> {
  await repository.savePin(currentUserId(), pin);
  useLockStore.setState({ attempts: NO_ATTEMPTS });
}

export function finishPinSetup(): void {
  useLockStore.setState({ status: 'unlocked', backgroundAt: null });
}

/** `error`: no se pudo leer el PIN guardado (no cuenta como fallo). */
export type PinResult = 'ok' | 'wrong' | 'wait' | 'error';

/** Compara el PIN. Cada fallo cuenta y se guarda; tras 5, hay que esperar (lock-rules). */
export async function submitPin(pin: string, now: number = Date.now()): Promise<PinResult> {
  const { attempts } = useLockStore.getState();
  if (remainingLockoutMs(attempts, now) > 0) return 'wait';

  let matches: boolean;
  try {
    matches = await repository.verifyPin(currentUserId(), pin);
  } catch {
    return 'error';
  }
  if (matches) {
    await unlocked();
    return 'ok';
  }
  const next = registerFailure(attempts, now);
  useLockStore.setState({ attempts: next });
  await repository.writeAttempts(next).catch(() => undefined);
  return 'wrong';
}

/** La biometría del sistema ya identificó a la persona. */
export function unlockWithBiometrics(): Promise<void> {
  return unlocked();
}

async function unlocked(): Promise<void> {
  const hadFailures = useLockStore.getState().attempts.failures > 0;
  useLockStore.setState({ status: 'unlocked', attempts: NO_ATTEMPTS, backgroundAt: null });
  if (hadFailures) await repository.writeAttempts(NO_ATTEMPTS).catch(() => undefined);
}

/** "¿Olvidaste tu PIN?": borra el PIN y cierra la sesión. Se entra con la contraseña y se crea otro. */
export async function forgotPin(): Promise<void> {
  await repository.clearPin().catch(() => undefined);
  resetLock();
  await signOut();
}

/**
 * Bloqueo automático (GLB-11). Al pasar a segundo plano se anota la hora; con "inmediato" se
 * bloquea ahí mismo, así al volver no se alcanza a ver nada. Al volver, se bloquea si pasó el
 * tiempo elegido. `inactive` (iOS: centro de control, diálogo de Face ID) no cuenta.
 */
export function noteAppState(state: string, autoLockMinutes: number, now: number = Date.now()) {
  const { status, backgroundAt } = useLockStore.getState();
  if (status !== 'unlocked' || suspensions > 0) return;
  if (state === 'background') {
    useLockStore.setState(
      autoLockMinutes === 0 ? { status: 'locked', backgroundAt: null } : { backgroundAt: now },
    );
  } else if (state === 'active' && backgroundAt !== null) {
    const lock = shouldLockOnReturn(backgroundAt, now, autoLockMinutes);
    useLockStore.setState(lock ? { status: 'locked', backgroundAt: null } : { backgroundAt: null });
  }
}

/**
 * Corre `task` sin bloqueo automático: el diálogo de biometría del sistema puede mandar la app a
 * segundo plano y, con "inmediato", la bloquearía al volver.
 */
export async function withAutoLockSuspended<T>(task: () => Promise<T>): Promise<T> {
  suspensions += 1;
  useLockStore.setState({ backgroundAt: null });
  try {
    return await task();
  } finally {
    suspensions -= 1;
  }
}

export function useLockStatus(): LockStatus {
  return useLockStore((state) => state.status);
}

export function usePinAttempts(): PinAttempts {
  return useLockStore((state) => state.attempts);
}
