import { CurrencyCodeSchema, type CurrencyCode } from '@repo/contracts';

import { getPreferences, setPreference } from './preferences-store';

// Monedas de GLB-12 (ADR 0025). La moneda de reporte siempre está entre las activas: así siempre
// queda al menos una activa y los totales nunca se suman en una moneda apagada.

/** Las monedas que maneja la app, en el orden de la lista. */
export const CURRENCY_CODES: readonly CurrencyCode[] = CurrencyCodeSchema.options;

/** Activas tras elegir la moneda de reporte: se suma si estaba apagada. */
export function activeWithReporting(
  active: readonly CurrencyCode[],
  reporting: CurrencyCode,
): CurrencyCode[] {
  return active.includes(reporting) ? [...active] : [...active, reporting];
}

/** Activas tras prender o apagar una moneda. La de reporte no se puede apagar. */
export function toggleActive(
  active: readonly CurrencyCode[],
  code: CurrencyCode,
  on: boolean,
  reporting: CurrencyCode,
): CurrencyCode[] {
  if (on) return active.includes(code) ? [...active] : [...active, code];
  if (code === reporting) return [...active];
  return active.filter((item) => item !== code);
}

export function setReportingCurrency(code: CurrencyCode): void {
  const { activeCurrencies } = getPreferences();
  setPreference('reportingCurrency', code);
  setPreference('activeCurrencies', activeWithReporting(activeCurrencies, code));
}

export function setCurrencyActive(code: CurrencyCode, on: boolean): void {
  const { activeCurrencies, reportingCurrency } = getPreferences();
  setPreference('activeCurrencies', toggleActive(activeCurrencies, code, on, reportingCurrency));
}
