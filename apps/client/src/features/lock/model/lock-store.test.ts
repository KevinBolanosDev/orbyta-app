import { act } from '@testing-library/react-native';

import { setAuthRepository, useSessionStore, type AuthRepository } from '@/entities/session';

import { createPinRepository, type PinRepository } from '../api/pin-repository';

import { NO_ATTEMPTS } from './lock-rules';
import {
  createPin,
  finishPinSetup,
  forgotPin,
  loadLock,
  noteAppState,
  resetLock,
  setPinRepository,
  submitPin,
  unlockWithBiometrics,
  useLockStore,
  withAutoLockSuspended,
} from './lock-store';

function memoryRepository(): PinRepository {
  const data = new Map<string, string>();
  return createPinRepository({
    get: (key) => Promise.resolve(data.get(key) ?? null),
    set: (key, value) => {
      data.set(key, value);
      return Promise.resolve();
    },
    remove: (key) => {
      data.delete(key);
      return Promise.resolve();
    },
  });
}

const status = () => useLockStore.getState().status;

describe('lock store', () => {
  let repository: PinRepository;

  beforeEach(() => {
    repository = memoryRepository();
    setPinRepository(repository);
    resetLock();
  });

  it('asks for a PIN when the account has none and finishes the setup', async () => {
    await loadLock('u1', { lockIfPin: true });
    expect(status()).toBe('setup');

    await createPin('2580');
    expect(status()).toBe('setup');
    finishPinSetup();
    expect(status()).toBe('unlocked');
    expect(await repository.verifyPin('u1', '2580')).toBe(true);
  });

  it('locks on open with a PIN, but not right after signing in', async () => {
    await repository.savePin('u1', '2580');
    await loadLock('u1', { lockIfPin: true });
    expect(status()).toBe('locked');
    await loadLock('u1', { lockIfPin: false });
    expect(status()).toBe('unlocked');
  });

  it('asks to create a PIN when the saved one cannot be read', async () => {
    setPinRepository({
      ...repository,
      hasPin: () => Promise.reject(new Error('keystore')),
      readAttempts: () => Promise.reject(new Error('keystore')),
    });
    await loadLock('u1', { lockIfPin: true });
    expect(useLockStore.getState()).toMatchObject({ status: 'setup', attempts: NO_ATTEMPTS });
  });

  it('unlocks with the right PIN and counts the wrong ones', async () => {
    await repository.savePin('u1', '2580');
    await loadLock('u1', { lockIfPin: true });
    const now = 5_000_000;

    for (let index = 0; index < 4; index += 1) {
      expect(await submitPin('1111', now)).toBe('wrong');
    }
    expect(await submitPin('1111', now)).toBe('wrong');
    expect(useLockStore.getState().attempts).toEqual({ failures: 5, lockedUntil: now + 30_000 });
    // La espera se guarda: sobrevive a cerrar la app.
    expect(await repository.readAttempts()).toEqual({ failures: 5, lockedUntil: now + 30_000 });

    // Durante la espera ni siquiera se compara.
    expect(await submitPin('2580', now + 1_000)).toBe('wait');
    expect(await submitPin('2580', now + 30_000)).toBe('ok');
    expect(status()).toBe('unlocked');
    expect(await repository.readAttempts()).toEqual(NO_ATTEMPTS);
  });

  it('reports a storage error without counting it as a failure', async () => {
    await loadLock('u1', { lockIfPin: true });
    setPinRepository({ ...repository, verifyPin: () => Promise.reject(new Error('keystore')) });
    expect(await submitPin('2580')).toBe('error');
    expect(useLockStore.getState().attempts).toEqual(NO_ATTEMPTS);
  });

  it('unlocks with biometrics and clears the failures', async () => {
    await repository.savePin('u1', '2580');
    await loadLock('u1', { lockIfPin: true });
    await submitPin('1111');
    await unlockWithBiometrics();
    expect(useLockStore.getState()).toMatchObject({ status: 'unlocked', attempts: NO_ATTEMPTS });
    expect(await repository.readAttempts()).toEqual(NO_ATTEMPTS);
  });

  it('fails to save a PIN without a signed-in account', async () => {
    await expect(createPin('2580')).rejects.toThrow('no account');
  });

  it('forgets the PIN and signs out', async () => {
    const signOut = jest.fn(() => Promise.resolve());
    setAuthRepository({ signOut } as unknown as AuthRepository);
    useSessionStore.setState({
      status: 'signedIn',
      user: { id: 'u1', name: 'Ana', email: 'ana@correo.co', providers: ['password'] },
    });
    await repository.savePin('u1', '2580');
    await loadLock('u1', { lockIfPin: true });

    await act(() => forgotPin());
    expect(signOut).toHaveBeenCalled();
    expect(status()).toBe('off');
    expect(useSessionStore.getState().status).toBe('signedOut');
    expect(await repository.hasPin('u1')).toBe(false);
  });

  describe('auto lock', () => {
    beforeEach(async () => {
      await repository.savePin('u1', '2580');
      await loadLock('u1', { lockIfPin: false });
    });

    it('locks when coming back after the chosen minutes', () => {
      noteAppState('background', 1, 0);
      noteAppState('inactive', 1, 10_000);
      noteAppState('active', 1, 59_000);
      expect(status()).toBe('unlocked');

      noteAppState('background', 1, 100_000);
      noteAppState('active', 1, 160_000);
      expect(status()).toBe('locked');
    });

    it('locks at once with "immediately", already in the background', () => {
      noteAppState('background', 0, 0);
      expect(status()).toBe('locked');
    });

    it('does nothing while locked or without a session', () => {
      resetLock();
      noteAppState('background', 0, 0);
      expect(status()).toBe('off');
    });

    it('ignores the background while the biometric prompt is open', async () => {
      await withAutoLockSuspended(() => {
        noteAppState('background', 0, 0);
        return Promise.resolve();
      });
      expect(status()).toBe('unlocked');
      // Después vuelve a contar.
      noteAppState('background', 0, 0);
      expect(status()).toBe('locked');
    });
  });
});
