import { act, renderHook } from '@testing-library/react-native';

import { applyRegion, DATE_PATTERNS, getRegion, useNumberLocale, useTimeZone } from './region';

const COLOMBIA = { numberFormat: 'es-CO', dateFormat: 'dmy', timeZone: 'America/Bogota' } as const;

describe('active region', () => {
  afterEach(() => {
    applyRegion(COLOMBIA);
  });

  it('starts in Colombian format', () => {
    expect(getRegion()).toEqual(COLOMBIA);
  });

  it('re-renders the readers when it changes', async () => {
    const { result } = await renderHook(() => ({
      locale: useNumberLocale(),
      timeZone: useTimeZone(),
    }));
    expect(result.current).toEqual({ locale: 'es-CO', timeZone: 'America/Bogota' });

    await act(() => {
      applyRegion({ numberFormat: 'en-US', dateFormat: 'mdy', timeZone: 'America/New_York' });
    });
    expect(result.current).toEqual({ locale: 'en-US', timeZone: 'America/New_York' });
  });

  it('keeps the same object when nothing changes', () => {
    const before = getRegion();
    applyRegion({ ...COLOMBIA });
    expect(getRegion()).toBe(before);
  });

  it('has a date-fns pattern for each date format', () => {
    expect(DATE_PATTERNS).toEqual({ dmy: 'dd/MM/yyyy', mdy: 'MM/dd/yyyy', ymd: 'yyyy-MM-dd' });
  });
});
