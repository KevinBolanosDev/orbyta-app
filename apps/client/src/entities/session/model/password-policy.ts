// Reglas de la contraseña nueva (GLB-04, validación en vivo). Las mismas reglas las aplica el
// adaptador al registrar o restablecer, así la UI y el repositorio no se contradicen.

export interface PasswordRules {
  /** Al menos 8 caracteres. */
  length: boolean;
  /** Al menos un número. */
  number: boolean;
  /** Al menos un símbolo (cualquier carácter que no sea letra, número ni espacio). */
  symbol: boolean;
}

export const PASSWORD_MIN_LENGTH = 8;

export function passwordRules(password: string): PasswordRules {
  return {
    // Por puntos de código: "ñ" o un emoji cuentan como un carácter.
    length: Array.from(password).length >= PASSWORD_MIN_LENGTH,
    number: /\p{Nd}/u.test(password),
    symbol: /[^\p{L}\p{Nd}\s]/u.test(password),
  };
}

export function isStrongPassword(password: string): boolean {
  const rules = passwordRules(password);
  return rules.length && rules.number && rules.symbol;
}
