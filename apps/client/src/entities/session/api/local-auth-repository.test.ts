import { AuthError } from '../model/user';

import type { KeyValueStorage } from './auth-repository';
import {
  AUTH_STORAGE_KEYS,
  createLocalAuthRepository,
  RESET_TTL_MS,
  SIMULATED_GOOGLE_EMAIL,
} from './local-auth-repository';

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

/** El código del error de auth de una promesa (o NONE si no falló). */
async function codeOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    return error instanceof AuthError ? error.code : 'OTHER';
  }
  return 'NONE';
}

const tokenOf = (link: string | undefined) => decodeURIComponent(link?.split('token=')[1] ?? '');

const VALID = { name: '  Valentina Ríos ', email: 'Valentina@Correo.co ', password: 'Cafe2026!' };

describe('local auth repository', () => {
  let storage: ReturnType<typeof memoryStorage>;
  let clock: number;
  const repo = () => createLocalAuthRepository({ storage, now: () => clock });

  beforeEach(() => {
    storage = memoryStorage();
    clock = Date.UTC(2026, 9, 21);
  });

  it('signs up, keeps the session and restores it', async () => {
    const user = await repo().signUp(VALID);
    expect(user).toMatchObject({
      name: 'Valentina Ríos',
      email: 'valentina@correo.co',
      providers: ['password'],
    });
    expect(user).not.toHaveProperty('password');
    await expect(repo().restore()).resolves.toEqual(user);
    // La contraseña nunca se guarda en claro.
    expect(storage.data.get(AUTH_STORAGE_KEYS.accounts)).not.toContain('Cafe2026!');
  });

  it('validates the sign-up data', async () => {
    await expect(codeOf(repo().signUp({ ...VALID, name: '  ' }))).resolves.toBe(
      'AUTH_INVALID_NAME',
    );
    await expect(codeOf(repo().signUp({ ...VALID, email: 'no-email' }))).resolves.toBe(
      'AUTH_INVALID_EMAIL',
    );
    await expect(codeOf(repo().signUp({ ...VALID, password: 'corta' }))).resolves.toBe(
      'AUTH_WEAK_PASSWORD',
    );
  });

  it('rejects a second account with the same email', async () => {
    await repo().signUp(VALID);
    await expect(codeOf(repo().signUp({ ...VALID, email: 'VALENTINA@correo.co' }))).resolves.toBe(
      'AUTH_EMAIL_IN_USE',
    );
  });

  it('signs in with the right password only', async () => {
    await repo().signUp(VALID);
    await repo().signOut();
    await expect(repo().restore()).resolves.toBeNull();
    await expect(codeOf(repo().signIn('valentina@correo.co', 'Otra2026!'))).resolves.toBe(
      'AUTH_INVALID_CREDENTIALS',
    );
    await expect(codeOf(repo().signIn('nadie@correo.co', 'Cafe2026!'))).resolves.toBe(
      'AUTH_INVALID_CREDENTIALS',
    );
    const user = await repo().signIn(' Valentina@correo.co', 'Cafe2026!');
    expect(user.email).toBe('valentina@correo.co');
  });

  it('simulates Google with one reusable account without password', async () => {
    const first = await repo().signInWithGoogle();
    const second = await repo().signInWithGoogle();
    expect(first).toEqual(second);
    expect(first).toMatchObject({
      email: SIMULATED_GOOGLE_EMAIL,
      name: null,
      providers: ['google'],
    });
    await expect(codeOf(repo().signIn(SIMULATED_GOOGLE_EMAIL, 'Cafe2026!'))).resolves.toBe(
      'AUTH_INVALID_CREDENTIALS',
    );
  });

  it('resets the password with a one-time link', async () => {
    await repo().signUp(VALID);
    const { devLink } = await repo().requestPasswordReset('valentina@correo.co');
    expect(devLink).toMatch(/^\/reset-password\?token=/);
    const token = tokenOf(devLink);

    await expect(codeOf(repo().resetPassword(token, 'corta'))).resolves.toBe('AUTH_WEAK_PASSWORD');
    await repo().resetPassword(token, 'Nueva2026!');
    await expect(repo().signIn('valentina@correo.co', 'Nueva2026!')).resolves.toBeTruthy();
    await expect(codeOf(repo().resetPassword(token, 'Otra2026!'))).resolves.toBe(
      'AUTH_RESET_INVALID',
    );
  });

  it('expires the link after 30 minutes', async () => {
    await repo().signUp(VALID);
    const { devLink } = await repo().requestPasswordReset(VALID.email);
    clock += RESET_TTL_MS + 1;
    await expect(codeOf(repo().resetPassword(tokenOf(devLink), 'Nueva2026!'))).resolves.toBe(
      'AUTH_RESET_EXPIRED',
    );
  });

  it('answers the same for unknown emails and rejects invalid ones', async () => {
    await expect(repo().requestPasswordReset('nadie@correo.co')).resolves.toEqual({});
    await expect(codeOf(repo().requestPasswordReset('sin-arroba'))).resolves.toBe(
      'AUTH_INVALID_EMAIL',
    );
  });

  it('adds the password provider when a Google account sets a password', async () => {
    await repo().signInWithGoogle();
    const { devLink } = await repo().requestPasswordReset(SIMULATED_GOOGLE_EMAIL);
    await repo().resetPassword(tokenOf(devLink), 'Nueva2026!');
    const user = await repo().signIn(SIMULATED_GOOGLE_EMAIL, 'Nueva2026!');
    expect(user.providers).toEqual(['google', 'password']);
  });

  it('changes the name of the signed-in account', async () => {
    await repo().signUp(VALID);
    await expect(repo().updateName('  Vale  ')).resolves.toMatchObject({ name: 'Vale' });
    await expect(repo().restore()).resolves.toMatchObject({ name: 'Vale' });
    await expect(codeOf(repo().updateName('   '))).resolves.toBe('AUTH_INVALID_NAME');
  });

  it('changes the password only with the current one', async () => {
    await repo().signUp(VALID);
    await expect(codeOf(repo().changePassword('Mala2026!', 'Nueva2026!'))).resolves.toBe(
      'AUTH_INVALID_CREDENTIALS',
    );
    await expect(codeOf(repo().changePassword(null, 'Nueva2026!'))).resolves.toBe(
      'AUTH_INVALID_CREDENTIALS',
    );
    await expect(codeOf(repo().changePassword(VALID.password, 'corta'))).resolves.toBe(
      'AUTH_WEAK_PASSWORD',
    );
    await repo().changePassword(VALID.password, 'Nueva2026!');
    await expect(codeOf(repo().signIn(VALID.email, VALID.password))).resolves.toBe(
      'AUTH_INVALID_CREDENTIALS',
    );
    await expect(repo().signIn(VALID.email, 'Nueva2026!')).resolves.toMatchObject({
      providers: ['password'],
    });
  });

  it('lets a Google account create its first password', async () => {
    await repo().signInWithGoogle();
    const user = await repo().changePassword(null, 'Nueva2026!');
    expect(user.providers).toEqual(['google', 'password']);
  });

  it('asks for a session to change the account', async () => {
    await expect(codeOf(repo().updateName('Ana'))).resolves.toBe('AUTH_NO_SESSION');
    await repo().signUp(VALID);
    await repo().signOut();
    await expect(codeOf(repo().changePassword(null, 'Nueva2026!'))).resolves.toBe(
      'AUTH_NO_SESSION',
    );
  });

  it('ignores damaged data and reports storage failures', async () => {
    storage.data.set(AUTH_STORAGE_KEYS.session, '{broken');
    await expect(repo().restore()).resolves.toBeNull();
    storage.data.set(AUTH_STORAGE_KEYS.session, JSON.stringify({ userId: 'gone', createdAt: '' }));
    await expect(repo().restore()).resolves.toBeNull();

    storage.get = () => Promise.reject(new Error('keystore down'));
    await expect(codeOf(repo().restore())).resolves.toBe('AUTH_STORAGE');
    storage.get = () => Promise.resolve(null);
    storage.set = () => Promise.reject(new Error('full'));
    await expect(codeOf(repo().signUp(VALID))).resolves.toBe('AUTH_STORAGE');
    storage.remove = () => Promise.reject(new Error('locked'));
    await expect(codeOf(repo().signOut())).resolves.toBe('AUTH_STORAGE');
  });
});
