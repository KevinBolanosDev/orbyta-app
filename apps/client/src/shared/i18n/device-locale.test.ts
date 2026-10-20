import { getCalendars, getLocales, type Locale } from 'expo-localization';

import { getDeviceLanguage, getDeviceRegion } from './device-locale';

// El mock de jest.setup.ts es un dispositivo en es-CO; cada caso cambia solo lo que necesita.
const withLocale = (overrides: Partial<Locale>) => {
  jest.mocked(getLocales).mockReturnValueOnce([{ ...getLocales()[0], ...overrides }]);
};

describe('device language', () => {
  it('uses the device language when the app has it', () => {
    withLocale({ languageCode: 'en' });
    expect(getDeviceLanguage()).toBe('en');
  });

  it('falls back to Spanish for any other language', () => {
    withLocale({ languageCode: 'fr' });
    expect(getDeviceLanguage()).toBe('es');
    withLocale({ languageCode: null });
    expect(getDeviceLanguage()).toBe('es');
  });
});

describe('device region', () => {
  it('reads the Colombian defaults', () => {
    expect(getDeviceRegion()).toEqual({
      numberFormat: 'es-CO',
      dateFormat: 'dmy',
      timeZone: 'America/Bogota',
    });
  });

  it('uses month-first dates and dot decimals in the United States', () => {
    withLocale({ regionCode: 'US', decimalSeparator: '.' });
    expect(getDeviceRegion()).toMatchObject({ numberFormat: 'en-US', dateFormat: 'mdy' });
  });

  it('guesses the number format from the language when the separator is unknown', () => {
    withLocale({ decimalSeparator: null, languageCode: 'en', regionCode: null });
    expect(getDeviceRegion()).toMatchObject({ numberFormat: 'en-US', dateFormat: 'dmy' });
    withLocale({ decimalSeparator: null, languageCode: 'es' });
    expect(getDeviceRegion().numberFormat).toBe('es-CO');
  });

  it('falls back to Bogotá when the device has no time zone', () => {
    jest.mocked(getCalendars).mockReturnValueOnce([{ ...getCalendars()[0], timeZone: null }]);
    expect(getDeviceRegion().timeZone).toBe('America/Bogota');
  });
});
