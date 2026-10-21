// shared/lib — API pública. Utilidades sin negocio.
// Lo consumen: entities/preference (guarda las preferencias), application/ (aviso sin conexión y
// cambio de módulo, ahorro de batería) y pages/hub (abrir un módulo). En F3 suma el event-bus y formateadores.
export { preferencesStorage } from './preferences-storage';
export { useIsOnline } from './use-is-online';
export { useLowPowerMode } from './use-low-power-mode';
export { useSwitchModule } from './use-switch-module';
