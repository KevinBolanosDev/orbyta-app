import {
  attemptsLeft,
  FREE_ATTEMPTS,
  formatWait,
  LOCKOUT_STEPS_MS,
  lockoutDelayMs,
  NO_ATTEMPTS,
  registerFailure,
  remainingLockoutMs,
  shouldLockOnReturn,
} from './lock-rules';
import { appendPinDigit, isPinDigit, isWeakPin, PIN_LENGTH, removePinDigit } from './pin-policy';

describe('pin policy', () => {
  it('writes up to four digits and deletes the last one', () => {
    let pin = '';
    for (const digit of ['1', '3', '5', '7', '9'] as const) pin = appendPinDigit(pin, digit);
    expect(pin).toBe('1357');
    expect(pin).toHaveLength(PIN_LENGTH);
    expect(removePinDigit(pin)).toBe('135');
    expect(removePinDigit('')).toBe('');
  });

  it('only takes single digits from the keyboard', () => {
    expect(isPinDigit('7')).toBe(true);
    expect(isPinDigit('a')).toBe(false);
    expect(isPinDigit('12')).toBe(false);
  });

  it('rejects repeated and straight PINs', () => {
    for (const pin of ['0000', '7777', '1234', '6789', '9876', '3210']) {
      expect(isWeakPin(pin)).toBe(true);
    }
    for (const pin of ['1357', '2580', '0987', '7890', '1122', '2468']) {
      expect(isWeakPin(pin)).toBe(false);
    }
    expect(isWeakPin('5')).toBe(false);
  });
});

describe('lockout', () => {
  const now = 1_000_000;

  it('lets five tries go by and then waits longer each time', () => {
    expect(lockoutDelayMs(FREE_ATTEMPTS - 1)).toBe(0);
    expect(lockoutDelayMs(FREE_ATTEMPTS)).toBe(30_000);
    expect(lockoutDelayMs(FREE_ATTEMPTS + 1)).toBe(60_000);
    expect(lockoutDelayMs(FREE_ATTEMPTS + 2)).toBe(5 * 60_000);
    expect(lockoutDelayMs(FREE_ATTEMPTS + 30)).toBe(LOCKOUT_STEPS_MS.at(-1));
  });

  it('counts failures and sets the end of the wait', () => {
    let attempts = NO_ATTEMPTS;
    for (let index = 0; index < FREE_ATTEMPTS - 1; index += 1) {
      attempts = registerFailure(attempts, now);
    }
    expect(attempts).toEqual({ failures: 4, lockedUntil: null });
    expect(attemptsLeft(attempts)).toBe(1);

    attempts = registerFailure(attempts, now);
    expect(attempts).toEqual({ failures: 5, lockedUntil: now + 30_000 });
    expect(attemptsLeft(attempts)).toBe(0);
    expect(remainingLockoutMs(attempts, now + 10_000)).toBe(20_000);
    expect(remainingLockoutMs(attempts, now + 40_000)).toBe(0);
    expect(remainingLockoutMs(NO_ATTEMPTS, now)).toBe(0);
  });

  it('formats the wait rounding up', () => {
    expect(formatWait(30_000)).toBe('0:30');
    expect(formatWait(29_001)).toBe('0:30');
    expect(formatWait(5 * 60_000)).toBe('5:00');
    expect(formatWait(61_000)).toBe('1:01');
  });
});

describe('auto lock', () => {
  it('locks once the chosen time in the background has passed', () => {
    expect(shouldLockOnReturn(0, 59_999, 1)).toBe(false);
    expect(shouldLockOnReturn(0, 60_000, 1)).toBe(true);
    expect(shouldLockOnReturn(0, 0, 0)).toBe(true);
    expect(shouldLockOnReturn(null, 1_000_000, 0)).toBe(false);
  });
});
