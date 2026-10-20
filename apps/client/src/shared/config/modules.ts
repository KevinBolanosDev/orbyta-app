import type { Href } from 'expo-router';
import type { ParseKeys } from 'i18next';
import type { LucideIcon } from 'lucide-react-native';
import ArrowLeftRight from 'lucide-react-native/icons/arrow-left-right';
import Briefcase from 'lucide-react-native/icons/briefcase';
import Calendar from 'lucide-react-native/icons/calendar';
import ChartPie from 'lucide-react-native/icons/chart-pie';
import Clock from 'lucide-react-native/icons/clock';
import Globe from 'lucide-react-native/icons/globe';
import House from 'lucide-react-native/icons/house';
import Landmark from 'lucide-react-native/icons/landmark';
import LayoutDashboard from 'lucide-react-native/icons/layout-dashboard';
import List from 'lucide-react-native/icons/list';
import ListChecks from 'lucide-react-native/icons/list-checks';
import Repeat from 'lucide-react-native/icons/repeat';
import ScanLine from 'lucide-react-native/icons/scan-line';
import Sparkles from 'lucide-react-native/icons/sparkles';
import Star from 'lucide-react-native/icons/star';
import Sun from 'lucide-react-native/icons/sun';
import Tags from 'lucide-react-native/icons/tags';
import Target from 'lucide-react-native/icons/target';
import TrendingUp from 'lucide-react-native/icons/trending-up';
import Wallet from 'lucide-react-native/icons/wallet';

import { MODULE_IDS, type ModuleId } from '@repo/ui/tokens';

// Registro de módulos (plan §5, ADR 0022): la única fuente de rutas, pestañas, íconos y orden por
// defecto. Lo leen el conmutador (W02), el riel, la tab bar de cada módulo (W03), el Hub, el menú
// rápido (W04) y la configuración (GLB-09 y GLB-17). Los textos salen de i18n con el id: el
// módulo usa `modules.<id>` y cada pestaña `nav.tabs.<módulo>.<pestaña>`.

export { MODULE_IDS, type ModuleId };

export interface ModuleTab<TabId extends string = string> {
  id: TabId;
  /** Segmento de la ruta dentro del módulo; vacío en la pestaña inicial (`index`). */
  segment: string;
  icon: LucideIcon;
  /** Acción central de la tab bar (Escanear en Gastos), no una pestaña común. */
  central?: true;
}

export interface ModuleDefinition<Id extends ModuleId = ModuleId, TabId extends string = string> {
  id: Id;
  /** Ruta raíz, en inglés e igual en web y móvil (plan §4.2). */
  route: `/${Id}`;
  tabs: readonly ModuleTab<TabId>[];
}

/** Pestañas de cada módulo, en el orden de la tab bar (plan §5). */
export const MODULE_TABS = {
  expenses: ['overview', 'transactions', 'scan', 'budgets', 'analytics'],
  stocks: ['portfolio', 'market', 'watchlist', 'trades', 'insights'],
  wealth: ['overview', 'assets', 'liabilities', 'projections'],
  agenda: ['calendar', 'upcoming', 'categories'],
  habits: ['today', 'list', 'goals', 'tasks'],
} as const satisfies Record<ModuleId, readonly string[]>;

export type ModuleTabId<Id extends ModuleId = ModuleId> = (typeof MODULE_TABS)[Id][number];

/** Fase del plan en que se construyen las pantallas de cada módulo (las muestran los placeholders). */
export const MODULE_PHASE = {
  expenses: 'F4',
  stocks: 'F5',
  wealth: 'F6',
  agenda: 'F7',
  habits: 'F8',
} as const satisfies Record<ModuleId, string>;

/** Arma las pestañas de un módulo: la primera es la ruta raíz y las demás usan su id. */
function tabs<Id extends ModuleId>(
  id: Id,
  icons: Record<ModuleTabId<Id>, LucideIcon>,
  central?: ModuleTabId<Id>,
): readonly ModuleTab<ModuleTabId<Id>>[] {
  const ids = MODULE_TABS[id] as readonly ModuleTabId<Id>[];
  return ids.map((tab, index) => ({
    id: tab,
    segment: index === 0 ? '' : tab,
    icon: icons[tab],
    ...(tab === central ? { central: true as const } : {}),
  }));
}

export const MODULES: { readonly [Id in ModuleId]: ModuleDefinition<Id, ModuleTabId<Id>> } = {
  expenses: {
    id: 'expenses',
    route: '/expenses',
    tabs: tabs(
      'expenses',
      {
        overview: LayoutDashboard,
        transactions: List,
        scan: ScanLine,
        budgets: Wallet,
        analytics: ChartPie,
      },
      'scan',
    ),
  },
  stocks: {
    id: 'stocks',
    route: '/stocks',
    tabs: tabs('stocks', {
      portfolio: Briefcase,
      market: Globe,
      watchlist: Star,
      trades: ArrowLeftRight,
      insights: Sparkles,
    }),
  },
  wealth: {
    id: 'wealth',
    route: '/wealth',
    tabs: tabs('wealth', {
      overview: LayoutDashboard,
      assets: House,
      liabilities: Landmark,
      projections: TrendingUp,
    }),
  },
  agenda: {
    id: 'agenda',
    route: '/agenda',
    tabs: tabs('agenda', { calendar: Calendar, upcoming: Clock, categories: Tags }),
  },
  habits: {
    id: 'habits',
    route: '/habits',
    tabs: tabs('habits', { today: Sun, list: Repeat, goals: Target, tasks: ListChecks }),
  },
};

/** Orden por defecto en el conmutador y el Hub; el usuario lo cambia en GLB-09 (F2.7). */
export const DEFAULT_MODULE_ORDER: readonly ModuleId[] = MODULE_IDS;

/**
 * Clave de i18n del nombre de una pestaña (`nav.tabs.<módulo>.<pestaña>`). El cast vive aquí, en un
 * solo lugar: `modules.test.ts` revisa que cada pestaña del registro tenga su texto en es y en.
 */
export function tabLabelKey(module: ModuleId, tab: string): ParseKeys {
  return `nav.tabs.${module}.${tab}` as ParseKeys;
}

/**
 * Ruta completa de una pestaña: `/expenses` o `/expenses/transactions`. El cast a `Href` vive aquí:
 * las rutas salen del registro (no de texto libre) y los tests de rutas comprueban que existan.
 */
export function moduleTabHref(module: ModuleDefinition, tab: ModuleTab): Href {
  return (tab.segment === '' ? module.route : `${module.route}/${tab.segment}`) as Href;
}

export function isModuleId(value: unknown): value is ModuleId {
  return typeof value === 'string' && (MODULE_IDS as readonly string[]).includes(value);
}

/** Módulo al que pertenece una ruta (`/stocks/market` → `stocks`) o `hub` para el inicio y el resto. */
export function moduleFromPathname(pathname: string): ModuleId | 'hub' {
  const first = pathname.split('/').find((segment) => segment !== '');
  return isModuleId(first) ? first : 'hub';
}

/**
 * Deja un orden válido: sin ids desconocidos ni repetidos, y con los módulos que falten al final
 * en su orden por defecto (un módulo nuevo en una versión futura aparece sin romper lo guardado).
 */
export function normalizeModuleOrder(order: readonly unknown[]): ModuleId[] {
  const known = order.filter(isModuleId);
  const unique = [...new Set(known)];
  const missing = DEFAULT_MODULE_ORDER.filter((id) => !unique.includes(id));
  return [...unique, ...missing];
}
