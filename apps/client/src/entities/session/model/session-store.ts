import { create } from 'zustand';

import { secureStorage } from '@/shared/lib';

import type { AuthRepository, PasswordResetRequest, SignUpInput } from '../api/auth-repository';
import { createLocalAuthRepository } from '../api/local-auth-repository';

import type { User } from './user';

// Sesión de la app: el usuario actual y si ya se leyó lo guardado. Las acciones pasan por el
// repositorio activo (ADR 0023); application/ espera a `restoreSession` antes de ocultar la splash
// y el guard de rutas lee `useIsSignedIn`.

export type SessionStatus = 'restoring' | 'signedOut' | 'signedIn';

interface SessionState {
  status: SessionStatus;
  user: User | null;
}

export const useSessionStore = create<SessionState>()(() => ({
  status: 'restoring',
  user: null,
}));

let repository: AuthRepository = createLocalAuthRepository({ storage: secureStorage });

/** Cambia el adaptador activo: las pruebas usan uno en memoria y B1 el de Supabase. */
export function setAuthRepository(next: AuthRepository): void {
  repository = next;
}

function signedIn(user: User): User {
  useSessionStore.setState({ status: 'signedIn', user });
  return user;
}

/** Lee la sesión guardada (una vez al arrancar). Si falla, la app arranca sin sesión. */
export async function restoreSession(): Promise<User | null> {
  try {
    const user = await repository.restore();
    useSessionStore.setState({ status: user ? 'signedIn' : 'signedOut', user });
    return user;
  } catch {
    useSessionStore.setState({ status: 'signedOut', user: null });
    return null;
  }
}

export async function signIn(email: string, password: string): Promise<User> {
  return signedIn(await repository.signIn(email, password));
}

export async function signUp(input: SignUpInput): Promise<User> {
  return signedIn(await repository.signUp(input));
}

export async function signInWithGoogle(): Promise<User> {
  return signedIn(await repository.signInWithGoogle());
}

export async function signOut(): Promise<void> {
  await repository.signOut();
  useSessionStore.setState({ status: 'signedOut', user: null });
}

export function requestPasswordReset(email: string): Promise<PasswordResetRequest> {
  return repository.requestPasswordReset(email);
}

export function resetPassword(token: string, password: string): Promise<void> {
  return repository.resetPassword(token, password);
}

/** Cambia el nombre y lo muestra al instante (saludos, avatar, perfil). */
export async function updateName(name: string): Promise<User> {
  return signedIn(await repository.updateName(name));
}

/** Cambia (o crea, si la cuenta solo entra con Google) la contraseña; la sesión sigue abierta. */
export async function changePassword(current: string | null, next: string): Promise<User> {
  return signedIn(await repository.changePassword(current, next));
}

/** `true` con una sesión iniciada. Mientras se restaura, `false` (la splash sigue visible). */
export function useIsSignedIn(): boolean {
  return useSessionStore((state) => state.status === 'signedIn');
}

/** Cuenta actual, o `null` sin sesión. */
export function useCurrentUser(): User | null {
  return useSessionStore((state) => state.user);
}
