import { formatHubDate } from './format-hub-date';

// 17 de octubre de 2026 a las 23:30 en Bogotá (UTC-5) ya es 18 en UTC.
const DATE = new Date('2026-10-18T04:30:00Z');

describe('formatHubDate', () => {
  it('writes the weekday and date in Spanish with a capital letter', () => {
    expect(formatHubDate(DATE, 'es', 'America/Bogota')).toBe('Sábado, 17 de octubre');
  });

  it('writes it in English', () => {
    expect(formatHubDate(DATE, 'en', 'America/Bogota')).toBe('Saturday, October 17');
  });

  it('uses the time zone of the user', () => {
    expect(formatHubDate(DATE, 'en', 'UTC')).toBe('Sunday, October 18');
  });
});
