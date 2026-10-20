import { getRandomValues } from 'expo-crypto';

type RandomValues = typeof getRandomValues;

/**
 * Hermes (Android, iOS) no trae Web Crypto: `createId()` de @repo/utils usa uuid, que necesita
 * `crypto.getRandomValues`. Si falta, se usa el de expo-crypto (aleatorio seguro del sistema).
 * En web y en Node ya existe y no se toca.
 */
export function installCryptoPolyfill(scope: {
  crypto?: { getRandomValues?: RandomValues };
}): void {
  if (typeof scope.crypto?.getRandomValues === 'function') return;
  scope.crypto = { ...scope.crypto, getRandomValues };
}

installCryptoPolyfill(globalThis as Parameters<typeof installCryptoPolyfill>[0]);
