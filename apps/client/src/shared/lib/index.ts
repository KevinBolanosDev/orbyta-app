// shared/lib — API pública. Utilidades sin negocio.
// Lo consumen: entities/preference (guarda las preferencias), entities/session (cuentas y sesión en
// el almacenamiento seguro), application/ (aviso sin conexión, cambio de módulo, ahorro de batería)
// y pages/hub (abrir un módulo). En F3 suma el event-bus y formateadores.
export { preferencesStorage } from './preferences-storage';
export { secureStorage } from './secure-storage';
export { useIsOnline } from './use-is-online';
export { useLowPowerMode } from './use-low-power-mode';
export { useSwitchModule } from './use-switch-module';
