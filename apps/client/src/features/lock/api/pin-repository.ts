import { z } from 'zod';

import { hashSecret, verifySecret, type KeyValueStorage } from '@/entities/session';

import { NO_ATTEMPTS, type PinAttempts } from '../model/lock-rules';

// PIN de desbloqueo en el almacenamiento seguro (ADR 0024): solo el hash con sal, nunca el PIN.
// Es de una cuenta: si entra otra persona en el mismo dispositivo, ese PIN no le sirve y crea el
// suyo. Los fallos se guardan aparte para que la espera siga después de cerrar la app.

export const LOCK_STORAGE_KEYS = {
  pin: 'gravyx.lock.pin',
  attempts: 'gravyx.lock.attempts',
} as const;

const PinRecordSchema = z.object({
  userId: z.string(),
  hash: z.object({
    algorithm: z.string(),
    salt: z.string(),
    hash: z.string(),
    iterations: z.number().int().positive(),
  }),
});
type PinRecord = z.infer<typeof PinRecordSchema>;

const AttemptsSchema = z.object({
  failures: z.number().int().nonnegative(),
  lockedUntil: z.number().nullable(),
});

export interface PinRepository {
  hasPin(userId: string): Promise<boolean>;
  /** Guarda un PIN nuevo (o cambia el actual) y borra los fallos. */
  savePin(userId: string, pin: string): Promise<void>;
  verifyPin(userId: string, pin: string): Promise<boolean>;
  /** "¿Olvidaste tu PIN?": borra el PIN y los fallos. */
  clearPin(): Promise<void>;
  readAttempts(): Promise<PinAttempts>;
  writeAttempts(attempts: PinAttempts): Promise<void>;
}

export function createPinRepository(storage: KeyValueStorage): PinRepository {
  async function readJson<T>(key: string, schema: z.ZodType<T>): Promise<T | null> {
    const raw = await storage.get(key);
    if (raw === null) return null;
    try {
      const parsed = schema.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  }

  async function recordFor(userId: string): Promise<PinRecord | null> {
    const record = await readJson(LOCK_STORAGE_KEYS.pin, PinRecordSchema);
    return record?.userId === userId ? record : null;
  }

  return {
    async hasPin(userId) {
      return (await recordFor(userId)) !== null;
    },
    async savePin(userId, pin) {
      const record: PinRecord = { userId, hash: await hashSecret(pin) };
      await storage.set(LOCK_STORAGE_KEYS.pin, JSON.stringify(record));
      await storage.remove(LOCK_STORAGE_KEYS.attempts);
    },
    async verifyPin(userId, pin) {
      const record = await recordFor(userId);
      return record ? verifySecret(pin, record.hash) : false;
    },
    async clearPin() {
      await storage.remove(LOCK_STORAGE_KEYS.pin);
      await storage.remove(LOCK_STORAGE_KEYS.attempts);
    },
    async readAttempts() {
      return (await readJson(LOCK_STORAGE_KEYS.attempts, AttemptsSchema)) ?? NO_ATTEMPTS;
    },
    async writeAttempts(attempts) {
      await storage.set(LOCK_STORAGE_KEYS.attempts, JSON.stringify(attempts));
    },
  };
}
