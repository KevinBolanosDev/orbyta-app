import { act } from '@testing-library/react-native';

import {
  activeWithReporting,
  CURRENCY_CODES,
  setCurrencyActive,
  setReportingCurrency,
  toggleActive,
} from './currencies';
import { getPreferences, setPreference } from './preferences-store';

describe('currencies', () => {
  afterEach(async () => {
    await act(() => {
      setPreference('reportingCurrency', 'USD');
      setPreference('activeCurrencies', ['COP', 'USD']);
    });
  });

  it('lists the currencies of the app', () => {
    expect(CURRENCY_CODES).toEqual(['COP', 'USD']);
  });

  it('keeps the reporting currency active', () => {
    expect(activeWithReporting(['COP'], 'USD')).toEqual(['COP', 'USD']);
    expect(activeWithReporting(['COP', 'USD'], 'COP')).toEqual(['COP', 'USD']);
    expect(toggleActive(['COP', 'USD'], 'USD', false, 'USD')).toEqual(['COP', 'USD']);
    expect(toggleActive(['COP', 'USD'], 'COP', false, 'USD')).toEqual(['USD']);
    expect(toggleActive(['USD'], 'COP', true, 'USD')).toEqual(['USD', 'COP']);
    expect(toggleActive(['COP', 'USD'], 'COP', true, 'USD')).toEqual(['COP', 'USD']);
  });

  it('saves the reporting and active currencies', async () => {
    await act(() => {
      setCurrencyActive('COP', false);
    });
    expect(getPreferences().activeCurrencies).toEqual(['USD']);
    await act(() => {
      setReportingCurrency('COP');
    });
    expect(getPreferences()).toMatchObject({
      reportingCurrency: 'COP',
      activeCurrencies: ['USD', 'COP'],
    });
    await act(() => {
      setCurrencyActive('COP', false);
    });
    expect(getPreferences().activeCurrencies).toEqual(['USD', 'COP']);
  });
});
