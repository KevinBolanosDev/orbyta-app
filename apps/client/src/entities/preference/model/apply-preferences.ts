import { applyLanguage, applyRegion, getDeviceLanguage, getDeviceRegion } from '@/shared/i18n';
import { applyThemePreference } from '@/shared/ui';

import { useAmountsHiddenStore } from './amount-privacy';
import type { Preferences } from './preferences';
import { rehydratePreferences, usePreferencesStore } from './preferences-store';

// Efectos de las preferencias fuera de React: el tema lo aplica Unistyles, el idioma i18next y la
// región shared/i18n, sin re-renderizar todo el árbol. Se aplican al hidratar y en cada cambio.

/** Idioma efectivo: el elegido o, si sigue al dispositivo, el del dispositivo. */
export function resolveLanguage(preferences: Pick<Preferences, 'language'>) {
  return preferences.language ?? getDeviceLanguage();
}

/** Región efectiva: cada formato elegido manda sobre el del dispositivo. */
export function resolveRegion(preferences: Pick<Preferences, 'numberFormat' | 'dateFormat'>) {
  const device = getDeviceRegion();
  return {
    numberFormat: preferences.numberFormat ?? device.numberFormat,
    dateFormat: preferences.dateFormat ?? device.dateFormat,
    timeZone: device.timeZone,
  };
}

function applyAll(preferences: Preferences): void {
  applyThemePreference(preferences.theme);
  applyLanguage(resolveLanguage(preferences));
  applyRegion(resolveRegion(preferences));
}

// Cada cambio aplica solo lo que cambió. Se registra una vez, al cargar el módulo, así funciona
// también antes de hidratar (el catálogo y las pruebas cambian preferencias sin pasar por el arranque).
usePreferencesStore.subscribe((next, previous) => {
  if (next.theme !== previous.theme) applyThemePreference(next.theme);
  if (next.language !== previous.language) applyLanguage(resolveLanguage(next));
  if (next.numberFormat !== previous.numberFormat || next.dateFormat !== previous.dateFormat) {
    applyRegion(resolveRegion(next));
  }
});

/**
 * Arranque: lee lo guardado, aplica tema, idioma y región, y abre con los montos ocultos si así se
 * eligió. Lo espera application/ antes de ocultar la splash.
 */
export async function hydratePreferences(): Promise<Preferences> {
  const preferences = await rehydratePreferences();
  applyAll(preferences);
  useAmountsHiddenStore.setState({ hidden: preferences.privacyOnOpen });
  return preferences;
}
