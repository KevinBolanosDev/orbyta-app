import { render, screen } from '@testing-library/react-native';

import { AccessibilityPreferencesProvider } from '@/shared/ui';

import { StartupPage } from './startup-page';

describe('StartupPage', () => {
  it('shows the logo and the restoring text until the session is ready', async () => {
    const onDone = jest.fn();
    const page = (ready: boolean) => (
      <AccessibilityPreferencesProvider reduceMotion>
        <StartupPage ready={ready} onDone={onDone} />
      </AccessibilityPreferencesProvider>
    );
    const { rerender } = await render(page(false));
    expect(screen.getByRole('image', { name: 'Gravyx Ascenda' })).toBeOnTheScreen();
    expect(screen.getByText('Restaurando tu sesión…')).toBeOnTheScreen();
    expect(screen.getByLabelText('Cargando Gravyx')).toBeOnTheScreen();
    expect(onDone).not.toHaveBeenCalled();

    // Con "reducir movimiento" no hay entrada ni salida: se quita en cuanto todo está listo.
    await rerender(page(true));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('waits for the logo entrance before leaving', async () => {
    const onDone = jest.fn();
    await render(<StartupPage ready onDone={onDone} />);
    expect(onDone).not.toHaveBeenCalled();
  });
});
