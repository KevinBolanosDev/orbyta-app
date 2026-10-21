// entities/session — API pública. Sesión y cuenta actual. Hoy es provisional (siempre hay sesión y
// sin nombre); F2.4 suma el puerto AuthRepository con el adaptador local (ADR 0023).
// Lo consumen: application/ (guard de rutas, avatar del header) y pages/hub (saludo).
export { useCurrentUser, useIsSignedIn, type CurrentUser } from './model/provisional-session';
