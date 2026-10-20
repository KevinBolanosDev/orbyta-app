import { act, renderHook } from '@testing-library/react-native';

import { setPreference } from './preferences-store';
import { useVisibleModules, visibleModules } from './visible-modules';

describe('visible modules', () => {
  afterEach(async () => {
    await act(() => {
      setPreference('moduleOrder', ['expenses', 'stocks', 'wealth', 'agenda', 'habits']);
      setPreference('hiddenModules', []);
    });
  });

  it('keeps the order and drops the hidden ones', () => {
    expect(visibleModules(['habits', 'stocks', 'expenses'], ['stocks'])).toEqual([
      'habits',
      'expenses',
    ]);
    expect(visibleModules(['agenda'], [])).toEqual(['agenda']);
  });

  it('follows the stored order and visibility', async () => {
    const { result } = await renderHook(() => useVisibleModules());
    expect(result.current).toEqual(['expenses', 'stocks', 'wealth', 'agenda', 'habits']);

    await act(() => {
      setPreference('moduleOrder', ['habits', 'agenda', 'wealth', 'stocks', 'expenses']);
      setPreference('hiddenModules', ['wealth']);
    });
    expect(result.current).toEqual(['habits', 'agenda', 'stocks', 'expenses']);
  });
});
