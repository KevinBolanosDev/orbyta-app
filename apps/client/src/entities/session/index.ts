// entities/session — API pública. Sesión y cuenta actual detrás del puerto AuthRepository
// (ADR 0023): hoy con el adaptador local (cuentas en el almacenamiento seguro del dispositivo); en
// B1 el de Supabase. Incluye la política de contraseñas y el hash con sal (también para el PIN,
// F2.5): SHA-256 nativo dentro del Keystore/Keychain en Android e iOS, PBKDF2 de Web Crypto en web.
// Lo consumen: application/ (restaura la sesión al arrancar, guard de rutas, avatar), features/auth
// (entrar, registrarse, recuperar), features/lock (PIN por cuenta, cerrar sesión si se olvida) y
// pages/hub, lock, profile y settings (nombre de la cuenta, cambiar nombre y contraseña, cerrar
// sesión).
export type {
  AuthRepository,
  KeyValueStorage,
  PasswordResetRequest,
  SignUpInput,
} from './api/auth-repository';
export {
  AUTH_STORAGE_KEYS,
  createLocalAuthRepository,
  RESET_TTL_MS,
  SIMULATED_GOOGLE_EMAIL,
} from './api/local-auth-repository';
export { hashSecret, verifySecret, type PasswordHash } from './lib/password-hash';
export {
  isStrongPassword,
  PASSWORD_MIN_LENGTH,
  passwordRules,
  type PasswordRules,
} from './model/password-policy';
export {
  changePassword,
  requestPasswordReset,
  resetPassword,
  restoreSession,
  setAuthRepository,
  signIn,
  signInWithGoogle,
  signOut,
  signUp,
  updateName,
  useCurrentUser,
  useIsSignedIn,
  useSessionStore,
  type SessionStatus,
} from './model/session-store';
export {
  AUTH_ERROR_CODES,
  AuthError,
  authErrorCode,
  firstName,
  isValidEmail,
  normalizeEmail,
  type AuthErrorCode,
  type AuthProvider,
  type User,
} from './model/user';
