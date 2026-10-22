import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import { AccessibilityPreferencesProvider } from '@repo/ui';

import { ThemeFadeProvider, useThemeFade } from './theme-fade';

function Switcher({ apply }: { apply: () => void }) {
  const fade = useThemeFade();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        fade(apply);
      }}
    >
      <Text>Cambiar</Text>
    </Pressable>
  );
}

async function renderSwitcher(reduceMotion: boolean, apply: () => void) {
  await render(
    <AccessibilityPreferencesProvider reduceMotion={reduceMotion}>
      <ThemeFadeProvider>
        <Switcher apply={apply} />
      </ThemeFadeProvider>
    </AccessibilityPreferencesProvider>,
  );
}

describe('theme fade', () => {
  it('changes the theme at once with reduce motion', async () => {
    const apply = jest.fn();
    await renderSwitcher(true, apply);
    await fireEvent.press(screen.getByRole('button', { name: 'Cambiar' }));
    expect(apply).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('theme-fade')).not.toBeOnTheScreen();
  });

  it('covers the screen first and changes the theme on the next frame', async () => {
    const apply = jest.fn();
    await renderSwitcher(false, apply);
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Cambiar' }));
    });
    expect(screen.getByTestId('theme-fade')).toBeOnTheScreen();
    await waitFor(() => {
      expect(apply).toHaveBeenCalledTimes(1);
    });
  });

  it('applies right away without the provider', async () => {
    const apply = jest.fn();
    await render(<Switcher apply={apply} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Cambiar' }));
    expect(apply).toHaveBeenCalledTimes(1);
  });
});
