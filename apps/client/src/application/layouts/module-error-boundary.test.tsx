import { fireEvent, render, screen } from '@testing-library/react-native';
import { usePathname } from 'expo-router';

import { ModuleErrorBoundary } from './module-error-boundary';

jest.mock('expo-router', () => ({
  ...jest.requireActual<Record<string, unknown>>('expo-router'),
  usePathname: jest.fn(() => '/stocks/market'),
}));

describe('ModuleErrorBoundary', () => {
  it('names the module that failed and offers a retry', async () => {
    const retry = jest.fn(() => Promise.resolve());
    await render(<ModuleErrorBoundary error={new Error('boom')} retry={retry} />);

    expect(screen.getByText('Algo salió mal en Bolsa')).toBeOnTheScreen();
    expect(
      screen.getByText('Puedes reintentar; el resto de la app sigue funcionando.'),
    ).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('falls back to the hub name outside a module', async () => {
    jest.mocked(usePathname).mockReturnValueOnce('/profile');
    await render(<ModuleErrorBoundary error={new Error('boom')} retry={jest.fn()} />);
    expect(screen.getByText('Algo salió mal en Inicio')).toBeOnTheScreen();
  });
});
