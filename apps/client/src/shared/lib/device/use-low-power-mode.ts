import { useLowPowerMode as useSystemLowPowerMode } from 'expo-battery';

/**
 * `true` con el ahorro de batería del sistema activo (Android e iOS). En web no hay una señal
 * confiable: ver use-low-power-mode.web.ts. Lo usa application/ para quietar los bucles (§4).
 */
export function useLowPowerMode(): boolean {
  return useSystemLowPowerMode();
}
