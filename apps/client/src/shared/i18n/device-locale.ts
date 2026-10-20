import { getCalendars, getLocales } from 'expo-localization';

import { DEFAULT_LANGUAGE, isLanguage, type Language } from '@repo/i18n';

import { FALLBACK_TIME_ZONE, type DateFormat, type NumberFormat, type Region } from './region';

// Lo que dice el dispositivo sobre idioma y región (ADR 0025). Se lee al arrancar y cada vez que
// una preferencia vuelve a "seguir al dispositivo"; las preferencias guardadas mandan sobre esto.

/** Idioma principal del dispositivo si la app lo tiene; si no (francés, alemán…), español. */
export function getDeviceLanguage(): Language {
  const [primary] = getLocales();
  const code = primary.languageCode;
  return isLanguage(code) ? code : DEFAULT_LANGUAGE;
}

/** Formatos del dispositivo: separador decimal, orden de la fecha y zona horaria. */
export function getDeviceRegion(): Region {
  const [locale] = getLocales();
  const [calendar] = getCalendars();
  return {
    numberFormat: numberFormatFor(locale.decimalSeparator, locale.languageCode),
    dateFormat: dateFormatFor(locale.regionCode),
    timeZone: calendar.timeZone ?? FALLBACK_TIME_ZONE,
  };
}

function numberFormatFor(
  decimalSeparator: string | null,
  languageCode: string | null,
): NumberFormat {
  if (decimalSeparator === ',') return 'es-CO';
  if (decimalSeparator === '.') return 'en-US';
  return languageCode === 'en' ? 'en-US' : 'es-CO';
}

// Mes/día/año solo donde es la costumbre (EE. UU. y territorios); en el resto, día/mes/año.
const MONTH_FIRST_REGIONS: readonly string[] = ['US', 'PR', 'PH', 'AS', 'GU', 'UM', 'VI'];

function dateFormatFor(regionCode: string | null): DateFormat {
  return regionCode !== null && MONTH_FIRST_REGIONS.includes(regionCode) ? 'mdy' : 'dmy';
}
