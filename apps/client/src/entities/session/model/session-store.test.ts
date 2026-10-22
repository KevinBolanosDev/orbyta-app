import { act, renderHook } from '@testing-library/react-native';

import type { AuthRepository } from '../api/auth-repository';

import {
  changePassword,
  requestPasswordReset,
  resetPassword,
  restoreSession,
  setAuthRepository,
  signIn,
  signInWithGoogle,
  signOut,
  signUp,
  updateName,
  useCurrentUser,
  useIsSignedIn,
  useSessionStore,
} from './session-store';
import { AuthError, authErrorCode, type User } from './user';

const USER: User = { id: 'u1', name: 'Ana', email: 'ana@correo.co', providers: ['password'] };

function fakeRepository(overrides: Partial<AuthRepository> = {}): AuthRepository {
  return {
    restore: jest.fn(() => Promise.resolve(null)),
    signIn: jest.fn(() => Promise.resolve(USER)),
    signUp: jest.fn(() => Promise.resolve(USER)),
    signInWithGoogle: jest.fn(() => Promise.resolve<User>({ ...USER, providers: ['google'] })),
    signOut: jest.fn(() => Promise.resolve()),
    requestPasswordReset: jest.fn(() => Promise.resolve({ devLink: '/reset-password?token=t' })),
    resetPassword: jest.fn(() => Promise.resolve()),
    updateName: jest.fn((name: string) => Promise.resolve({ ...USER, name })),
    changePassword: jest.fn(() => Promise.resolve(USER)),
    ...overrides,
  };
}

describe('session store', () => {
  beforeEach(() => {
    useSessionStore.setState({ status: 'restoring', user: null });
  });

  it('restores a saved session or starts signed out', async () => {
    setAuthRepository(fakeRepository({ restore: () => Promise.resolve(USER) }));
    await expect(restoreSession()).resolves.toEqual(USER);
    expect(useSessionStore.getState()).toEqual({ status: 'signedIn', user: USER });

    setAuthRepository(fakeRepository());
    await restoreSession();
    expect(useSessionStore.getState().status).toBe('signedOut');
  });

  it('starts signed out when the storage fails', async () => {
    setAuthRepository(fakeRepository({ restore: () => Promise.reject(new Error('down')) }));
    await expect(restoreSession()).resolves.toBeNull();
    expect(useSessionStore.getState().status).toBe('signedOut');
  });

  it('signs in, up and with Google, and signs out', async () => {
    const repository = fakeRepository();
    setAuthRepository(repository);
    const { result } = await renderHook(() => ({
      signedIn: useIsSignedIn(),
      user: useCurrentUser(),
    }));
    expect(result.current.signedIn).toBe(false);

    await act(async () => {
      await signIn('ana@correo.co', 'Cafe2026!');
    });
    expect(result.current).toEqual({ signedIn: true, user: USER });

    await act(async () => {
      await signOut();
    });
    expect(result.current).toEqual({ signedIn: false, user: null });

    await act(async () => {
      await signUp({ name: 'Ana', email: 'ana@correo.co', password: 'Cafe2026!' });
      await signInWithGoogle();
    });
    expect(result.current.user?.providers).toEqual(['google']);
    await expect(requestPasswordReset('ana@correo.co')).resolves.toEqual({
      devLink: '/reset-password?token=t',
    });
    await resetPassword('t', 'Nueva2026!');
    expect(repository.resetPassword).toHaveBeenCalledWith('t', 'Nueva2026!');
  });

  it('updates the account on screen after changing the name or the password', async () => {
    const repository = fakeRepository();
    setAuthRepository(repository);
    await act(async () => {
      await updateName('Ana María');
    });
    expect(useSessionStore.getState().user?.name).toBe('Ana María');
    await act(async () => {
      await changePassword('Cafe2026!', 'Nueva2026!');
    });
    expect(repository.changePassword).toHaveBeenCalledWith('Cafe2026!', 'Nueva2026!');
    expect(useSessionStore.getState().status).toBe('signedIn');
  });

  it('keeps the session untouched when sign-in fails', async () => {
    setAuthRepository(
      fakeRepository({ signIn: () => Promise.reject(new AuthError('AUTH_INVALID_CREDENTIALS')) }),
    );
    await expect(signIn('ana@correo.co', 'mala')).rejects.toThrow('AUTH_INVALID_CREDENTIALS');
    expect(useSessionStore.getState().status).toBe('restoring');
  });

  it('turns unknown failures into a storage error code', () => {
    expect(authErrorCode(new AuthError('AUTH_EMAIL_IN_USE'))).toBe('AUTH_EMAIL_IN_USE');
    expect(authErrorCode(new Error('disk'))).toBe('AUTH_STORAGE');
  });
});
