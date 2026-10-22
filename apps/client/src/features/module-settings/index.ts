// features/module-settings — API pública. GL07 (reordenar módulos arrastrando, con "Subir" y
// "Bajar" para el lector de pantalla) y las acciones de GLB-17: mostrar u ocultar un módulo y elegir
// su posición en el Hub. Todo queda en las preferencias (orden y ocultos).
// Lo consumen: pages/settings (GLB-09, sección Módulos) y pages/module-settings (GLB-17).
export {
  moveModule,
  movePosition,
  orderFromPositions,
  positionsFromOrder,
  type ModulePositions,
} from './model/module-order';
export {
  moveModuleTo,
  setModuleOrder,
  setModuleVisible,
  useModuleSettings,
} from './model/module-settings';
export { PositionSheet } from './ui/position-sheet';
export { SortableModuleList, type SortableModuleListProps } from './ui/sortable-module-list';
