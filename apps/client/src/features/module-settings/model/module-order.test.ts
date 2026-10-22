import { act } from '@testing-library/react-native';

import { getPreferences, setPreference } from '@/entities/preference';
import { DEFAULT_MODULE_ORDER, type ModuleId } from '@/shared/config';

import { moveModule, movePosition, orderFromPositions, positionsFromOrder } from './module-order';
import { moveModuleTo, setModuleOrder, setModuleVisible } from './module-settings';

const ORDER: ModuleId[] = ['expenses', 'stocks', 'wealth', 'agenda', 'habits'];

describe('module order', () => {
  it('moves a module and shifts the others', () => {
    expect(moveModule(ORDER, 'agenda', 0)).toEqual([
      'agenda',
      'expenses',
      'stocks',
      'wealth',
      'habits',
    ]);
    expect(moveModule(ORDER, 'expenses', 2)).toEqual([
      'stocks',
      'wealth',
      'expenses',
      'agenda',
      'habits',
    ]);
    // Fuera de rango queda en el borde; un módulo desconocido no cambia nada.
    expect(moveModule(ORDER, 'stocks', 99).at(-1)).toBe('stocks');
    expect(moveModule(ORDER, 'stocks', -3)[0]).toBe('stocks');
    expect(moveModule(['expenses'], 'habits', 0)).toEqual(['expenses']);
  });

  it('does the same on positions while dragging', () => {
    const positions = positionsFromOrder(ORDER);
    expect(orderFromPositions(movePosition(positions, 'agenda', 0))).toEqual(
      moveModule(ORDER, 'agenda', 0),
    );
    expect(orderFromPositions(movePosition(positions, 'stocks', 3))).toEqual(
      moveModule(ORDER, 'stocks', 3),
    );
    expect(movePosition(positions, 'wealth', 2)).toBe(positions);
    expect(movePosition(positions, 'missing', 1)).toBe(positions);
  });
});

describe('module settings', () => {
  afterEach(async () => {
    await act(() => {
      setPreference('moduleOrder', [...DEFAULT_MODULE_ORDER]);
      setPreference('hiddenModules', []);
    });
  });

  it('hides and shows a module once', async () => {
    await act(() => {
      setModuleVisible('agenda', false);
      setModuleVisible('agenda', false);
    });
    expect(getPreferences().hiddenModules).toEqual(['agenda']);
    await act(() => {
      setModuleVisible('agenda', true);
    });
    expect(getPreferences().hiddenModules).toEqual([]);
  });

  it('saves a new position or a whole order', async () => {
    await act(() => {
      moveModuleTo('habits', 0);
    });
    expect(getPreferences().moduleOrder[0]).toBe('habits');
    await act(() => {
      setModuleOrder(ORDER);
    });
    expect(getPreferences().moduleOrder).toEqual(ORDER);
  });
});
