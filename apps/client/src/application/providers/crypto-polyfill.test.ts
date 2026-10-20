import { getRandomValues } from 'expo-crypto';

import { installCryptoPolyfill } from './crypto-polyfill';

describe('crypto polyfill', () => {
  it('adds getRandomValues when the runtime lacks Web Crypto', () => {
    const scope: Parameters<typeof installCryptoPolyfill>[0] = {};
    installCryptoPolyfill(scope);
    expect(scope.crypto?.getRandomValues).toBe(getRandomValues);
  });

  it('keeps the native implementation when it exists', () => {
    const native = jest.fn() as unknown as typeof getRandomValues;
    const scope = { crypto: { getRandomValues: native } };
    installCryptoPolyfill(scope);
    expect(scope.crypto.getRandomValues).toBe(native);
  });
});
