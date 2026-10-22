// entities/preference — API pública. Preferencias del usuario en este dispositivo (ADR 0021):
// apariencia, idioma y región, monedas, orden y visibilidad de módulos y seguridad, guardadas con
// Zustand + persist; más el modo privado de la sesión.
// Lo consumen: application/ (hidrata al arrancar y monta los providers de accesibilidad y privacidad),
// el catálogo /dev/ui (tema e idioma) y, desde F2.2, header, conmutador, Hub y pantallas de Ajustes
// (GLB-10 apariencia, GLB-11 seguridad, GLB-12 idioma, región y monedas).
export { useAmountsHidden, setAmountsHidden, toggleAmountsHidden } from './model/amount-privacy';
export { CURRENCY_CODES, setCurrencyActive, setReportingCurrency } from './model/currencies';
export { hydratePreferences, resolveLanguage, resolveRegion } from './model/apply-preferences';
export {
  AUTO_LOCK_MINUTES,
  DEFAULT_PREFERENCES,
  parsePreferences,
  type AutoLockMinutes,
  type Preferences,
} from './model/preferences';
export {
  getPreferences,
  LEGACY_THEME_KEY,
  PREFERENCES_STORAGE_KEY,
  setPreference,
  usePreferences,
} from './model/preferences-store';
export { useVisibleModules, visibleModules } from './model/visible-modules';
