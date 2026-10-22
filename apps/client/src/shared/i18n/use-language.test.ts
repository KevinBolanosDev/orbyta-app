import { act, renderHook } from '@testing-library/react-native';

import { i18n } from './i18n';
import { applyLanguage, useLanguage } from './use-language';

describe('language', () => {
  afterEach(async () => {
    // El hook sigue montado hasta la limpieza: el cambio va dentro de act.
    await act(async () => {
      await i18n.changeLanguage('es');
    });
  });

  it('starts in the device language (Spanish in the tests)', async () => {
    const { result } = await renderHook(() => useLanguage());
    expect(result.current).toBe('es');
  });

  it('switches in place', async () => {
    const { result } = await renderHook(() => useLanguage());
    await act(() => {
      applyLanguage('en');
    });
    expect(result.current).toBe('en');
    expect(i18n.t('modules.expenses')).toBe('Expenses');
  });
});
