// Reglas puras del bloqueo (ADR 0024): espera progresiva tras fallar el PIN y bloqueo automático
// al volver de segundo plano. Reciben la hora como dato para poder probarlas sin reloj.

/** Fallos del PIN y hasta cuándo hay que esperar. Se guarda: sobrevive a cerrar la app. */
export interface PinAttempts {
  failures: number;
  /** Fin de la espera (ms desde 1970), o `null` si se puede intentar ya. */
  lockedUntil: number | null;
}

export const NO_ATTEMPTS: PinAttempts = { failures: 0, lockedUntil: null };

/** Intentos antes de la primera espera (GLB-02: "5 intentos fallidos → espera progresiva"). */
export const FREE_ATTEMPTS = 5;

/** Esperas tras el 5.º fallo, el 6.º, el 7.º… La última se repite. */
export const LOCKOUT_STEPS_MS = [30_000, 60_000, 5 * 60_000, 15 * 60_000, 60 * 60_000] as const;

/** Espera que deja el fallo número `failures` (0 mientras quedan intentos libres). */
export function lockoutDelayMs(failures: number): number {
  if (failures < FREE_ATTEMPTS) return 0;
  const step = Math.min(failures - FREE_ATTEMPTS, LOCKOUT_STEPS_MS.length - 1);
  return LOCKOUT_STEPS_MS[step] ?? 0;
}

export function registerFailure(attempts: PinAttempts, now: number): PinAttempts {
  const failures = attempts.failures + 1;
  const delay = lockoutDelayMs(failures);
  return { failures, lockedUntil: delay > 0 ? now + delay : null };
}

/** Milisegundos que faltan para poder intentar otra vez (0 = ya se puede). */
export function remainingLockoutMs(attempts: PinAttempts, now: number): number {
  return attempts.lockedUntil === null ? 0 : Math.max(attempts.lockedUntil - now, 0);
}

/** Intentos que quedan antes de la primera espera (0 cuando ya empezaron las esperas). */
export function attemptsLeft(attempts: PinAttempts): number {
  return Math.max(FREE_ATTEMPTS - attempts.failures, 0);
}

/**
 * `true` si al volver hay que pedir el desbloqueo: pasó en segundo plano al menos el tiempo elegido
 * en GLB-11 (0 = inmediato). Sin hora de salida (no se fue a segundo plano) no bloquea.
 */
export function shouldLockOnReturn(
  backgroundAt: number | null,
  now: number,
  autoLockMinutes: number,
): boolean {
  if (backgroundAt === null) return false;
  return now - backgroundAt >= autoLockMinutes * 60_000;
}

/** Espera restante como "0:30" o "14:05" (redondea hacia arriba: nunca muestra 0:00 esperando). */
export function formatWait(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes)}:${String(seconds).padStart(2, '0')}`;
}
