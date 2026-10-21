import { useTabTrigger } from 'expo-router/ui';
import { useCallback } from 'react';

import type { ModuleId } from '@/shared/config';

/**
 * Cambia al Hub o a un módulo con la acción de pestañas de los destinos principales (ADR 0022): el
 * módulo al que se vuelve conserva su pestaña y su scroll (`router.navigate` lo reiniciaría). Solo
 * funciona dentro del navegador de módulos (Hub, módulos y lo que se pinte en su marco).
 */
export function useSwitchModule(): (id: ModuleId | 'hub') => void {
  const { switchTab } = useTabTrigger({ name: 'index' });
  return useCallback(
    (id: ModuleId | 'hub') => {
      switchTab(id === 'hub' ? 'index' : id, { resetOnFocus: false });
    },
    [switchTab],
  );
}
