import type { ModuleId } from '@/shared/config';

// Orden de los módulos (GL07, GLB-17) como funciones puras. `movePosition` corre también en el hilo
// de UI mientras se arrastra una fila (por eso es un worklet).

/** Posición de cada módulo (0 = primero), la forma que usa la lista mientras se arrastra. */
export type ModulePositions = Record<string, number>;

/** Mueve `id` a `toIndex` y corre los demás un lugar. Fuera de rango, se queda en el borde. */
export function moveModule(order: readonly ModuleId[], id: ModuleId, toIndex: number): ModuleId[] {
  const from = order.indexOf(id);
  if (from === -1) return [...order];
  const to = Math.min(Math.max(toIndex, 0), order.length - 1);
  const next = order.filter((item) => item !== id);
  next.splice(to, 0, id);
  return next;
}

export function positionsFromOrder(order: readonly ModuleId[]): ModulePositions {
  return Object.fromEntries(order.map((id, index) => [id, index]));
}

/** El orden que describen las posiciones (de la primera a la última). */
export function orderFromPositions(positions: ModulePositions): ModuleId[] {
  return Object.entries(positions)
    .sort(([, a], [, b]) => a - b)
    .map(([id]) => id as ModuleId);
}

/** Lo mismo que `moveModule`, sobre posiciones: lo que pasa en cada cuadro del arrastre. */
export function movePosition(positions: ModulePositions, id: string, to: number): ModulePositions {
  'worklet';
  const from = positions[id];
  if (from === undefined || from === to) return positions;
  const next: ModulePositions = {};
  for (const [key, position] of Object.entries(positions)) {
    if (key === id) next[key] = to;
    else if (from < to && position > from && position <= to) next[key] = position - 1;
    else if (from > to && position >= to && position < from) next[key] = position + 1;
    else next[key] = position;
  }
  return next;
}
