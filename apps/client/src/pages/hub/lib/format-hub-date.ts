import type { Language } from '@/shared/i18n';

/**
 * Fecha del saludo del Hub en el idioma de la UI y la zona horaria del usuario:
 * "Viernes, 17 de octubre" o "Friday, October 17". Va con mayúscula inicial (en español `Intl`
 * devuelve el día en minúscula).
 */
export function formatHubDate(date: Date, language: Language, timeZone: string): string {
  const text = new Intl.DateTimeFormat(language === 'es' ? 'es-CO' : 'en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone,
  }).format(date);
  return text.charAt(0).toLocaleUpperCase(language) + text.slice(1);
}
