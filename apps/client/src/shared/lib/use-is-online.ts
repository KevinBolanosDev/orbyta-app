import { useNetworkState } from 'expo-network';

/**
 * `false` solo cuando el dispositivo informa que no tiene red. Mientras no se sepa (arranque, web
 * sin la API de conexión), se asume que sí hay: un banner de "sin conexión" falso es peor que no
 * mostrarlo. Lo usa el shell para el aviso global de P37 (F2.2).
 */
export function useIsOnline(): boolean {
  const { isConnected, isInternetReachable } = useNetworkState();
  return isConnected !== false && isInternetReachable !== false;
}
