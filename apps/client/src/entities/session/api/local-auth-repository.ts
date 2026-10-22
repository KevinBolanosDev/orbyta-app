import { z } from 'zod';

import { createId } from '@repo/utils';

import { hashSecret, verifySecret } from '../lib/password-hash';
import { isStrongPassword } from '../model/password-policy';
import {
  AuthError,
  isValidEmail,
  normalizeEmail,
  UserSchema,
  type AuthProvider,
  type User,
} from '../model/user';

import type {
  AuthRepository,
  KeyValueStorage,
  PasswordResetRequest,
  SignUpInput,
} from './auth-repository';

// Adaptador LOCAL de autenticación (ADR 0023): las cuentas viven solo en este dispositivo, en el
// almacenamiento seguro. No hay servidor: los "correos" de recuperación se simulan con un enlace
// que se abre en desarrollo. B1 lo reemplaza por Supabase Auth detrás del mismo puerto.

export const AUTH_STORAGE_KEYS = {
  accounts: 'gravyx.auth.accounts',
  session: 'gravyx.auth.session',
  reset: 'gravyx.auth.reset',
} as const;

/** Vigencia del enlace de recuperación (GLB-05: "Vence en 30 minutos"). */
export const RESET_TTL_MS = 30 * 60 * 1000;

/** Cuenta simulada de "Continuar con Google" hasta B1. */
export const SIMULATED_GOOGLE_EMAIL = 'google.user@gravyx.local';

const PasswordHashSchema = z.object({
  algorithm: z.string(),
  salt: z.string(),
  hash: z.string(),
  iterations: z.number().int().positive(),
});

const AccountSchema = UserSchema.extend({
  password: PasswordHashSchema.nullable(),
  createdAt: z.string(),
});
type Account = z.infer<typeof AccountSchema>;

const SessionSchema = z.object({ userId: z.string(), createdAt: z.string() });
const ResetSchema = z.object({ token: z.string(), email: z.string(), expiresAt: z.number() });

interface LocalAuthOptions {
  storage: KeyValueStorage;
  /** Reloj inyectable para las pruebas (vencimiento del enlace). */
  now?: () => number;
  /** Arma el enlace de recuperación; por defecto el deep link de la app. */
  resetLink?: (token: string) => string;
}

const toUser = ({ id, name, email, providers }: Account): User => ({ id, name, email, providers });

