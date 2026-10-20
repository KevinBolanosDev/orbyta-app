// shared/ui — API pública. Único punto de entrada de @repo/ui en la app (plan §4.2, regla 6):
// re-exporta el design system (tokens, temas, Text…) y suma lo que depende de la app: carga de
// fuentes y barras del sistema. La preferencia de tema guardada vive en entities/preference.
// Lo consumen: application/ (arranque), todas las páginas, widgets, features y entidades.
// Al importarlo se registran los temas en Unistyles (primer import de @repo/ui).
export * from '@repo/ui';

// Provisional hasta que exista en @repo/ui: Screen (layout de pantalla de F2).
export { Screen } from './primitives';
export { ThemeSystemBars } from './theme-system-bars';
export { useAppFonts } from './use-app-fonts';
