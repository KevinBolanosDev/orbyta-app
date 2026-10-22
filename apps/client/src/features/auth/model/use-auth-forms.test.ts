import { act, renderHook } from '@testing-library/react-native';

import { AuthError, setAuthRepository, type AuthRepository, type User } from '@/entities/session';

import {
  formatCountdown,
  RESEND_COOLDOWN_SECONDS,
  useRecoverForm,
  useResetForm,
  useSignInForm,
  useSignUpForm,
} from './use-auth-forms';

const USER: User = { id: 'u1', name: 'Ana', email: 'ana@correo.co', providers: ['password'] };

function fakeRepository(overrides: Partial<AuthRepository> = {}): AuthRepository {
  return {
    restore: jest.fn(() => Promise.resolve(null)),
    signIn: jest.fn(() => Promise.resolve(USER)),
    signUp: jest.fn(() => Promise.resolve(USER)),
    signInWithGoogle: jest.fn(() => Promise.resolve(USER)),
    signOut: jest.fn(() => Promise.resolve()),
    requestPasswordReset: jest.fn(() => Promise.resolve({ devLink: '/reset-password?token=t' })),
    resetPassword: jest.fn(() => Promise.resolve()),
    updateName: jest.fn((name: string) => Promise.resolve({ ...USER, name })),
    changePassword: jest.fn(() => Promise.resolve(USER)),
    ...overrides,
  };
}

describe('auth forms', () => {
  it('formats the resend countdown', () => {
    expect(formatCountdown(60)).toBe('1:00');
    expect(formatCountdown(45)).toBe('0:45');
    expect(formatCountdown(5)).toBe('0:05');
  });

  it('sign in: validates locally and reports repository errors on the form', async () => {
    const repository = fakeRepository({
      signIn: () => Promise.reject(new AuthError('AUTH_INVALID_CREDENTIALS')),
      signInWithGoogle: () => Promise.reject(new Error('popup closed')),
    });
    setAuthRepository(repository);
    const { result } = await renderHook(() => useSignInForm());

    await act(() => result.current.submit());
    expect(result.current.error).toEqual({ field: 'email', key: 'auth.errors.AUTH_INVALID_EMAIL' });

    await act(() => {
      result.current.setEmail('ana@correo.co');
    });
    await act(() => result.current.submit());
    expect(result.current.error?.key).toBe('auth.errors.AUTH_INVALID_CREDENTIALS');

    await act(() => {
      result.current.clearError();
      result.current.setPassword('Mala2026!');
    });
    await act(() => result.current.submit());
    expect(result.current.error).toEqual({
      field: 'form',
      key: 'auth.errors.AUTH_INVALID_CREDENTIALS',
    });

    await act(() => result.current.continueWithGoogle());
    expect(result.current.error?.key).toBe('auth.errors.AUTH_STORAGE');
    expect(result.current.submitting).toBe(false);
  });

  it('sign up: checks each field in order and then the terms', async () => {
    const repository = fakeRepository();
    setAuthRepository(repository);
    const { result } = await renderHook(() => useSignUpForm());

    await act(() => result.current.submit());
    expect(result.current.error?.field).toBe('name');

    await act(() => {
      result.current.setName('Ana');
    });
    await act(() => result.current.submit());
    expect(result.current.error?.field).toBe('email');

    await act(() => {
      result.current.setEmail('ana@correo.co');
      result.current.setPassword('corta');
    });
    await act(() => result.current.submit());
    expect(result.current.error?.field).toBe('password');
    expect(result.current.rules).toEqual({ length: false, number: false, symbol: false });

    await act(() => {
      result.current.setPassword('Ana2026!');
    });
    await act(() => result.current.submit());
    expect(result.current.error?.key).toBe('auth.errors.termsRequired');
    expect(repository.signUp).not.toHaveBeenCalled();

    await act(() => {
      result.current.setAcceptedTerms(true);
    });
    await act(() => result.current.submit());
    expect(repository.signUp).toHaveBeenCalledWith({
      name: 'Ana',
      email: 'ana@correo.co',
      password: 'Ana2026!',
    });
    await act(() => result.current.continueWithGoogle());
    expect(repository.signInWithGoogle).toHaveBeenCalled();
  });

  it('recover: sends the link, counts down and resends', async () => {
    jest.useFakeTimers();
    const repository = fakeRepository();
    setAuthRepository(repository);
    const { result } = await renderHook(() => useRecoverForm());

    // Sin correo enviado, reenviar no hace nada.
    await act(() => result.current.resend());
    expect(repository.requestPasswordReset).not.toHaveBeenCalled();

    await act(() => result.current.submit());
    expect(result.current.error?.field).toBe('email');

    await act(() => {
      result.current.setEmail(' ana@correo.co ');
    });
    await act(() => result.current.submit());
    expect(result.current.sentTo).toBe('ana@correo.co');
    expect(result.current.devLink).toBe('/reset-password?token=t');
    expect(result.current.resendIn).toBe(RESEND_COOLDOWN_SECONDS);

    // Un segundo por vez: cada paso de la cuenta programa el siguiente después de pintar.
    for (let second = 0; second < 3; second += 1) {
      await act(() => {
        jest.advanceTimersByTime(1000);
      });
    }
    expect(result.current.resendIn).toBe(RESEND_COOLDOWN_SECONDS - 3);

    await act(() => result.current.resend());
    expect(repository.requestPasswordReset).toHaveBeenCalledTimes(2);
    jest.useRealTimers();
  });

  it('recover: keeps no link when the repository sends a real email', async () => {
    setAuthRepository(fakeRepository({ requestPasswordReset: () => Promise.resolve({}) }));
    const { result } = await renderHook(() => useRecoverForm());
    await act(() => {
      result.current.setEmail('ana@correo.co');
    });
    await act(() => result.current.submit());
    expect(result.current.devLink).toBeNull();
  });

  it('reset: validates the password and reports an expired link', async () => {
    setAuthRepository(
      fakeRepository({ resetPassword: () => Promise.reject(new AuthError('AUTH_RESET_EXPIRED')) }),
    );
    const { result } = await renderHook(() => useResetForm('t'));

    await act(() => result.current.submit());
    expect(result.current.error?.field).toBe('password');

    await act(() => {
      result.current.setPassword('Nueva2026!');
    });
    await act(() => result.current.submit());
    expect(result.current.error).toEqual({ field: 'form', key: 'auth.errors.AUTH_RESET_EXPIRED' });
    expect(result.current.done).toBe(false);
  });

  it('reset: finishes with a valid link', async () => {
    setAuthRepository(fakeRepository());
    const { result } = await renderHook(() => useResetForm('t'));
    await act(() => {
      result.current.setPassword('Nueva2026!');
    });
    await act(() => result.current.submit());
    expect(result.current.done).toBe(true);
  });
});
