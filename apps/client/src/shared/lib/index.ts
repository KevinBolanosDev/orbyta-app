// shared/lib — API pública. Utilidades sin negocio.
// Lo consumen: entities/preference (guarda las preferencias), entities/session (cuentas y sesión en
// el almacenamiento seguro), features/lock (PIN en el almacenamiento seguro y biometría),
// application/ (aviso sin conexión, cambio de módulo, ahorro de batería, privacidad de pantalla),
// pages/hub (abrir un módulo) y pages/security-settings (este equipo en las sesiones). Lo que habla con el equipo (biometría, privacidad de pantalla,
// almacenamiento seguro, ahorro de batería) va en device/, cada uno con su versión web. En F3 suma
// el event-bus y formateadores.
export {
  authenticateWithBiometrics,
  getBiometricSupport,
  NO_BIOMETRICS,
  type BiometricKind,
  type BiometricPromptTexts,
  type BiometricSupport,
} from './device/biometrics';
export { preferencesStorage } from './preferences-storage';
export { protectScreen } from './device/screen-privacy';
export {
  browserFromUserAgent,
  thisDevice,
  type DeviceKind,
  type ThisDevice,
} from './device/this-device';
export { secureStorage } from './device/secure-storage';
export { useIsOnline } from './use-is-online';
export { useLowPowerMode } from './device/use-low-power-mode';
export { useSwitchModule } from './use-switch-module';
