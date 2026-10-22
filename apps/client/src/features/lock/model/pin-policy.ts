// Reglas del PIN de desbloqueo (ADR 0024, GLB-02): 4 dígitos, como el pad del wireframe.

export const PIN_LENGTH = 4;

export type PinDigit = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9';

export const PIN_DIGITS: readonly PinDigit[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

export function isPinDigit(value: string): value is PinDigit {
  return /^\d$/.test(value);
}

/** Suma un dígito si aún cabe. */
export function appendPinDigit(pin: string, digit: PinDigit): string {
  return pin.length < PIN_LENGTH ? pin + digit : pin;
}

export function removePinDigit(pin: string): string {
  return pin.slice(0, -1);
}

/**
 * PIN fácil de adivinar: todos los dígitos iguales (0000) o seguidos hacia arriba o hacia abajo
 * (1234, 9876). Son los primeros que alguien prueba con el teléfono en la mano.
 */
export function isWeakPin(pin: string): boolean {
  const digits = Array.from(pin, Number);
  const steps = digits.slice(1).map((digit, index) => digit - (digits[index] ?? digit));
  const [first] = steps;
  if (first === undefined) return false;
  return Math.abs(first) <= 1 && steps.every((step) => step === first);
}
