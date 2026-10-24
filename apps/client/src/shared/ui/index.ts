// shared/ui — API pública. Único punto de entrada de @repo/ui en la app (plan §4.2, regla 6):
// re-exporta el design system (tokens, temas, Text…) y suma lo que depende de la app: carga de
// fuentes, barras del sistema, el fondo aurora del shell con su destino de desenfoque, el scroll de
// pantalla con los márgenes del shell, la pantalla que tapa la app (arranque y bloqueo) y el avatar
// con anillo, las filas de configuración (GL04) y el fundido al cambiar de tema (GLB-10). La preferencia de tema guardada vive en entities/preference.
// Lo consumen: application/ (arranque y layouts), todas las páginas, widgets, features y entidades.
// Al importarlo se registran los temas en Unistyles (primer import de @repo/ui).
export * from '@repo/ui';

export { AppBackground, useBlurTarget } from './app-background';
export { FormBrand, FormCard, FormTitle, IconTile } from './auth-visuals';
export { CoverScreen } from './cover-screen';
export { FormScreen } from './form-screen';
export { ModuleGlyph } from './module-glyph';
export { Screen } from './primitives';
export { RingedAvatar } from './ringed-avatar';
export {
  HeaderScrollProvider,
  ScreenScroll,
  ShellInsetsProvider,
  useHeaderScroll,
  useShellInsets,
} from './screen-scroll';
export {
  SettingsGroup,
  SettingsRow,
  SettingsSection,
  type SettingsRowProps,
  type SettingsRowSwitch,
} from './settings-row';
export { THEME_FADE_MS, ThemeFadeProvider, useThemeFade } from './theme-fade';
export { ThemeSystemBars } from './theme-system-bars';
export { useAppFonts } from './use-app-fonts';
export { useBreakpoint, type Breakpoint } from './use-breakpoint';
