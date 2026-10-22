import { getPreferences, setPreference, usePreferences } from '@/entities/preference';
import type { ModuleId } from '@/shared/config';

import { moveModule } from './module-order';

// Acciones de GLB-17 y GL07 sobre las preferencias (ADR 0021). Ocultar un módulo solo lo saca del
// Hub, el conmutador, el riel y el menú rápido: sus datos y sus rutas siguen ahí.

export function setModuleVisible(id: ModuleId, visible: boolean): void {
  const hidden = getPreferences().hiddenModules;
  const next = visible
    ? hidden.filter((item) => item !== id)
    : hidden.includes(id)
      ? hidden
      : [...hidden, id];
  setPreference('hiddenModules', next);
}

/** Lleva el módulo a la posición `index` (0 = primero) del orden del Hub. */
export function moveModuleTo(id: ModuleId, index: number): void {
  setPreference('moduleOrder', moveModule(getPreferences().moduleOrder, id, index));
}

export function setModuleOrder(order: readonly ModuleId[]): void {
  setPreference('moduleOrder', [...order]);
}

/** Lo que muestra GLB-17 de un módulo: si se ve y su posición (desde 1) entre todos. */
export function useModuleSettings(id: ModuleId) {
  const order = usePreferences((preferences) => preferences.moduleOrder);
  const hidden = usePreferences((preferences) => preferences.hiddenModules);
  return {
    visible: !hidden.includes(id),
    position: order.indexOf(id) + 1,
    order,
  };
}
