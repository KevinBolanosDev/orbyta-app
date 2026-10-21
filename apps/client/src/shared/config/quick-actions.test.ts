import { es } from '@repo/i18n';

import { MODULE_IDS } from './modules';
import { QUICK_ACTIONS, quickActionsFor } from './quick-actions';

const ids = (actions: { id: string }[]) => actions.map((action) => action.id);

describe('quick actions', () => {
  it('gives every module at least one action with a label', () => {
    for (const id of MODULE_IDS) {
      expect(QUICK_ACTIONS[id].length).toBeGreaterThan(0);
      for (const action of QUICK_ACTIONS[id]) {
        expect(action.moduleId).toBe(id);
        expect(es.nav.quickActions.actions[action.id]).toBeTruthy();
      }
    }
  });

  it('offers the main action of every visible module on the hub, plus scan', () => {
    expect(ids(quickActionsFor('hub', MODULE_IDS))).toEqual([
      'expense',
      'scan',
      'trade',
      'valuation',
      'event',
      'habit',
    ]);
  });

  it('puts the current module first and skips hidden modules', () => {
    expect(ids(quickActionsFor('habits', ['stocks', 'habits', 'expenses']))).toEqual([
      'habit',
      'trade',
      'expense',
    ]);
    expect(ids(quickActionsFor('hub', ['agenda']))).toEqual(['event']);
  });
});
