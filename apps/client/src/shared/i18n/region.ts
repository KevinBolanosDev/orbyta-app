import { useSyncExternalStore } from 'react';

// Región activa: formato de números, de fecha y zona horaria (GLB-12, ADR 0025). Es independiente
// del idioma: se puede leer la app en inglés con números `1.234.567,89`. La guarda entities/
// preferences y la aplica aquí con `applyRegion`; los componentes la leen con los hooks de abajo.

/** Formato de números como locale de Intl: `1.234.567,89` (es-CO) o `1,234,567.89` (en-US). */
export const NUMBER_FORMATS = ['es-CO', 'en-US'] as const;
export type NumberFormat = (typeof NUMBER_FORMATS)[number];

/** Orden de la fecha corta: día/mes/año, mes/día/año o año-mes-día. */
export const DATE_FORMATS = ['dmy', 'mdy', 'ymd'] as const;
export type DateFormat = (typeof DATE_FORMATS)[number];

/** Patrón de date-fns de cada formato de fecha corta. */
export const DATE_PATTERNS: Readonly<Record<DateFormat, string>> = {
  dmy: 'dd/MM/yyyy',
  mdy: 'MM/dd/yyyy',
  ymd: 'yyyy-MM-dd',
};

/**
 * Fecha corta en el formato de la región ("22/10/2026", "10/22/2026", "2026-10-22"), en la zona
 * horaria del usuario: cerca de la medianoche, el día de Bogotá puede no ser el del reloj UTC.
 */
export function formatShortDate(date: Date, dateFormat: DateFormat, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone,
  }).formatToParts(date);
  const part = (type: 'day' | 'month' | 'year') =>
    parts.find((item) => item.type === type)?.value ?? '';
  const [day, month, year] = [part('day'), part('month'), part('year')];
  if (dateFormat === 'mdy') return `${month}/${day}/${year}`;
  if (dateFormat === 'ymd') return `${year}-${month}-${day}`;
  return `${day}/${month}/${year}`;
}

/** Zona horaria de respaldo si el dispositivo no la informa (plan: el usuario está en Colombia). */
export const FALLBACK_TIME_ZONE = 'America/Bogota';

export interface Region {
  numberFormat: NumberFormat;
  dateFormat: DateFormat;
  timeZone: string;
}

const INITIAL_REGION: Region = {
  numberFormat: 'es-CO',
  dateFormat: 'dmy',
  timeZone: FALLBACK_TIME_ZONE,
};

let current: Region = INITIAL_REGION;
const listeners = new Set<() => void>();

/** Cambia la región activa al instante (sin reiniciar) y avisa a quien la muestre. */
export function applyRegion(region: Region): void {
  if (
    region.numberFormat === current.numberFormat &&
    region.dateFormat === current.dateFormat &&
    region.timeZone === current.timeZone
  ) {
    return;
  }
  current = region;
  for (const listener of listeners) listener();
}

export function getRegion(): Region {
  return current;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useRegion(): Region {
  return useSyncExternalStore(subscribe, getRegion, getRegion);
}

/** Locale de números y montos (AmountText, MoneyInput, gráficos). */
export function useNumberLocale(): NumberFormat {
  return useRegion().numberFormat;
}

/** Zona horaria para calcular "hoy" y fechas de calendario. */
export function useTimeZone(): string {
  return useRegion().timeZone;
}
