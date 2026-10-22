// features/lock — API pública. Bloqueo local (ADR 0024): PIN de 4 dígitos con hash en el
// almacenamiento seguro, biometría del sistema, espera progresiva tras 5 fallos y bloqueo
// automático al volver de segundo plano. Incluye GL02 (PinPad, PinDots) y el flujo de crear PIN.
// Lo consumen: application/ (lee el PIN al arrancar, sigue a la sesión y a segundo plano, y monta la
// capa de bloqueo), pages/lock (GLB-02 y crear PIN), pages/security-settings (GLB-11: biometría,
// cambiar PIN) y pages/settings (el método de desbloqueo en la fila de Seguridad).
export { createPinRepository, LOCK_STORAGE_KEYS, type PinRepository } from './api/pin-repository';
export {
  attemptsLeft,
  FREE_ATTEMPTS,
  LOCKOUT_STEPS_MS,
  lockoutDelayMs,
  NO_ATTEMPTS,
  registerFailure,
  remainingLockoutMs,
  shouldLockOnReturn,
  type PinAttempts,
} from './model/lock-rules';
export {
  finishPinSetup,
  forgotPin,
  loadLock,
  resetLock,
  setPinRepository,
  submitPin,
  useLockStatus,
  useLockStore,
  type LockStatus,
  type PinResult,
} from './model/lock-store';
export { PIN_LENGTH } from './model/pin-policy';
export {
  useAutoLock,
  useBiometricSetting,
  useBiometricSupport,
  useBiometricUnlock,
  useLockSession,
} from './model/use-lock-hooks';
export { useUnlockForm } from './model/use-unlock-form';
export { useBiometricMethod } from './ui/biometric-method';
export { ChangePin } from './ui/change-pin';
export { PinDots } from './ui/pin-dots';
export { PinPad } from './ui/pin-pad';
export { MessageLine, PinSetup } from './ui/pin-setup';
