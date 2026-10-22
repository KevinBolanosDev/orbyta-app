import { bytesToHex, equalHex, hexToBytes, type PasswordHash } from './hash-format';

// Hash de contraseñas y PIN en web (ADR 0023, revisado en F2.4): PBKDF2-SHA256 de Web Crypto, que
// es nativo del navegador y rápido. Aquí sí hace falta estirar la clave: el hash queda en
// `localStorage`, sin el cifrado del Keystore o el Keychain.

export type { PasswordHash } from './hash-format';

const ALGORITHM = 'pbkdf2-sha256';
/** Recomendación de OWASP para PBKDF2-SHA256 (2023): 600 000 iteraciones. */
export const WEB_PBKDF2_ITERATIONS = 600_000;
const SALT_BYTES = 16;
const KEY_BITS = 256;

async function derive(secret: string, salt: Uint8Array, iterations: number): Promise<string> {
  const { subtle } = globalThis.crypto;
  const key = await subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations },
    key,
    KEY_BITS,
  );
  return bytesToHex(new Uint8Array(bits));
}

export async function hashSecret(
  secret: string,
  iterations: number = WEB_PBKDF2_ITERATIONS,
): Promise<PasswordHash> {
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  return {
    algorithm: ALGORITHM,
    salt: bytesToHex(salt),
    hash: await derive(secret, salt, iterations),
    iterations,
  };
}

/** Verifica en tiempo constante con las iteraciones guardadas en el hash. */
export async function verifySecret(secret: string, stored: PasswordHash): Promise<boolean> {
  if (stored.algorithm !== ALGORITHM) return false;
  return equalHex(await derive(secret, hexToBytes(stored.salt), stored.iterations), stored.hash);
}
