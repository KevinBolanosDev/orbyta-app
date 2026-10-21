// Sesión PROVISIONAL (F2.2–F2.3): el guard de rutas, el avatar y el saludo del Hub ya existen, pero
// todavía no hay cuentas. F2.4 reemplaza este archivo por el puerto `AuthRepository` con el
// adaptador local (ADR 0023) sin cambiar a quien lo usa.

export interface CurrentUser {
  /** Nombre para mostrar; `null` mientras no haya cuenta (el shell usa un texto genérico). */
  name: string | null;
}

/**
 * `true` si hay una sesión iniciada. Con `false` la raíz muestra solo el grupo `(auth)`.
 * TODO(F2.4): leerlo de la sesión guardada.
 */
// eslint-disable-next-line @eslint-react/no-unnecessary-use-prefix -- hook en F2.4 (lee la sesión)
export function useIsSignedIn(): boolean {
  return true;
}

/** Cuenta actual. TODO(F2.4): el nombre real de la cuenta. */
// eslint-disable-next-line @eslint-react/no-unnecessary-use-prefix -- hook en F2.4 (lee la sesión)
export function useCurrentUser(): CurrentUser {
  return { name: null };
}
