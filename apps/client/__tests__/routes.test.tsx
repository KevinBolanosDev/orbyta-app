import { act, fireEvent } from '@testing-library/react-native';
import { useNetworkState } from 'expo-network';
import { renderRouter, screen } from 'expo-router/testing-library';

import { useIsSignedIn } from '../src/application/session/use-session';
import { setAmountsHidden } from '../src/entities/preference';
import { MODULE_IDS, MODULE_TABS } from '../src/shared/config';
import { useBreakpoint } from '../src/shared/ui/use-breakpoint';

// La sesión provisional (F2.2) siempre está iniciada; las pruebas del guard la cambian. El
// breakpoint de Jest es `compact`; las pruebas de tablet y escritorio lo cambian.
jest.mock('../src/application/session/use-session', () => ({
  ...jest.requireActual<Record<string, unknown>>('../src/application/session/use-session'),
  useIsSignedIn: jest.fn(() => true),
}));
jest.mock('../src/shared/ui/use-breakpoint', () => ({ useBreakpoint: jest.fn(() => 'compact') }));

// Las pruebas de rutas viven fuera de src/app: todo archivo ahí debe ser una ruta (doc de Expo Router).
// Recorren el árbol real de rutas (src/app), no un mapa a mano, así prueban también el guard, los
// layouts de módulo y los grupos.
const render = (initialUrl = '/') => renderRouter('./src/app', { initialUrl });

const MODULE_NAMES = {
  expenses: 'Gastos',
  stocks: 'Bolsa',
  wealth: 'Patrimonio',
  agenda: 'Agenda',
  habits: 'Hábitos y Metas',
} as const;

const TAB_NAMES: Record<string, Record<string, string>> = {
  expenses: {
    overview: 'Resumen',
    transactions: 'Movimientos',
    scan: 'Escanear',
    budgets: 'Presupuestos',
    analytics: 'Análisis',
  },
  stocks: {
    portfolio: 'Portafolio',
    market: 'Mercado',
    watchlist: 'Watchlist',
    trades: 'Operaciones',
    insights: 'Análisis IA',
  },
  wealth: {
    overview: 'Resumen',
    assets: 'Activos',
    liabilities: 'Pasivos',
    projections: 'Proyecciones',
  },
  agenda: { calendar: 'Calendario', upcoming: 'Próximos', categories: 'Categorías' },
  habits: { today: 'Hoy', list: 'Hábitos', goals: 'Metas', tasks: 'Tareas' },
};

const hubTitle = () =>
  screen.findByText('Tu resumen general se construye en la siguiente sub-fase.');

