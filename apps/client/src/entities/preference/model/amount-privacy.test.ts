import { act, renderHook } from '@testing-library/react-native';

import { setAmountsHidden, toggleAmountsHidden, useAmountsHidden } from './amount-privacy';

describe('amount privacy (session)', () => {
  afterEach(async () => {
    // El hook de la prueba sigue montado: el cambio va dentro de act.
    await act(() => {
      setAmountsHidden(false);
    });
  });

  it('starts visible and toggles', async () => {
    const { result } = await renderHook(() => useAmountsHidden());
    expect(result.current).toBe(false);

    await act(() => {
      toggleAmountsHidden();
    });
    expect(result.current).toBe(true);

    await act(() => {
      toggleAmountsHidden();
    });
    expect(result.current).toBe(false);
  });

  it('can be set directly', async () => {
    const { result } = await renderHook(() => useAmountsHidden());
    await act(() => {
      setAmountsHidden(true);
    });
    expect(result.current).toBe(true);
  });
});
