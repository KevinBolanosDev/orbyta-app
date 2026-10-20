import { useMemo } from 'react';

import type { ModuleId } from '@/shared/config';

import { usePreferencesStore } from './preferences-store';

/**
 * Módulos que el usuario ve, en su orden: el orden guardado sin los que ocultó en GLB-09/GLB-17.
 * El Hub no es un módulo y nunca se oculta.
 */
export function visibleModules(
  order: readonly ModuleId[],
  hidden: readonly ModuleId[],
): ModuleId[] {
  return order.filter((id) => !hidden.includes(id));
}

/** Módulos visibles; solo se vuelve a calcular cuando cambia el orden o los ocultos. */
export function useVisibleModules(): ModuleId[] {
  const order = usePreferencesStore((state) => state.moduleOrder);
  const hidden = usePreferencesStore((state) => state.hiddenModules);
  return useMemo(() => visibleModules(order, hidden), [order, hidden]);
}
