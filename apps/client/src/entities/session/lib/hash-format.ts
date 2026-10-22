// Formato común de los hashes de contraseña y PIN, y utilidades hexadecimales. Cada hash guarda su
// algoritmo y sus iteraciones: si cambian después, los hashes viejos siguen verificando.

export interface PasswordHash {
  /** `sha256` (Android, iOS) o `pbkdf2-sha256` (web). */
  algorithm: string;
  salt: string;
  hash: string;
  iterations: number;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes;
}

/** Compara en tiempo constante: no revela cuántos caracteres coincidieron. */
export function equalHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let index = 0; index < a.length; index += 1) {
    difference |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return difference === 0;
}
