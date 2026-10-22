import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { setPreference } from '@/entities/preference';
import { useCurrentUser } from '@/entities/session';
import { useSwitchModule } from '@/shared/lib';

import { HubPage } from './hub-page';

// La página se prueba sola: el cambio de módulo (que necesita el navegador) se reemplaza por un mock
// y la sesión provisional se puede cambiar por prueba.
const mockSwitchModule = jest.fn();
jest.mock('@/shared/lib', () => ({
  ...jest.requireActual<Record<string, unknown>>('@/shared/lib'),
  useSwitchModule: jest.fn(() => mockSwitchModule),
}));
jest.mock('@/entities/session', () => ({
  ...jest.requireActual<Record<string, unknown>>('@/entities/session'),
  useCurrentUser: jest.fn(() => null),
}));

describe('HubPage', () => {
  afterEach(async () => {
    mockSwitchModule.mockClear();
    await act(() => {
      setPreference('showGamification', true);
      setPreference('hiddenModules', []);
    });
  });

  it('greets without a name, shows level and streak and the empty net worth', async () => {
    await render(<HubPage />);
    expect(screen.getByRole('header', { name: 'Hola' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Nivel 1')).toBeOnTheScreen();
    expect(screen.getByLabelText('Racha de 0 días')).toBeOnTheScreen();
    expect(screen.getByText('Patrimonio neto')).toBeOnTheScreen();
    expect(screen.getByText('Tus eventos y hábitos de hoy aparecen aquí.')).toBeOnTheScreen();
    expect(jest.mocked(useSwitchModule)).toHaveBeenCalled();
  });

  it('greets the user by name', async () => {
    jest.mocked(useCurrentUser).mockReturnValueOnce({
      id: 'user-1',
      name: 'Valentina Ríos',
      email: 'valentina@correo.co',
      providers: ['password'],
    });
    await render(<HubPage />);
    expect(screen.getByRole('header', { name: 'Hola, Valentina' })).toBeOnTheScreen();
  });

  it('hides level and streak when gamification is off', async () => {
    await act(() => {
      setPreference('showGamification', false);
    });
    await render(<HubPage />);
    expect(screen.queryByLabelText('Nivel 1')).not.toBeOnTheScreen();
    expect(screen.queryByLabelText('Racha de 0 días')).not.toBeOnTheScreen();
  });

  it('shows a card per visible module and opens it', async () => {
    await act(() => {
      setPreference('hiddenModules', ['agenda']);
    });
    await render(<HubPage />);
    expect(screen.queryByRole('button', { name: 'Abrir Agenda' })).not.toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir Bolsa' }));
    expect(mockSwitchModule).toHaveBeenCalledWith('stocks');
    await fireEvent.press(screen.getByRole('button', { name: 'Ir a Patrimonio' }));
    expect(mockSwitchModule).toHaveBeenCalledWith('wealth');
  });
});
