import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook } from '@testing-library/react-native';
import { getLocales } from 'expo-localization';
import { UnistylesRuntime } from 'react-native-unistyles';

import { getRegion, i18n } from '@/shared/i18n';

import { useAmountsHidden } from './amount-privacy';
import { hydratePreferences, resolveLanguage, resolveRegion } from './apply-preferences';
import { DEFAULT_PREFERENCES } from './preferences';
import {
  getPreferences,
  LEGACY_THEME_KEY,
  PREFERENCES_STORAGE_KEY,
  setPreference,
  usePreferences,
  usePreferencesStore,
} from './preferences-store';

// AsyncStorage es el mock oficial (jest.setup.ts); sus funciones ya son jest.fn y se usan con
// `mock…Once`. El dispositivo de las pruebas está en es-CO (mock de expo-localization).

const store = (state: object) =>
  AsyncStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify({ state, version: 1 }));

const stored = async () => {
  const raw = await AsyncStorage.getItem(PREFERENCES_STORAGE_KEY);
  return raw === null ? null : (JSON.parse(raw) as { state: Record<string, unknown> });
};

// persist guarda en segundo plano: se espera a que termine la escritura pendiente.
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('preferences store', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    usePreferencesStore.getState().resetPreferences();
    await flush();
    await AsyncStorage.clear();
  });

  afterEach(async () => {
    await i18n.changeLanguage('es');
  });

  it('starts with the defaults when nothing is stored and follows the system theme', async () => {
    const setAdaptive = jest.spyOn(UnistylesRuntime, 'setAdaptiveThemes');
    await expect(hydratePreferences()).resolves.toEqual(DEFAULT_PREFERENCES);
    expect(setAdaptive).toHaveBeenCalledWith(true);
    setAdaptive.mockRestore();
  });

  it('restores and applies the stored theme, language and region', async () => {
    await store({ theme: 'dark', language: 'en', numberFormat: 'en-US', dateFormat: 'ymd' });
    const setTheme = jest.spyOn(UnistylesRuntime, 'setTheme');

    const preferences = await hydratePreferences();

    expect(preferences.theme).toBe('dark');
    expect(setTheme).toHaveBeenCalledWith('dark');
    expect(i18n.resolvedLanguage).toBe('en');
    expect(getRegion()).toEqual({
      numberFormat: 'en-US',
      dateFormat: 'ymd',
      timeZone: 'America/Bogota',
    });
    setTheme.mockRestore();
  });

  it('replaces damaged values with the defaults', async () => {
    await store({ theme: 'sepia', autoLockMinutes: 3, privacyOnOpen: true });
    const preferences = await hydratePreferences();
    expect(preferences.theme).toBe('system');
    expect(preferences.autoLockMinutes).toBe(1);
    expect(preferences.privacyOnOpen).toBe(true);
  });

  it('ignores stored data that is not valid JSON', async () => {
    await AsyncStorage.setItem(PREFERENCES_STORAGE_KEY, '{not json');
    await expect(hydratePreferences()).resolves.toEqual(DEFAULT_PREFERENCES);
  });

  it('migrates the F1 theme key once and deletes it', async () => {
    await AsyncStorage.setItem(LEGACY_THEME_KEY, 'light');
    const preferences = await hydratePreferences();
    expect(preferences.theme).toBe('light');
    await expect(AsyncStorage.getItem(LEGACY_THEME_KEY)).resolves.toBeNull();
    expect((await stored())?.state['theme']).toBe('light');
  });

  it('keeps the stored preferences over the F1 theme key', async () => {
    await store({ theme: 'dark' });
    await AsyncStorage.setItem(LEGACY_THEME_KEY, 'light');
    const preferences = await hydratePreferences();
    expect(preferences.theme).toBe('dark');
    await expect(AsyncStorage.getItem(LEGACY_THEME_KEY)).resolves.toBeNull();
  });

  it('drops an invalid F1 theme key', async () => {
    await AsyncStorage.setItem(LEGACY_THEME_KEY, 'sepia');
    await expect(hydratePreferences()).resolves.toEqual(DEFAULT_PREFERENCES);
    await expect(AsyncStorage.getItem(LEGACY_THEME_KEY)).resolves.toBeNull();
  });

  it('starts with amounts hidden when "private mode on open" is on', async () => {
    await store({ privacyOnOpen: true });
    const { result } = await renderHook(() => useAmountsHidden());
    await act(async () => {
      await hydratePreferences();
    });
    expect(result.current).toBe(true);
  });

  it('falls back to the defaults when storage cannot be read', async () => {
    await store({ theme: 'dark' });
    // Tres lecturas al arrancar: preferencias y tema de F1 (migración) y la rehidratación.
    const down = new Error('storage down');
    jest
      .mocked(AsyncStorage.getItem)
      .mockRejectedValueOnce(down)
      .mockRejectedValueOnce(down)
      .mockRejectedValueOnce(down);
    await expect(hydratePreferences()).resolves.toEqual(DEFAULT_PREFERENCES);
  });

  it('stores a change and applies it at once', async () => {
    const setTheme = jest.spyOn(UnistylesRuntime, 'setTheme');
    const { result } = await renderHook(() => usePreferences((p) => p.theme));

    await act(() => {
      setPreference('theme', 'dark');
    });
    await flush();

    expect(result.current).toBe('dark');
    expect(setTheme).toHaveBeenCalledWith('dark');
    expect(getPreferences().theme).toBe('dark');
    expect((await stored())?.state['theme']).toBe('dark');
    setTheme.mockRestore();
  });

  it('switches the language and region at once, and back to the device', async () => {
    await act(() => {
      setPreference('language', 'en');
      setPreference('numberFormat', 'en-US');
    });
    expect(i18n.resolvedLanguage).toBe('en');
    expect(getRegion().numberFormat).toBe('en-US');

    await act(() => {
      setPreference('language', null);
      setPreference('numberFormat', null);
    });
    expect(i18n.resolvedLanguage).toBe('es');
    expect(getRegion().numberFormat).toBe('es-CO');
  });

  it('keeps a change for the session when it cannot be stored', async () => {
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('quota'));
    setPreference('showGamification', false);
    await flush();
    expect(getPreferences().showGamification).toBe(false);
  });
});

describe('effective language and region', () => {
  it('uses the chosen language or the device one', () => {
    expect(resolveLanguage({ language: 'en' })).toBe('en');
    expect(resolveLanguage({ language: null })).toBe('es');
  });

  it('uses each chosen format over the device one', () => {
    jest.mocked(getLocales).mockReturnValueOnce([
      {
        ...getLocales()[0],
        languageCode: 'en',
        regionCode: 'US',
        decimalSeparator: '.',
      },
    ]);
    expect(resolveRegion({ numberFormat: 'es-CO', dateFormat: null })).toEqual({
      numberFormat: 'es-CO',
      dateFormat: 'mdy',
      timeZone: 'America/Bogota',
    });
  });
});
