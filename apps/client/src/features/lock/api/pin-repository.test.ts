import type { KeyValueStorage } from '@/entities/session';

import { createPinRepository, LOCK_STORAGE_KEYS } from './pin-repository';

function memoryStorage(): KeyValueStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    get: (key) => Promise.resolve(data.get(key) ?? null),
    set: (key, value) => {
      data.set(key, value);
      return Promise.resolve();
    },
    remove: (key) => {
      data.delete(key);
      return Promise.resolve();
    },
  };
}

describe('pin repository', () => {
  it('keeps only a salted hash of the PIN, for one account', async () => {
    const storage = memoryStorage();
    const repository = createPinRepository(storage);
    expect(await repository.hasPin('u1')).toBe(false);

    await repository.savePin('u1', '2580');
    const raw = storage.data.get(LOCK_STORAGE_KEYS.pin) ?? '';
    expect(raw).not.toContain('2580');
    expect(JSON.parse(raw)).toMatchObject({ userId: 'u1', hash: { algorithm: 'sha256' } });

    expect(await repository.hasPin('u1')).toBe(true);
    expect(await repository.verifyPin('u1', '2580')).toBe(true);
    expect(await repository.verifyPin('u1', '1357')).toBe(false);
    // Otra cuenta en el mismo equipo no usa ese PIN.
    expect(await repository.hasPin('u2')).toBe(false);
    expect(await repository.verifyPin('u2', '2580')).toBe(false);
  });

  it('saves the failures and clears them with a new PIN or when the PIN is forgotten', async () => {
    const storage = memoryStorage();
    const repository = createPinRepository(storage);
    expect(await repository.readAttempts()).toEqual({ failures: 0, lockedUntil: null });

    await repository.writeAttempts({ failures: 5, lockedUntil: 123 });
    expect(await repository.readAttempts()).toEqual({ failures: 5, lockedUntil: 123 });

    await repository.savePin('u1', '2580');
    expect(await repository.readAttempts()).toEqual({ failures: 0, lockedUntil: null });

    await repository.writeAttempts({ failures: 2, lockedUntil: null });
    await repository.clearPin();
    expect(await repository.hasPin('u1')).toBe(false);
    expect(storage.data.size).toBe(0);
  });

  it('treats broken saved data as missing', async () => {
    const storage = memoryStorage();
    storage.data.set(LOCK_STORAGE_KEYS.pin, '{not json');
    storage.data.set(LOCK_STORAGE_KEYS.attempts, JSON.stringify({ failures: -1 }));
    const repository = createPinRepository(storage);
    expect(await repository.hasPin('u1')).toBe(false);
    expect(await repository.readAttempts()).toEqual({ failures: 0, lockedUntil: null });
  });
});
