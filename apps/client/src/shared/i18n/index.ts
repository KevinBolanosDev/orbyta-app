// shared/i18n — API pública. Enlace de @repo/i18n con React (react-i18next) para toda la app, más el
// idioma y la región del dispositivo y la región activa (formatos de número y fecha, zona horaria).
// Lo consumen: application/ (I18nProvider), entities/preference (aplica idioma y región guardados)
// y cualquier capa que muestre texto, montos o fechas (useTranslation, useNumberLocale…).
// Es la única puerta a @repo/i18n (plan §4.2, regla 6).
export { DEFAULT_LANGUAGE, isLanguage, SUPPORTED_LANGUAGES, type Language } from '@repo/i18n';
export { useTranslation } from 'react-i18next';
export { getDeviceLanguage, getDeviceRegion } from './device-locale';
export { i18n } from './i18n';
export { I18nProvider } from './i18n-provider';
export {
  applyRegion,
  DATE_FORMATS,
  DATE_PATTERNS,
  FALLBACK_TIME_ZONE,
  formatShortDate,
  getRegion,
  NUMBER_FORMATS,
  useNumberLocale,
  useRegion,
  useTimeZone,
  type DateFormat,
  type NumberFormat,
  type Region,
} from './region';
export { applyLanguage, useLanguage } from './use-language';
