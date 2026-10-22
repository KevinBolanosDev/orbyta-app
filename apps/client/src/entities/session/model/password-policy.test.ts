import { isStrongPassword, passwordRules } from './password-policy';

describe('password policy', () => {
  it('checks length, number and symbol one by one', () => {
    expect(passwordRules('')).toEqual({ length: false, number: false, symbol: false });
    expect(passwordRules('abcdefgh')).toEqual({ length: true, number: false, symbol: false });
    expect(passwordRules('abc1')).toEqual({ length: false, number: true, symbol: false });
    expect(passwordRules('a b!')).toEqual({ length: false, number: false, symbol: true });
  });

  it('accepts only passwords that meet every rule', () => {
    expect(isStrongPassword('Cafe2026!')).toBe(true);
    expect(isStrongPassword('Cafe2026')).toBe(false);
    expect(isStrongPassword('C4!')).toBe(false);
  });

  it('counts characters, not code units, and does not take spaces as symbols', () => {
    expect(passwordRules('ñandú12').length).toBe(false);
    expect(passwordRules('ñandú123').length).toBe(true);
    expect(passwordRules('clave 12').symbol).toBe(false);
  });
});
