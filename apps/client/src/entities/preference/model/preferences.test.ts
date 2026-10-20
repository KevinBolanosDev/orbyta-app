import { DEFAULT_PREFERENCES, parsePreferences } from './preferences';

describe('preferences schema', () => {
  it('has the documented defaults', () => {
    expect(DEFAULT_PREFERENCES).toEqual({
      theme: 'system',
      reduceMotion: false,
      reduceTransparency: false,
      showGamification: true,
      privacyOnOpen: false,
      language: null,
      numberFormat: null,
      dateFormat: null,
      reportingCurrency: 'USD',
      activeCurrencies: ['COP', 'USD'],
      moduleOrder: ['expenses', 'stocks', 'wealth', 'agenda', 'habits'],
      hiddenModules: [],
      biometricUnlock: false,
      autoLockMinutes: 1,
    });
  });

  it('keeps valid values and replaces only the invalid ones', () => {
    const parsed = parsePreferences({
      theme: 'dark',
      language: 'en',
      numberFormat: 'fr-FR',
      autoLockMinutes: 7,
      reportingCurrency: 'COP',
      showGamification: 'yes',
    });
    expect(parsed.theme).toBe('dark');
    expect(parsed.language).toBe('en');
    expect(parsed.reportingCurrency).toBe('COP');
    expect(parsed.numberFormat).toBeNull();
    expect(parsed.autoLockMinutes).toBe(1);
    expect(parsed.showGamification).toBe(true);
  });

  it('cleans the module lists', () => {
    const parsed = parsePreferences({
      moduleOrder: ['wealth', 'wealth', 'crypto'],
      hiddenModules: ['agenda', 'agenda', 'crypto'],
    });
    expect(parsed.moduleOrder).toEqual(['wealth', 'expenses', 'stocks', 'agenda', 'habits']);
    expect(parsed.hiddenModules).toEqual(['agenda']);
  });

  it('never leaves the active currencies empty or repeated', () => {
    expect(parsePreferences({ activeCurrencies: [] }).activeCurrencies).toEqual(['COP', 'USD']);
    expect(parsePreferences({ activeCurrencies: ['USD', 'USD'] }).activeCurrencies).toEqual([
      'USD',
    ]);
  });

  it('falls back to the defaults for anything that is not an object', () => {
    expect(parsePreferences('dark')).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences(null)).toEqual(DEFAULT_PREFERENCES);
  });
});
