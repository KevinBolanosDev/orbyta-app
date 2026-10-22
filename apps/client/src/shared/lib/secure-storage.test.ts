import * as SecureStore from 'expo-secure-store';

import { secureStorage } from './secure-storage';
import { secureStorage as webStorage } from './secure-storage.web';

jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK: 'AFTER_FIRST_UNLOCK',
  getItemAsync: jest.fn(() => Promise.resolve('value')),
  setItemAsync: jest.fn(() => Promise.resolve()),
  deleteItemAsync: jest.fn(() => Promise.resolve()),
}));

describe('secure storage (native)', () => {
  it('reads, writes and deletes in the keychain after the first unlock', async () => {
    await expect(secureStorage.get('k')).resolves.toBe('value');
    await secureStorage.set('k', 'v');
    await secureStorage.remove('k');
    const options = { keychainAccessible: 'AFTER_FIRST_UNLOCK' };
    expect(SecureStore.getItemAsync).toHaveBeenCalledWith('k', options);
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith('k', 'v', options);
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('k', options);
  });
});

describe('secure storage (web)', () => {
  const memory = new Map<string, string>();
  beforeAll(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => memory.get(key) ?? null,
        setItem: (key: string, value: string) => memory.set(key, value),
        removeItem: (key: string) => memory.delete(key),
      },
    });
  });

  it('keeps values in localStorage', async () => {
    await webStorage.set('k', 'v');
    await expect(webStorage.get('k')).resolves.toBe('v');
    await webStorage.remove('k');
    await expect(webStorage.get('k')).resolves.toBeNull();
  });

  it('works as empty storage when localStorage is blocked', async () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('blocked');
      },
    });
    await expect(webStorage.get('k')).resolves.toBeNull();
    await expect(webStorage.set('k', 'v')).resolves.toBeUndefined();
    await expect(webStorage.remove('k')).resolves.toBeUndefined();
  });
});
