import { authErrorCode, type AuthErrorCode } from '@/entities/session';

/** Campo al que apunta un error, para mostrarlo debajo de él; `form` va arriba del botón. */
export type AuthErrorField = 'name' | 'email' | 'password' | 'currentPassword' | 'form';

export interface FormError {
  field: AuthErrorField;
  /** Clave de i18n (`auth.errors.<código>`, `termsRequired` o `currentPasswordWrong`). */
  key: `auth.errors.${AuthErrorCode | 'termsRequired' | 'currentPasswordWrong'}`;
}

const FIELD_OF: Partial<Record<AuthErrorCode, AuthErrorField>> = {
  AUTH_INVALID_EMAIL: 'email',
  AUTH_EMAIL_IN_USE: 'email',
  AUTH_INVALID_NAME: 'name',
  AUTH_WEAK_PASSWORD: 'password',
};

/** Traduce cualquier error del repositorio a dónde mostrarlo y con qué texto. */
export function toFormError(error: unknown): FormError {
  const code = authErrorCode(error);
  return { field: FIELD_OF[code] ?? 'form', key: `auth.errors.${code}` };
}