describe('routes', () => {
  afterEach(async () => {
    await act(() => {
      setAmountsHidden(false);
    });
  });

  it('opens the hub at /', async () => {
    await render();
    expect(await hubTitle()).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: /Cambiar de módulo\. Ahora: Inicio/ }),
    ).toBeOnTheScreen();
  });

  it('renders the UI catalog at /dev/ui in development', async () => {
    await render('/dev/ui');
    expect(await screen.findByRole('header', { name: 'Catálogo de UI' })).toBeOnTheScreen();
  });

  it('renders the not-found page for unknown paths', async () => {
    await render('/does-not-exist');
    expect(await screen.findByText('No encontramos esta página')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Ir al inicio' }));
    expect(await hubTitle()).toBeOnTheScreen();
  });

  describe.each(MODULE_IDS)('module %s', (moduleId) => {
    const tabs = MODULE_TABS[moduleId];

    it('opens its first tab at the module route', async () => {
      await render(`/${moduleId}`);
      const first = tabs[0];
      expect(
        await screen.findByText(`${MODULE_NAMES[moduleId]} · ${TAB_NAMES[moduleId]?.[first]}`),
      ).toBeOnTheScreen();
    });

    it.each(tabs.slice(1))('deep-links to the %s tab', async (tab) => {
      await render(`/${moduleId}/${tab}`);
      expect(
        await screen.findByText(`${MODULE_NAMES[moduleId]} · ${TAB_NAMES[moduleId]?.[tab]}`),
      ).toBeOnTheScreen();
    });
  });

  it('lists every tab of a module in its tab bar and switches tabs', async () => {
    await render('/expenses');
    // La lista de pestañas es un contenedor (no accesible por sí mismo): se busca por su etiqueta.
    expect(await screen.findByLabelText('Pestañas de Gastos')).toBeOnTheScreen();
    for (const name of Object.values(TAB_NAMES['expenses'] ?? {})) {
      expect(screen.getByRole('tab', { name })).toBeOnTheScreen();
    }
    expect(screen.getByRole('tab', { name: 'Resumen' })).toBeSelected();

    await fireEvent.press(screen.getByRole('tab', { name: 'Presupuestos' }));
    expect(await screen.findByText('Gastos · Presupuestos')).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Presupuestos' })).toBeSelected();
  });

  describe('module switcher', () => {
    const openSheet = async () => {
      await fireEvent.press(await screen.findByRole('button', { name: /Cambiar de módulo/ }));
    };

    it('lists the hub and the five modules, marking the current one', async () => {
      await render();
      await openSheet();
      expect(await screen.findByRole('header', { name: 'Módulos' })).toBeOnTheScreen();
      for (const name of ['Inicio', ...Object.values(MODULE_NAMES)]) {
        expect(screen.getByRole('button', { name: new RegExp(`^${name}\\.`) })).toBeOnTheScreen();
      }
      expect(screen.getByRole('button', { name: /^Inicio\./ })).toBeSelected();
    });

    it('navigates to the chosen module and back to the hub', async () => {
      await render();
      await openSheet();
      await fireEvent.press(screen.getByRole('button', { name: /^Bolsa\./ }));
      expect(await screen.findByText('Bolsa · Portafolio')).toBeOnTheScreen();

      await openSheet();
      await fireEvent.press(screen.getByRole('button', { name: /^Inicio\./ }));
      expect(await hubTitle()).toBeOnTheScreen();
    });

    it('keeps the tab of a module when switching away and back', async () => {
      await render('/expenses/budgets');
      expect(await screen.findByText('Gastos · Presupuestos')).toBeOnTheScreen();

      await openSheet();
      await fireEvent.press(screen.getByRole('button', { name: /^Bolsa\./ }));
      expect(await screen.findByText('Bolsa · Portafolio')).toBeOnTheScreen();

      await openSheet();
      await fireEvent.press(screen.getByRole('button', { name: /^Gastos\./ }));
      expect(await screen.findByText('Gastos · Presupuestos')).toBeOnTheScreen();
    });

    it('opens the settings from "Ordenar y ocultar módulos"', async () => {
      await render();
      await openSheet();
      await fireEvent.press(screen.getByRole('button', { name: 'Ordenar y ocultar módulos' }));
      expect(await screen.findByText('La configuración llegará en F2.6.')).toBeOnTheScreen();
    });
  });

  describe('header', () => {
    it('opens the profile from the avatar and goes back', async () => {
      await render();
      await fireEvent.press(await screen.findByRole('button', { name: /Abrir el perfil de/ }));
      expect(await screen.findByText('El perfil llegará en F2.6.')).toBeOnTheScreen();
      await fireEvent.press(screen.getAllByRole('button', { name: 'Volver' })[0] as never);
      expect(await hubTitle()).toBeOnTheScreen();
    });

    it('opens the global search placeholder', async () => {
      await render('/stocks');
      await fireEvent.press(await screen.findByRole('button', { name: 'Buscar en la app' }));
      expect(await screen.findByText('La búsqueda global llegará en F9.')).toBeOnTheScreen();
    });

    it('toggles the private mode from the eye button', async () => {
      await render();
      await fireEvent.press(await screen.findByRole('button', { name: 'Ocultar montos' }));
      const show = await screen.findByRole('button', { name: 'Mostrar montos' });
      expect(show).toBeSelected();
      await fireEvent.press(show);
      expect(await screen.findByRole('button', { name: 'Ocultar montos' })).toBeOnTheScreen();
    });

    it('shows the current module in the header', async () => {
      await render('/wealth/assets');
      expect(
        await screen.findByRole('button', { name: /Cambiar de módulo\. Ahora: Patrimonio/ }),
      ).toBeOnTheScreen();
    });
  });

  describe('offline banner', () => {
    afterEach(() => {
      jest.mocked(useNetworkState).mockReturnValue({
        isConnected: true,
        isInternetReachable: true,
      });
    });

    it('is hidden with a connection', async () => {
      await render();
      await hubTitle();
      expect(screen.queryByText(/Sin conexión/)).not.toBeOnTheScreen();
    });

    it('shows when the device has no connection', async () => {
      jest.mocked(useNetworkState).mockReturnValue({
        isConnected: false,
        isInternetReachable: false,
      });
      await render();
      expect(await screen.findByText(/Sin conexión/)).toBeOnTheScreen();
    });
  });

  describe('placeholders for later phases', () => {
    it.each([
      ['/profile', 'El perfil llegará en F2.6.'],
      ['/settings', 'La configuración llegará en F2.6.'],
      ['/search', 'La búsqueda global llegará en F9.'],
    ])('%s shows "Disponible pronto"', async (url, message) => {
      await render(url);
      expect(await screen.findByText(message)).toBeOnTheScreen();
    });
  });

  describe('session guard', () => {
    afterEach(() => {
      jest.mocked(useIsSignedIn).mockReturnValue(true);
    });

    it('shows the sign-in screen without a session', async () => {
      jest.mocked(useIsSignedIn).mockReturnValue(false);
      await render('/sign-in');
      expect(await screen.findByText('Iniciar sesión llegará en F2.4.')).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: /Cambiar de módulo/ })).not.toBeOnTheScreen();
    });

    it('does not show the modules without a session', async () => {
      jest.mocked(useIsSignedIn).mockReturnValue(false);
      await render('/stocks');
      expect(screen.queryByText('Bolsa · Portafolio')).not.toBeOnTheScreen();
    });

    it('keeps the sign-in screens out of reach with a session', async () => {
      await render('/sign-in');
      expect(screen.queryByText('Iniciar sesión llegará en F2.4.')).not.toBeOnTheScreen();
    });
  });

  describe('larger screens', () => {
    afterEach(() => {
      jest.mocked(useBreakpoint).mockReturnValue('compact');
    });

    it('swaps the switcher sheet for a rail in medium screens', async () => {
      jest.mocked(useBreakpoint).mockReturnValue('medium');
      await render('/stocks');
      expect(await screen.findByLabelText('Módulos')).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: /Cambiar de módulo/ })).not.toBeOnTheScreen();
      await fireEvent.press(screen.getByRole('menuitem', { name: 'Patrimonio' }));
      expect(await screen.findByText('Patrimonio · Resumen')).toBeOnTheScreen();
      expect(screen.getByRole('menuitem', { name: 'Patrimonio' })).toBeSelected();
    });

    it('puts the module tabs in a sidebar with every label in expanded screens', async () => {
      jest.mocked(useBreakpoint).mockReturnValue('expanded');
      await render('/agenda');
      expect(await screen.findByLabelText('Pestañas de Agenda')).toBeOnTheScreen();
      for (const name of ['Calendario', 'Próximos', 'Categorías']) {
        expect(screen.getByText(name)).toBeOnTheScreen();
      }
      await fireEvent.press(screen.getByRole('tab', { name: 'Próximos' }));
      expect(await screen.findByText('Agenda · Próximos')).toBeOnTheScreen();
    });
  });
});
