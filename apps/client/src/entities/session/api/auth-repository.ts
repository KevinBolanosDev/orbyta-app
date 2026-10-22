import type { User } from '../model/user';

// Puerto de autenticación (ADR 0023). Las pantallas y el store de sesión solo conocen esta
// interfaz; hoy la implementa el adaptador local y en B1 el de Supabase, sin tocar pantallas.
// Todos los métodos fallan con `AuthError` y un código en inglés.

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
}

export interface PasswordResetRequest {
  /**
   * Solo el adaptador local: el enlace que en la vida real llegaría por correo, para abrirlo en
   * desarrollo. Con Supabase (B1) el correo lo envía el servidor y esto viene vacío.
   */
  devLink?: string;
}

export interface AuthRepository {
  /** La sesión guardada en el dispositivo, o `null`. Se llama una vez al arrancar. */
  restore(): Promise<User | null>;
  signIn(email: string, password: string): Promise<User>;
  signUp(input: SignUpInput): Promise<User>;
  /** Google: simulado en el adaptador local; OAuth real (PKCE en el navegador) en B1. */
  signInWithGoogle(): Promise<User>;
  signOut(): Promise<void>;
  /**
   * Pide el enlace para elegir una contraseña nueva. Siempre responde igual, exista o no la cuenta,
   * para no revelar qué correos están registrados.
   */
  requestPasswordReset(email: string): Promise<PasswordResetRequest>;
  /** Aplica la contraseña nueva con el token del enlace (vence a los 30 minutos). */
  resetPassword(token: string, password: string): Promise<void>;
  /** Cambia el nombre de la cuenta con sesión (GLB-15). */
  updateName(name: string): Promise<User>;
  /**
   * Cambia la contraseña de la cuenta con sesión (GLB-15). Pide la actual; una cuenta que solo
   * entra con Google no tiene y crea la primera con `current` en `null`.
   */
  changePassword(current: string | null, next: string): Promise<User>;
}

/** Almacenamiento clave-valor que usa el adaptador local (el seguro del dispositivo). */
export interface KeyValueStorage {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}
