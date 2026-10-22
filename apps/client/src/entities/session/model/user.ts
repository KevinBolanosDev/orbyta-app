import { z } from 'zod';

/** Cómo entró la cuenta: correo y contraseña o Google (simulado hasta B1, ADR 0023). */
export const AUTH_PROVIDERS = ['password', 'google'] as const;
export type AuthProvider = (typeof AUTH_PROVIDERS)[number];

/** Cuenta que ve la app. Nunca lleva la contraseña ni su hash. */
export const UserSchema = z.object({
  id: z.string().min(1),
  /** Nombre para mostrar; `null` si la cuenta no tiene (Google simulado). */
  name: z.string().min(1).nullable(),
  email: z.email(),
  providers: z.array(z.enum(AUTH_PROVIDERS)).min(1),
});

export type User = z.infer<typeof UserSchema>;

/**
 * Errores de auth como códigos en inglés; la UI los traduce con `auth.errors.<code>` (plan §16).
 * Los mismos códigos servirán para el adaptador de Supabase en B1.
 */
export const AUTH_ERROR_CODES = [
  'AUTH_INVALID_CREDENTIALS',
  'AUTH_EMAIL_IN_USE',
  'AUTH_INVALID_EMAIL',
  'AUTH_WEAK_PASSWORD',
  'AUTH_INVALID_NAME',
  'AUTH_RESET_INVALID',
  'AUTH_RESET_EXPIRED',
  'AUTH_NO_SESSION',
  'AUTH_STORAGE',
] as const;

export type AuthErrorCode = (typeof AUTH_ERROR_CODES)[number];

export class AuthError extends Error {
  constructor(readonly code: AuthErrorCode) {
    super(code);
    this.name = 'AuthError';
  }
}

/** El código de un error de auth o `AUTH_STORAGE` para cualquier otro fallo (disco, permisos…). */
export function authErrorCode(error: unknown): AuthErrorCode {
  return error instanceof AuthError ? error.code : 'AUTH_STORAGE';
}

/** Correo en minúsculas y sin espacios: así "Ana@Correo.co " y "ana@correo.co" son la misma cuenta. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return z.email().safeParse(normalizeEmail(email)).success;
}

/** "Valentina Ríos" → "Valentina": los saludos usan solo el primer nombre (GLB-02, GLB-07). */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}
