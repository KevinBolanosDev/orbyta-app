// shared/lib — API pública. Utilidades sin negocio.
// Lo consumen: entities/preference (guarda las preferencias) y application/ (aviso sin conexión).
// En F3 suma el event-bus y formateadores.
export { preferencesStorage } from './preferences-storage';
export { useIsOnline } from './use-is-online';