export function createLocalAuthRepository({
  storage,
  now = Date.now,
  resetLink = (token) => `/reset-password?token=${encodeURIComponent(token)}`,
}: LocalAuthOptions): AuthRepository {
  async function readJson<T>(key: string, schema: z.ZodType<T>): Promise<T | null> {
    let raw: string | null;
    try {
      raw = await storage.get(key);
    } catch {
      throw new AuthError('AUTH_STORAGE');
    }
    if (raw === null) return null;
    try {
      const parsed = schema.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  }

  async function write(key: string, value: unknown): Promise<void> {
    try {
      await storage.set(key, JSON.stringify(value));
    } catch {
      throw new AuthError('AUTH_STORAGE');
    }
  }

  async function remove(key: string): Promise<void> {
    try {
      await storage.remove(key);
    } catch {
      throw new AuthError('AUTH_STORAGE');
    }
  }

  const readAccounts = async () =>
    (await readJson(AUTH_STORAGE_KEYS.accounts, z.array(AccountSchema))) ?? [];

  async function startSession(account: Account): Promise<User> {
    await write(AUTH_STORAGE_KEYS.session, {
      userId: account.id,
      createdAt: new Date(now()).toISOString(),
    });
    return toUser(account);
  }

  /** La cuenta de la sesión abierta; sin sesión, `AUTH_NO_SESSION`. */
  async function sessionAccount(): Promise<{ account: Account; accounts: Account[] }> {
    const session = await readJson(AUTH_STORAGE_KEYS.session, SessionSchema);
    const accounts = await readAccounts();
    const account = accounts.find((item) => item.id === session?.userId);
    if (!account) throw new AuthError('AUTH_NO_SESSION');
    return { account, accounts };
  }

  async function saveAccount(accounts: Account[], account: Account): Promise<User> {
    await write(
      AUTH_STORAGE_KEYS.accounts,
      accounts.map((item) => (item.id === account.id ? account : item)),
    );
    return toUser(account);
  }

  async function createAccount(
    accounts: Account[],
    data: { name: string | null; email: string; provider: AuthProvider; password: string | null },
  ): Promise<Account> {
    const account: Account = {
      id: createId(),
      name: data.name,
      email: data.email,
      providers: [data.provider],
      password: data.password === null ? null : await hashSecret(data.password),
      createdAt: new Date(now()).toISOString(),
    };
    await write(AUTH_STORAGE_KEYS.accounts, [...accounts, account]);
    return account;
  }

  return {
    async restore() {
      const session = await readJson(AUTH_STORAGE_KEYS.session, SessionSchema);
      if (!session) return null;
      const account = (await readAccounts()).find((item) => item.id === session.userId);
      return account ? toUser(account) : null;
    },

    async signIn(email, password) {
      const account = (await readAccounts()).find((item) => item.email === normalizeEmail(email));
      // El mismo error si no existe la cuenta o si la contraseña no coincide (no revela cuál).
      if (!account?.password || !(await verifySecret(password, account.password))) {
        throw new AuthError('AUTH_INVALID_CREDENTIALS');
      }
      return startSession(account);
    },

    async signUp({ name, email, password }: SignUpInput) {
      const cleanName = name.trim();
      const cleanEmail = normalizeEmail(email);
      if (cleanName === '') throw new AuthError('AUTH_INVALID_NAME');
      if (!isValidEmail(cleanEmail)) throw new AuthError('AUTH_INVALID_EMAIL');
      if (!isStrongPassword(password)) throw new AuthError('AUTH_WEAK_PASSWORD');
      const accounts = await readAccounts();
      if (accounts.some((item) => item.email === cleanEmail)) {
        throw new AuthError('AUTH_EMAIL_IN_USE');
      }
      const account = await createAccount(accounts, {
        name: cleanName,
        email: cleanEmail,
        provider: 'password',
        password,
      });
      return startSession(account);
    },

    async signInWithGoogle() {
      const accounts = await readAccounts();
      const existing = accounts.find((item) => item.email === SIMULATED_GOOGLE_EMAIL);
      const account =
        existing ??
        (await createAccount(accounts, {
          name: null,
          email: SIMULATED_GOOGLE_EMAIL,
          provider: 'google',
          password: null,
        }));
      return startSession(account);
    },

    async signOut() {
      await remove(AUTH_STORAGE_KEYS.session);
    },

    async requestPasswordReset(email): Promise<PasswordResetRequest> {
      const cleanEmail = normalizeEmail(email);
      if (!isValidEmail(cleanEmail)) throw new AuthError('AUTH_INVALID_EMAIL');
      const account = (await readAccounts()).find((item) => item.email === cleanEmail);
      if (!account) return {};
      const token = createId();
      await write(AUTH_STORAGE_KEYS.reset, {
        token,
        email: cleanEmail,
        expiresAt: now() + RESET_TTL_MS,
      });
      return { devLink: resetLink(token) };
    },

    async resetPassword(token, password) {
      const reset = await readJson(AUTH_STORAGE_KEYS.reset, ResetSchema);
      if (reset?.token !== token) throw new AuthError('AUTH_RESET_INVALID');
      if (now() > reset.expiresAt) throw new AuthError('AUTH_RESET_EXPIRED');
      if (!isStrongPassword(password)) throw new AuthError('AUTH_WEAK_PASSWORD');
      const accounts = await readAccounts();
      const hash = await hashSecret(password);
      const updated = accounts.map((item) =>
        item.email === reset.email
          ? {
              ...item,
              password: hash,
              providers: [...new Set([...item.providers, 'password' as const])],
            }
          : item,
      );
      await write(AUTH_STORAGE_KEYS.accounts, updated);
      // El enlace es de un solo uso.
      await remove(AUTH_STORAGE_KEYS.reset);
    },

    async updateName(name) {
      const cleanName = name.trim();
      if (cleanName === '') throw new AuthError('AUTH_INVALID_NAME');
      const { account, accounts } = await sessionAccount();
      return saveAccount(accounts, { ...account, name: cleanName });
    },

    async changePassword(current, next) {
      const { account, accounts } = await sessionAccount();
      // Con contraseña, la actual tiene que coincidir; sin ella (solo Google) se crea la primera.
      if (account.password) {
        if (current === null || !(await verifySecret(current, account.password))) {
          throw new AuthError('AUTH_INVALID_CREDENTIALS');
        }
      }
      if (!isStrongPassword(next)) throw new AuthError('AUTH_WEAK_PASSWORD');
      return saveAccount(accounts, {
        ...account,
        password: await hashSecret(next),
        providers: [...new Set([...account.providers, 'password' as const])],
      });
    },
  };
}
