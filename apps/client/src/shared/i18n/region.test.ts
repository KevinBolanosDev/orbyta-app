import { act, renderHook } from '@testing-library/react-native';

import {
  applyRegion,
  DATE_PATTERNS,
  formatShortDate,
  getRegion,
  useNumberLocale,
  useTimeZone,
} from './region';

const COLOMBIA = { numberFormat: 'es-CO', dateFormat: 'dmy', timeZone: 'America/Bogota' } as const;

describe('active region', () => {
  afterEach(async () => {
    // Puede quedar un lector montado hasta la limpieza: el cambio va dentro de act.
    await act(() => {
      applyRegion(COLOMBIA);
    });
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

  it('writes the short date in each format and in the time zone of the user', () => {
    // 03:00 UTC del 23 de octubre: en Bogotá todavía es el 22.
    const date = new Date('2026-10-23T03:00:00Z');
    expect(formatShortDate(date, 'dmy', 'America/Bogota')).toBe('22/10/2026');
    expect(formatShortDate(date, 'mdy', 'America/Bogota')).toBe('10/22/2026');
    expect(formatShortDate(date, 'ymd', 'America/Bogota')).toBe('2026-10-22');
    expect(formatShortDate(date, 'dmy', 'UTC')).toBe('23/10/2026');
  });
});
