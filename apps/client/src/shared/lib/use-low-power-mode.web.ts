/**
 * Web: expo-battery no implementa el aviso de ahorro de batería en el navegador (su
 * `addListener` no existe y `useLowPowerMode` lanzaba al montar). Se asume sin ahorro; con
 * "reducir movimiento" del sistema la aurora igual se queda quieta.
 */
// eslint-disable-next-line @eslint-react/no-unnecessary-use-prefix -- misma API que la versión nativa
export function useLowPowerMode(): boolean {
  return false;
}
