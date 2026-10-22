import { fireEvent, render, screen } from '@testing-library/react-native';
import Fingerprint from 'lucide-react-native/icons/fingerprint-pattern';
import { Platform } from 'react-native';

import { PinDots } from './pin-dots';
import { PinPad } from './pin-pad';

type KeyListener = (event: { key: string; ctrlKey?: boolean }) => void;

describe('PinPad', () => {
  const onDigit = jest.fn();
  const onBackspace = jest.fn();
  const pad = (props: Partial<Parameters<typeof PinPad>[0]> = {}) => (
    <PinPad
      onDigit={onDigit}
      onBackspace={onBackspace}
      accessibilityLabel="Teclado del PIN"
      backspaceLabel="Borrar"
      {...props}
    />
  );

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('types digits and deletes, with an empty slot when there is no biometrics', async () => {
    await render(pad());
    await fireEvent.press(screen.getByRole('button', { name: '7' }));
    await fireEvent.press(screen.getByRole('button', { name: '0' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar' }));
    expect(onDigit.mock.calls).toEqual([['7'], ['0']]);
    expect(onBackspace).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole('button')).toHaveLength(11);
  });

  it('shows the biometric key and blocks the digits while disabled', async () => {
    const onBiometric = jest.fn();
    await render(
      pad({
        disabled: true,
        biometric: { icon: Fingerprint, label: 'Desbloquear con tu huella', onPress: onBiometric },
      }),
    );
    await fireEvent.press(screen.getByRole('button', { name: '5' }));
    expect(onDigit).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: '5' })).toBeDisabled();
    // La biometría sigue disponible durante la espera del PIN.
    await fireEvent.press(screen.getByRole('button', { name: 'Desbloquear con tu huella' }));
    expect(onBiometric).toHaveBeenCalled();
  });

  it('takes the physical keyboard on web', async () => {
    const listeners = new Set<KeyListener>();
    const scope = globalThis as unknown as {
      addEventListener?: (type: string, listener: KeyListener) => void;
      removeEventListener?: (type: string, listener: KeyListener) => void;
    };
    const saved = { add: scope.addEventListener, remove: scope.removeEventListener };
    scope.addEventListener = (_type, listener) => listeners.add(listener);
    scope.removeEventListener = (_type, listener) => listeners.delete(listener);
    const os = jest.replaceProperty(Platform, 'OS', 'web');

    const { unmount } = await render(pad());
    for (const listener of listeners) {
      listener({ key: '4' });
      listener({ key: 'x' });
      listener({ key: '1', ctrlKey: true });
      listener({ key: 'Backspace' });
    }
    expect(onDigit.mock.calls).toEqual([['4']]);
    expect(onBackspace).toHaveBeenCalledTimes(1);
    await unmount();
    expect(listeners.size).toBe(0);

    os.restore();
    scope.addEventListener = saved.add;
    scope.removeEventListener = saved.remove;
  });
});

describe('PinDots', () => {
  it('reads how many digits are typed and shakes on each failure', async () => {
    const { rerender } = await render(
      <PinDots filled={2} shakeKey={0} accessibilityLabel="2 de 4 dígitos" />,
    );
    expect(screen.getByLabelText('2 de 4 dígitos')).toBeOnTheScreen();
    await rerender(<PinDots filled={0} shakeKey={1} error accessibilityLabel="0 de 4 dígitos" />);
    expect(screen.getByLabelText('0 de 4 dígitos')).toBeOnTheScreen();
  });
});
