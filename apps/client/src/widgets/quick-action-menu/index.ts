// Widget quick-action-menu (W04) — API pública. FAB con su abanico de acciones rápidas del destino
// actual. Lo consume: application/layouts (shell de los módulos), que decide las acciones y qué hacer
// con cada una; el layout de cada módulo reserva FAB_CLEARANCE al final de su scroll.
export { FAB_CLEARANCE, FAB_MARGIN, QuickActionMenu } from './ui/quick-action-menu';
