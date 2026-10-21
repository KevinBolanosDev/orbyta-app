// Capa app (mitad application/) — providers globales, inicialización (fuentes, preferencias, i18n,
// splash) y los navegadores de la app (raíz, módulos, auth).
// Lo consumen: las rutas de src/app (cada _layout.tsx es una línea que usa uno de estos).
export { AppNavigator, AuthNavigator } from './layouts/app-navigator';
export { ModuleErrorBoundary } from './layouts/module-error-boundary';
export { ModuleNavigator } from './layouts/module-navigator';
export { ModulesNavigator } from './layouts/modules-navigator';
export { RootNavigator } from './layouts/root-navigator';
export { AppProviders } from './providers/app-providers';
