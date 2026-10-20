import { es } from '@repo/i18n';

import {
  DEFAULT_MODULE_ORDER,
  isModuleId,
  MODULE_IDS,
  MODULE_PHASE,
  MODULE_TABS,
  MODULES,
  moduleFromPathname,
  moduleTabHref,
  normalizeModuleOrder,
  tabLabelKey,
} from './modules';

describe('module registry', () => {
  it('defines every module with its root route and tabs', () => {
    for (const id of MODULE_IDS) {
      const module = MODULES[id];
      expect(module.id).toBe(id);
      expect(module.route).toBe(`/${id}`);
      expect(module.tabs.map((tab) => tab.id)).toEqual(MODULE_TABS[id]);
    }
  });

  it('maps the first tab to the module root and the rest to their segment', () => {
    const [overview, transactions] = MODULES.expenses.tabs;
    expect(overview && moduleTabHref(MODULES.expenses, overview)).toBe('/expenses');
    expect(transactions && moduleTabHref(MODULES.expenses, transactions)).toBe(
      '/expenses/transactions',
    );
  });

  it('marks only the scan tab of expenses as the central action', () => {
    const central = MODULE_IDS.flatMap((id) =>
      MODULES[id].tabs.filter((tab) => tab.central).map((tab) => `${id}.${tab.id}`),
    );
    expect(central).toEqual(['expenses.scan']);
  });

  it('has a translated label for every module and tab', () => {
    for (const id of MODULE_IDS) {
      expect(es.modules[id]).toBeTruthy();
      const labels: Record<string, string> = es.nav.tabs[id];
      for (const tab of MODULE_TABS[id]) {
        expect(labels[tab]).toBeTruthy();
        expect(tabLabelKey(id, tab)).toBe(`nav.tabs.${id}.${tab}`);
      }
    }
  });

  it('recognizes module ids', () => {
    expect(isModuleId('stocks')).toBe(true);
    expect(isModuleId('hub')).toBe(false);
    expect(isModuleId(3)).toBe(false);
  });

  it('normalizes a stored order', () => {
    expect(normalizeModuleOrder(['habits', 'stocks', 'habits', 'crypto', 7])).toEqual([
      'habits',
      'stocks',
      'expenses',
      'wealth',
      'agenda',
    ]);
    expect(normalizeModuleOrder([])).toEqual([...DEFAULT_MODULE_ORDER]);
  });

  it('derives the module from a pathname and falls back to the hub', () => {
    expect(moduleFromPathname('/')).toBe('hub');
    expect(moduleFromPathname('/stocks')).toBe('stocks');
    expect(moduleFromPathname('/expenses/transactions/12')).toBe('expenses');
    expect(moduleFromPathname('/settings')).toBe('hub');
    expect(moduleFromPathname('')).toBe('hub');
  });

  it('says in which phase each module is built', () => {
    expect(MODULE_PHASE).toEqual({
      expenses: 'F4',
      stocks: 'F5',
      wealth: 'F6',
      agenda: 'F7',
      habits: 'F8',
    });
  });
});
