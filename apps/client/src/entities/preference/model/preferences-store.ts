import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

import { preferencesStorage } from '@/shared/lib';
import { isThemePreference } from '@/shared/ui';

import { DEFAULT_PREFERENCES, parsePreferences, type Preferences } from './preferences';

/** Clave de las preferencias. public/index.html lee de aquí el tema antes de cargar el JS. */
export const PREFERENCES_STORAGE_KEY = 'gravyx.preferences';
/** Clave del tema en F1, antes de este store; se migra una vez y se borra. */
export const LEGACY_THEME_KEY = 'gravyx.theme';
const PREFERENCES_VERSION = 1;

interface PreferencesActions {
  setPreference: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void;
  resetPreferences: () => void;
}

type PreferencesState = Preferences & PreferencesActions;

// Si el almacenamiento falla, la preferencia queda activa en esta sesión y no se rompe nada.
const safeStorage: StateStorage = {
  async getItem(key) {
    try {
      return await preferencesStorage.get(key);
    } catch {
      return null;
    }
  },
  async setItem(key, value) {
    try {
      await preferencesStorage.set(key, value);
    } catch {
      // Sin espacio o sin acceso: se sigue con el valor en memoria.
    }
  },
  async removeItem(key) {
    try {
      await preferencesStorage.remove(key);
    } catch {
      // Nada que hacer: la próxima escritura lo reemplaza.
    }
  },
};

/** Solo los datos, sin las acciones, para guardar y para validar lo guardado. */
function pickPreferences(state: Preferences): Preferences {
  return parsePreferences(state);
}

export const usePreferencesStore = create<PreferencesState>()(
  persist<PreferencesState, [], [], Preferences>(
    (set) => ({
      ...DEFAULT_PREFERENCES,
      setPreference: (key, value) => {
        set({ [key]: value } as Partial<Preferences>);
      },
      resetPreferences: () => {
        set({ ...DEFAULT_PREFERENCES });
      },
    }),
    {
      name: PREFERENCES_STORAGE_KEY,
      version: PREFERENCES_VERSION,
      storage: createJSONStorage(() => safeStorage),
      // La app decide cuándo leer lo guardado (hydratePreferences, con la splash visible).
      skipHydration: true,
      partialize: pickPreferences,
      // Lo guardado puede venir de otra versión o estar dañado: se valida campo por campo.
      merge: (persisted, current) => ({ ...current, ...parsePreferences(persisted) }),
      // Versiones futuras: transformar aquí el formato viejo antes de validar.
      migrate: (persisted) => parsePreferences(persisted),
    },
  ),
);

/**
 * Lleva el tema de F1 (clave propia) al store la primera vez. Si ya hay preferencias guardadas, la
 * clave vieja solo se borra.
 */
async function migrateLegacyTheme(): Promise<void> {
  const [stored, legacy] = await Promise.all([
    safeStorage.getItem(PREFERENCES_STORAGE_KEY),
    safeStorage.getItem(LEGACY_THEME_KEY),
  ]);
  if (legacy === null) return;
  if (stored === null && isThemePreference(legacy)) {
    const state = { ...DEFAULT_PREFERENCES, theme: legacy };
    await safeStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({ state, version: PREFERENCES_VERSION }),
    );
  }
  await safeStorage.removeItem(LEGACY_THEME_KEY);
}

/** Lee las preferencias guardadas (una vez al arrancar, con la splash visible). */
export async function rehydratePreferences(): Promise<Preferences> {
  await migrateLegacyTheme();
  await usePreferencesStore.persist.rehydrate();
  return pickPreferences(usePreferencesStore.getState());
}

export function getPreferences(): Preferences {
  return pickPreferences(usePreferencesStore.getState());
}

/** Cambia una preferencia: se guarda y sus efectos (tema, idioma, región) se aplican al instante. */
export function setPreference<K extends keyof Preferences>(key: K, value: Preferences[K]): void {
  usePreferencesStore.getState().setPreference(key, value);
}

/** Lee una parte de las preferencias y re-renderiza solo si esa parte cambia. */
export function usePreferences<T>(selector: (preferences: Preferences) => T): T {
  return usePreferencesStore(selector);
}
