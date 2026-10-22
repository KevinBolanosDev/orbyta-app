import { CryptoDigestAlgorithm, digestStringAsync, getRandomBytes } from 'expo-crypto';

import { bytesToHex, equalHex, type PasswordHash } from './hash-format';

// Hash de contraseñas y PIN en Android e iOS (ADR 0023, revisado en F2.4): SHA-256 nativo con sal
// aleatoria de 16 bytes. PBKDF2 en JavaScript era inviable en Hermes (20 000 iteraciones tardaron
// 158 s en el dev build), así que aquí la protección fuerte es del sistema: el hash vive dentro del
// almacenamiento seguro (Keystore en Android, Keychain en iOS), cifrado por hardware. Las cuentas
// locales son temporales: en B1 las contraseñas pasan a Supabase Auth. En web: password-hash.web.ts.

export type { PasswordHash } from './hash-format';

const ALGORITHM = 'sha256';
const SALT_BYTES = 16;

function digest(salt: string, secret: string): Promise<string> {
  return digestStringAsync(CryptoDigestAlgorithm.SHA256, `${salt}:${secret}`);
}

export async function hashSecret(secret: string): Promise<PasswordHash> {
  const salt = bytesToHex(getRandomBytes(SALT_BYTES));
  return { algorithm: ALGORITHM, salt, hash: await digest(salt, secret), iterations: 1 };
}

/** Verifica en tiempo constante. Un hash de otro algoritmo (otra plataforma) no coincide. */
export async function verifySecret(secret: string, stored: PasswordHash): Promise<boolean> {
  if (stored.algorithm !== ALGORITHM) return false;
  return equalHex(await digest(stored.salt, secret), stored.hash);
}
