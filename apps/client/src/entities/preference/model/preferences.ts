import { z } from 'zod';

import { CurrencyCodeSchema } from '@repo/contracts';

import { DEFAULT_MODULE_ORDER, isModuleId, normalizeModuleOrder } from '@/shared/config';
import { DATE_FORMATS, NUMBER_FORMATS, SUPPORTED_LANGUAGES } from '@/shared/i18n';
import { THEME_PREFERENCES } from '@/shared/ui';

/** Minutos en segundo plano antes de pedir el desbloqueo otra vez (GLB-11); 0 = inmediato. */
export const AUTO_LOCK_MINUTES = [0, 1, 5, 15] as const;
export type AutoLockMinutes = (typeof AUTO_LOCK_MINUTES)[number];

const unique = <T>(values: readonly T[]): T[] => [...new Set(values)];

/**
 * Preferencias del usuario en este dispositivo (ADR 0021). Cada campo trae su valor por defecto con
 * `.catch`: un dato guardado inválido o ausente vuelve al valor por defecto en vez de romper la app.
 * `null` en idioma y formatos significa "seguir al dispositivo".
 */
export const PreferencesSchema = z.object({
  // Apariencia (GLB-10)
  theme: z.enum(THEME_PREFERENCES).catch('system'),
  /** Fuerza "reducir movimiento"; apagado sigue al sistema. */
  reduceMotion: z.boolean().catch(false),
  /** Fuerza el relleno sólido en lugar del vidrio; apagado sigue al sistema. */
  reduceTransparency: z.boolean().catch(false),
  showGamification: z.boolean().catch(true),
  /** Abre la app con los montos ocultos (modo privado). */
  privacyOnOpen: z.boolean().catch(false),

  // Idioma y región (GLB-12)
  language: z.enum(SUPPORTED_LANGUAGES).nullable().catch(null),
  numberFormat: z.enum(NUMBER_FORMATS).nullable().catch(null),
  dateFormat: z.enum(DATE_FORMATS).nullable().catch(null),
  /** Moneda en la que se suman los totales; USD por defecto (plan §6.1). */
  reportingCurrency: CurrencyCodeSchema.catch('USD'),
  activeCurrencies: z
    .array(CurrencyCodeSchema)
    .transform(unique)
    .refine((codes) => codes.length > 0)
    .catch(['COP', 'USD']),

  // Módulos (GLB-09, GLB-17)
  moduleOrder: z
    .array(z.unknown())
    .transform(normalizeModuleOrder)
    .catch(() => [...DEFAULT_MODULE_ORDER]),
  hiddenModules: z
    .array(z.unknown())
    .transform((ids) => unique(ids.filter(isModuleId)))
    .catch([]),

  // Seguridad (GLB-11)
  biometricUnlock: z.boolean().catch(false),
  autoLockMinutes: z.literal(AUTO_LOCK_MINUTES).catch(1),
});

export type Preferences = z.infer<typeof PreferencesSchema>;

/** Lee preferencias de cualquier origen (lo guardado, una importación) y las deja válidas. */
export function parsePreferences(value: unknown): Preferences {
  const source = typeof value === 'object' && value !== null ? value : {};
  return PreferencesSchema.parse(source);
}

export const DEFAULT_PREFERENCES: Readonly<Preferences> = parsePreferences({});
