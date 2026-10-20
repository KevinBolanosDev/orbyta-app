import { useTranslation } from '@/shared/i18n';

// Sesión PROVISIONAL de F2.2: el guard de rutas y el nombre del avatar ya existen, pero todavía no
// hay cuentas. F2.4 los reemplaza por `entities/session` (AuthRepository local) sin cambiar a quien
// los usa: el guard de la raíz, el header y, desde F2.5, el bloqueo.

/**
 * `true` si hay una sesión iniciada. Con `false` la raíz muestra solo el grupo `(auth)`.
 * TODO(F2.4): leerlo de la sesión guardada.
 */
// eslint-disable-next-line @eslint-react/no-unnecessary-use-prefix -- hook en F2.4 (lee la sesión)
export function useIsSignedIn(): boolean {
  return true;
}

/** Datos de la cuenta que muestra el shell. TODO(F2.4): el nombre real de la cuenta. */
export function useCurrentUser(): { name: string } {
  const { t } = useTranslation();
  return { name: t('profile.provisionalName') };
}
