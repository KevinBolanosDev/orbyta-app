import type { LucideIcon } from 'lucide-react-native';
import ArrowLeftRight from 'lucide-react-native/icons/arrow-left-right';
import CalendarPlus from 'lucide-react-native/icons/calendar-plus';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import Receipt from 'lucide-react-native/icons/receipt';
import ScanLine from 'lucide-react-native/icons/scan-line';
import TrendingUp from 'lucide-react-native/icons/trending-up';

import type { ModuleId } from '@repo/ui/tokens';

// Acciones rápidas del FAB (W04, plan §5: "+" contextual). Cada módulo aporta las suyas; el menú
// muestra primero las del módulo actual y después la principal de cada otro módulo visible. Los
// textos salen de i18n con el id (`nav.quickActions.actions.<id>`).

export interface QuickAction {
  id: 'expense' | 'scan' | 'trade' | 'valuation' | 'event' | 'habit';
  moduleId: ModuleId;
  icon: LucideIcon;
}

/** Acciones de cada módulo; la primera es la principal (la que se ofrece desde otros módulos). */
export const QUICK_ACTIONS: Readonly<Record<ModuleId, readonly QuickAction[]>> = {
  expenses: [
    { id: 'expense', moduleId: 'expenses', icon: Receipt },
    { id: 'scan', moduleId: 'expenses', icon: ScanLine },
  ],
  stocks: [{ id: 'trade', moduleId: 'stocks', icon: ArrowLeftRight }],
  wealth: [{ id: 'valuation', moduleId: 'wealth', icon: TrendingUp }],
  agenda: [{ id: 'event', moduleId: 'agenda', icon: CalendarPlus }],
  habits: [{ id: 'habit', moduleId: 'habits', icon: CircleCheck }],
};

/**
 * Acciones del menú para el destino actual. En un módulo: todas las suyas y luego la principal de
 * cada otro módulo visible. En el Hub: la principal de cada módulo visible (y Escanear, que es la
 * acción central de Gastos). Siempre en el orden del usuario.
 */
export function quickActionsFor(
  current: ModuleId | 'hub',
  visible: readonly ModuleId[],
): QuickAction[] {
  if (current === 'hub') {
    return visible.flatMap((id) =>
      id === 'expenses' ? [...QUICK_ACTIONS.expenses] : QUICK_ACTIONS[id].slice(0, 1),
    );
  }
  const others = visible.filter((id) => id !== current).flatMap((id) => QUICK_ACTIONS[id][0] ?? []);
  return [...QUICK_ACTIONS[current], ...others];
}
