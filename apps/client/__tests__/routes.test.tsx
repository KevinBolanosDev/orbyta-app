import { act, fireEvent, waitFor, within } from '@testing-library/react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { useNetworkState } from 'expo-network';
import { renderRouter, screen } from 'expo-router/testing-library';
import * as SecureStore from 'expo-secure-store';
import { AppState, type AppStateStatus } from 'react-native';

import { getPreferences, setAmountsHidden, setPreference } from '../src/entities/preference';
import {
  createLocalAuthRepository,
  setAuthRepository,
  signOut,
  signUp,
  useSessionStore,
} from '../src/entities/session';
import { createPinRepository } from '../src/features/lock';
import { MODULE_IDS, MODULE_TABS } from '../src/shared/config';
import { secureStorage } from '../src/shared/lib';
import { useBreakpoint } from '../src/shared/ui/use-breakpoint';

// El breakpoint de Jest es `compact`; las pruebas de tablet y escritorio lo cambian.
jest.mock('../src/shared/ui/use-breakpoint', () => ({ useBreakpoint: jest.fn(() => 'compact') }));

// Sesión real con el adaptador local sobre el secure-store en memoria (jest.setup.ts). Cada prueba
// arranca con una cuenta, su PIN y la sesión iniciada; las del acceso la cierran antes de pintar. La
// app la restaura al arrancar (useAppReady) y, como hay PIN, abre bloqueada: `render` la desbloquea.
setAuthRepository(createLocalAuthRepository({ storage: secureStorage }));

const ACCOUNT = { name: 'Valentina Ríos', email: 'valentina@correo.co', password: 'Cafe2026!' };
const PIN = '2580';

const resetSecureStore = (SecureStore as unknown as { __resetSecureStore: () => void })
  .__resetSecureStore;

beforeAll(() => {
  // Sin la entrada del logo (2,4 s): el arranque se quita en cuanto la sesión está restaurada.
  setPreference('reduceMotion', true);
});

beforeEach(async () => {
  resetSecureStore();
  const user = await signUp(ACCOUNT);
  await createPinRepository(secureStorage).savePin(user.id, PIN);
});

/** Cierra la sesión antes de pintar (la cuenta y su PIN siguen guardados). */
async function signedOut() {
  await signOut();
  useSessionStore.setState({ status: 'restoring', user: null });
}

const LOCK_SUBTITLE = 'Ingresa tu PIN para continuar';

/** El pad del PIN (GL02). El catálogo /dev/ui tiene otro teclado numérico debajo. */
const pinPad = () => screen.getByLabelText('Teclado del PIN');

/** Escribe un PIN en el pad. */
async function typePin(pin: string) {
  await screen.findByLabelText('Teclado del PIN');
  for (const digit of pin) {
    await fireEvent.press(within(pinPad()).getByRole('button', { name: digit }));
  }
}

/** Desbloquea con el PIN de la cuenta y espera a que la capa de bloqueo se quite. */
async function unlock() {
  expect(await screen.findByText(LOCK_SUBTITLE)).toBeOnTheScreen();
  await typePin(PIN);
  await waitFor(() => {
    expect(screen.queryByText(LOCK_SUBTITLE)).not.toBeOnTheScreen();
  });
}

// Las pruebas de rutas viven fuera de src/app: todo archivo ahí debe ser una ruta (doc de Expo Router).
// Recorren el árbol real de rutas (src/app), no un mapa a mano, así prueban también el guard, los
// layouts de módulo y los grupos.
async function render(initialUrl = '/', { keepLocked = false } = {}) {
  const signedIn = useSessionStore.getState().user !== null;
  const result = await renderRouter('./src/app', { initialUrl });
  if (signedIn && !keepLocked) await unlock();
  return result;
}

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

const hubTitle = () => screen.findByText('Patrimonio neto');

/** Atrás de la pantalla de arriba (las de abajo de la pila siguen montadas con el suyo). */
const goBack = () =>
  fireEvent.press(screen.getAllByRole('button', { name: 'Volver' }).at(-1) as never);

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
      expect(await screen.findByRole('header', { name: 'Configuración' })).toBeOnTheScreen();
    });
  });

  describe('header', () => {
    it('opens the profile from the avatar and goes back', async () => {
      await render();
      await fireEvent.press(await screen.findByRole('button', { name: /Abrir el perfil de/ }));
      expect(await screen.findByText('valentina@correo.co')).toBeOnTheScreen();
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
      ['/settings/notifications', 'La configuración de notificaciones llegará en F7.'],
      ['/settings/data', 'La gestión de tus datos llegará en F3.'],
      ['/search', 'La búsqueda global llegará en F9.'],
    ])('%s shows "Disponible pronto"', async (url, message) => {
      await render(url);
      expect(await screen.findByText(message)).toBeOnTheScreen();
    });
  });

  describe('session guard', () => {
    it('shows the sign-in screen without a session and keeps the modules out of reach', async () => {
      await signedOut();
      await render('/stocks');
      expect(await screen.findByRole('header', { name: 'Inicia sesión' })).toBeOnTheScreen();
      expect(screen.queryByText('Bolsa · Portafolio')).not.toBeOnTheScreen();
    });

    it('keeps the sign-in screens out of reach with a session', async () => {
      await render('/sign-in');
      expect(await hubTitle()).toBeOnTheScreen();
      expect(screen.queryByRole('header', { name: 'Inicia sesión' })).not.toBeOnTheScreen();
    });

    it('greets the signed-in user by first name', async () => {
      await render();
      expect(await screen.findByRole('header', { name: 'Hola, Valentina' })).toBeOnTheScreen();
    });
  });

  describe('auth flows', () => {
    it('signs in with the saved account and lands on the hub', async () => {
      await signedOut();
      await render('/sign-in');
      await fireEvent.changeText(await screen.findByLabelText('Correo'), 'Valentina@correo.co');
      await fireEvent.changeText(screen.getByLabelText('Contraseña'), 'Otra2026!');
      await fireEvent.press(screen.getByRole('button', { name: 'Iniciar sesión' }));
      expect(await screen.findByText('El correo o la contraseña no coinciden.')).toBeOnTheScreen();

      await fireEvent.changeText(screen.getByLabelText('Contraseña'), 'Cafe2026!');
      await fireEvent.press(screen.getByRole('button', { name: 'Iniciar sesión' }));
      expect(await hubTitle()).toBeOnTheScreen();
    });

    it('creates an account from the sign-up screen', async () => {
      await signedOut();
      await render('/sign-in');
      await fireEvent.press(await screen.findByRole('button', { name: 'Crear cuenta' }));
      expect(await screen.findByRole('header', { name: 'Crea tu cuenta' })).toBeOnTheScreen();

      await fireEvent.changeText(screen.getByLabelText('Nombre'), 'Ana Gómez');
      await fireEvent.changeText(screen.getByLabelText('Correo'), 'ana@correo.co');
      await fireEvent.changeText(screen.getByLabelText('Contraseña'), 'Ana2026!');
      await fireEvent.press(screen.getByRole('button', { name: 'Crear cuenta' }));
      expect(await screen.findByText('Acepta los términos para continuar.')).toBeOnTheScreen();

      await fireEvent.press(
        screen.getByRole('checkbox', { name: 'Acepto los términos y la política de privacidad.' }),
      );
      await fireEvent.press(screen.getByRole('button', { name: 'Crear cuenta' }));
      // La cuenta nueva crea su PIN antes de seguir.
      expect(await screen.findByRole('header', { name: 'Crea tu PIN' })).toBeOnTheScreen();
      await typePin('1357');
      expect(await screen.findByRole('header', { name: 'Confirma tu PIN' })).toBeOnTheScreen();
      await typePin('1357');
      expect(await screen.findByRole('header', { name: 'Hola, Ana' })).toBeOnTheScreen();
      expect(screen.queryByRole('header', { name: 'Confirma tu PIN' })).not.toBeOnTheScreen();
    });

    it('continues with the simulated Google account', async () => {
      await signedOut();
      await render('/sign-in');
      await fireEvent.press(await screen.findByRole('button', { name: 'Continuar con Google' }));
      expect(await screen.findByRole('header', { name: 'Crea tu PIN' })).toBeOnTheScreen();
      await typePin('1357');
      await typePin('1357');
      expect(await screen.findByRole('header', { name: 'Hola' })).toBeOnTheScreen();
    });

    it('recovers the password through the simulated link', async () => {
      await signedOut();
      await render('/sign-in');
      await fireEvent.press(
        await screen.findByRole('button', { name: '¿Olvidaste tu contraseña?' }),
      );
      await fireEvent.changeText(
        await screen.findByLabelText('Correo de tu cuenta'),
        'valentina@correo.co',
      );
      await fireEvent.press(screen.getByRole('button', { name: 'Enviar enlace' }));
      expect(await screen.findByRole('header', { name: 'Revisa tu correo' })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Reenviar en 1:00' })).toBeDisabled();

      await fireEvent.press(
        screen.getByRole('button', { name: 'Abrir el enlace (solo en desarrollo)' }),
      );
      await fireEvent.changeText(await screen.findByLabelText('Contraseña nueva'), 'Nueva2026!');
      await fireEvent.press(screen.getByRole('button', { name: 'Guardar contraseña' }));
      expect(
        await screen.findByText('Contraseña actualizada. Ya puedes iniciar sesión.'),
      ).toBeOnTheScreen();
    });

    it('signs out from the profile and goes back to sign in', async () => {
      await render('/profile');
      expect(await screen.findByText('valentina@correo.co')).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole('button', { name: 'Cerrar sesión' }));
      // Pide confirmar antes de cerrar la sesión.
      expect(await screen.findByText('¿Cerrar sesión?')).toBeOnTheScreen();
      const [, confirm] = screen.getAllByRole('button', { name: 'Cerrar sesión' });
      await fireEvent.press(confirm as never);
      expect(await screen.findByRole('header', { name: 'Inicia sesión' })).toBeOnTheScreen();
    });

    it('opens the legal pages without a session', async () => {
      await signedOut();
      await render('/legal/terms');
      expect(await screen.findByText('Términos y condiciones')).toBeOnTheScreen();
    });
  });

  describe('lock', () => {
    const auth = jest.mocked(LocalAuthentication);

    /**
     * El equipo tiene huella registrada; `success` es lo que responde al pedirla. Jest corre como
     * iOS, así que la huella se llama Touch ID.
     */
    function withFingerprint(success: boolean) {
      auth.hasHardwareAsync.mockResolvedValue(true);
      auth.isEnrolledAsync.mockResolvedValue(true);
      auth.supportedAuthenticationTypesAsync.mockResolvedValue([
        LocalAuthentication.AuthenticationType.FINGERPRINT,
      ]);
      auth.authenticateAsync.mockResolvedValue(
        success ? { success: true } : { success: false, error: 'user_cancel' },
      );
    }

    afterEach(async () => {
      auth.hasHardwareAsync.mockResolvedValue(false);
      auth.isEnrolledAsync.mockResolvedValue(false);
      auth.supportedAuthenticationTypesAsync.mockResolvedValue([]);
      auth.authenticateAsync.mockClear();
      jest.restoreAllMocks();
      await act(() => {
        setPreference('biometricUnlock', false);
      });
    });

    it('opens locked with a session and returns to the same screen after the PIN', async () => {
      await render('/stocks', { keepLocked: true });
      expect(await screen.findByRole('header', { name: 'Hola, Valentina' })).toBeOnTheScreen();
      expect(screen.getByText(LOCK_SUBTITLE)).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: /Desbloquear con/ })).not.toBeOnTheScreen();
      await unlock();
      expect(await screen.findByText('Bolsa · Portafolio')).toBeOnTheScreen();
    });

    it('counts wrong PINs and makes you wait after five', async () => {
      await render('/', { keepLocked: true });
      for (const left of [4, 3, 2, 1]) {
        await typePin('1111');
        expect(
          await screen.findByText(`PIN incorrecto. Intentos que quedan: ${String(left)}.`),
        ).toBeOnTheScreen();
      }
      await typePin('1111');
      expect(
        await screen.findByText('Demasiados intentos. Prueba otra vez en 0:30.'),
      ).toBeOnTheScreen();
      expect(within(pinPad()).getByRole('button', { name: '1' })).toBeDisabled();
    });

    it('signs out from "¿Olvidaste tu PIN?" and asks for a new PIN after signing in', async () => {
      await render('/', { keepLocked: true });
      await fireEvent.press(await screen.findByRole('button', { name: '¿Olvidaste tu PIN?' }));
      await fireEvent.press(await screen.findByRole('button', { name: 'Cerrar sesión' }));
      expect(await screen.findByRole('header', { name: 'Inicia sesión' })).toBeOnTheScreen();

      await fireEvent.changeText(await screen.findByLabelText('Correo'), ACCOUNT.email);
      await fireEvent.changeText(screen.getByLabelText('Contraseña'), ACCOUNT.password);
      await fireEvent.press(screen.getByRole('button', { name: 'Iniciar sesión' }));
      expect(await screen.findByRole('header', { name: 'Crea tu PIN' })).toBeOnTheScreen();
    });

    it('rejects an obvious PIN and a confirmation that does not match', async () => {
      await signedOut();
      await render('/sign-in');
      await fireEvent.press(await screen.findByRole('button', { name: 'Continuar con Google' }));
      expect(await screen.findByRole('header', { name: 'Crea tu PIN' })).toBeOnTheScreen();

      await typePin('1234');
      expect(
        await screen.findByText('Ese PIN es fácil de adivinar. Elige otro.'),
      ).toBeOnTheScreen();
      await typePin('1357');
      expect(await screen.findByRole('header', { name: 'Confirma tu PIN' })).toBeOnTheScreen();
      await typePin('2468');
      expect(
        await screen.findByText('Los PIN no son iguales. Empieza otra vez.'),
      ).toBeOnTheScreen();
      expect(screen.getByRole('header', { name: 'Crea tu PIN' })).toBeOnTheScreen();
    });

    it('unlocks with the fingerprint when it is turned on', async () => {
      withFingerprint(true);
      await act(() => {
        setPreference('biometricUnlock', true);
      });
      await render('/stocks', { keepLocked: true });
      await waitFor(() => {
        expect(screen.queryByText(LOCK_SUBTITLE)).not.toBeOnTheScreen();
      });
      expect(auth.authenticateAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          promptMessage: 'Desbloquea Gravyx',
          cancelLabel: 'Usar PIN',
          disableDeviceFallback: true,
        }),
      );
      expect(await screen.findByText('Bolsa · Portafolio')).toBeOnTheScreen();
    });

    it('keeps the PIN when the fingerprint fails and offers it again on the pad', async () => {
      withFingerprint(false);
      await act(() => {
        setPreference('biometricUnlock', true);
      });
      await render('/', { keepLocked: true });
      const key = await screen.findByRole('button', { name: 'Desbloquear con Touch ID' });
      await waitFor(() => {
        expect(auth.authenticateAsync).toHaveBeenCalledTimes(1);
      });
      await fireEvent.press(key);
      await waitFor(() => {
        expect(auth.authenticateAsync).toHaveBeenCalledTimes(2);
      });
      expect(screen.getByText(LOCK_SUBTITLE)).toBeOnTheScreen();
      await unlock();
    });

    it('offers the fingerprint after creating a PIN', async () => {
      withFingerprint(true);
      await signedOut();
      await render('/sign-in');
      await fireEvent.press(await screen.findByRole('button', { name: 'Continuar con Google' }));
      await typePin('1357');
      await typePin('1357');
      expect(
        await screen.findByRole('header', { name: '¿Desbloquear con Touch ID?' }),
      ).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole('button', { name: 'Usar Touch ID' }));
      expect(await screen.findByRole('header', { name: 'Hola' })).toBeOnTheScreen();
      expect(getPreferences().biometricUnlock).toBe(true);
    });

    it('turns biometrics off with "Ahora no" on a new PIN', async () => {
      withFingerprint(true);
      await act(() => {
        setPreference('biometricUnlock', true);
      });
      await signedOut();
      await render('/sign-in');
      await fireEvent.press(await screen.findByRole('button', { name: 'Continuar con Google' }));
      await typePin('1357');
      await typePin('1357');
      await fireEvent.press(await screen.findByRole('button', { name: 'Ahora no' }));
      expect(await screen.findByRole('header', { name: 'Hola' })).toBeOnTheScreen();
      expect(getPreferences().biometricUnlock).toBe(false);
    });

    it('locks again after a minute in the background, not before', async () => {
      const listeners: ((state: AppStateStatus) => void)[] = [];
      jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
        listeners.push(listener);
        return { remove: () => undefined };
      });
      const emit = async (state: AppStateStatus, at: number) => {
        jest.spyOn(Date, 'now').mockReturnValue(at);
        await act(() => {
          for (const listener of listeners) listener(state);
        });
      };

      await render('/stocks');
      const start = 1_000_000;
      await emit('background', start);
      await emit('active', start + 30_000);
      expect(screen.queryByText(LOCK_SUBTITLE)).not.toBeOnTheScreen();

      await emit('background', start + 40_000);
      await emit('active', start + 100_000);
      expect(await screen.findByText(LOCK_SUBTITLE)).toBeOnTheScreen();
    });
  });

  describe('profile and settings', () => {
    afterEach(async () => {
      await act(() => {
        setPreference('hiddenModules', []);
        setPreference('showGamification', true);
      });
    });

    it('shows the account with its level and changes the name from a sheet', async () => {
      await render('/profile');
      expect(await screen.findByRole('header', { name: 'Valentina Ríos' })).toBeOnTheScreen();
      expect(screen.getByLabelText('Nivel 1, Aprendiz')).toBeOnTheScreen();
      expect(screen.getByText('Tus logros y rachas por módulo llegan en F9.')).toBeOnTheScreen();
      expect(screen.getByLabelText('Google, Sin conectar')).toBeOnTheScreen();

      await fireEvent.press(screen.getByRole('button', { name: 'Nombre, Valentina Ríos' }));
      const field = await screen.findByLabelText('Nombre');
      await fireEvent.changeText(field, '   ');
      await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
      expect(await screen.findByText('Escribe tu nombre.')).toBeOnTheScreen();
      await fireEvent.changeText(field, 'Vale Ríos');
      await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
      expect(await screen.findByRole('header', { name: 'Vale Ríos' })).toBeOnTheScreen();
    });

    it('hides the level when gamification is off', async () => {
      await act(() => {
        setPreference('showGamification', false);
      });
      await render('/profile');
      expect(await screen.findByRole('header', { name: 'Valentina Ríos' })).toBeOnTheScreen();
      expect(screen.queryByLabelText('Nivel 1, Aprendiz')).not.toBeOnTheScreen();
      expect(screen.queryByText('Tu progreso')).not.toBeOnTheScreen();
    });

    it('changes the password only with the current one', async () => {
      await render('/profile');
      await fireEvent.press(await screen.findByRole('button', { name: 'Correo y contraseña' }));
      expect(await screen.findByText('valentina@correo.co')).toBeOnTheScreen();

      await fireEvent.changeText(screen.getByLabelText('Contraseña actual'), 'Otra2026!');
      await fireEvent.changeText(screen.getByLabelText('Contraseña nueva'), 'Nueva2026!');
      await fireEvent.press(screen.getByRole('button', { name: 'Guardar contraseña' }));
      expect(await screen.findByText('La contraseña actual no coincide.')).toBeOnTheScreen();

      await fireEvent.changeText(screen.getByLabelText('Contraseña actual'), ACCOUNT.password);
      await fireEvent.press(screen.getByRole('button', { name: 'Guardar contraseña' }));
      expect(await screen.findByText('Listo. Tu contraseña cambió.')).toBeOnTheScreen();
    });

    it('lets a Google account create its first password', async () => {
      await signedOut();
      await render('/sign-in');
      await fireEvent.press(await screen.findByRole('button', { name: 'Continuar con Google' }));
      await typePin('1357');
      await typePin('1357');
      await fireEvent.press(await screen.findByRole('button', { name: /Abrir el perfil de/ }));
      expect(await screen.findByText('Conectado')).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole('button', { name: 'Correo y contraseña' }));
      expect(
        await screen.findByText(
          'Entras con Google. Crea una contraseña para entrar también con tu correo.',
        ),
      ).toBeOnTheScreen();
      await fireEvent.changeText(screen.getByLabelText('Contraseña nueva'), 'Nueva2026!');
      await fireEvent.press(screen.getByRole('button', { name: 'Crear contraseña' }));
      expect(await screen.findByText('Listo. Tu contraseña cambió.')).toBeOnTheScreen();
      expect(screen.getByLabelText('Contraseña actual')).toBeOnTheScreen();
    });

    it('opens the settings from the profile gear with the current values', async () => {
      await render('/profile');
      await fireEvent.press(await screen.findByRole('button', { name: 'Abrir la configuración' }));
      expect(await screen.findByRole('header', { name: 'Configuración' })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Apariencia, Sistema' })).toBeOnTheScreen();
      expect(
        screen.getByRole('button', { name: 'Idioma y región, Español · USD' }),
      ).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Seguridad, PIN' })).toBeOnTheScreen();
      expect(screen.getByText('Nv. 1')).toBeOnTheScreen();
      expect(screen.getByLabelText(/^Versión, \d+\.\d+\.\d+/)).toBeOnTheScreen();

      await fireEvent.press(screen.getByRole('button', { name: 'Seguridad, PIN' }));
      expect(await screen.findByRole('header', { name: 'Seguridad' })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Cambiar PIN' })).toBeOnTheScreen();
    });

    it('hides a module from the hub with its switch', async () => {
      await render('/settings');
      const agenda = await screen.findByRole('switch', { name: 'Agenda' });
      expect(agenda).toBeChecked();
      await fireEvent.press(agenda);
      expect(screen.getByRole('switch', { name: 'Agenda' })).not.toBeChecked();

      await fireEvent.press(screen.getByRole('button', { name: 'Configurar Agenda' }));
      expect(await screen.findByText('/settings/modules/agenda')).toBeOnTheScreen();
      expect(screen.getByRole('switch', { name: 'Mostrar módulo' })).not.toBeChecked();

      // Atrás vuelve a Configuración y, como se abrió por enlace (sin historial), luego al Hub.
      await goBack();
      expect(await screen.findByRole('header', { name: 'Configuración' })).toBeOnTheScreen();
      await goBack();
      expect(await hubTitle()).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Abrir Agenda' })).not.toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Abrir Bolsa' })).toBeOnTheScreen();
    });

    it('opens the legal pages from "Acerca de"', async () => {
      await render('/settings');
      await fireEvent.press(await screen.findByRole('button', { name: 'Política de privacidad' }));
      expect(
        await screen.findByText(
          'El texto legal se publica antes de abrir la app a otras personas.',
        ),
      ).toBeOnTheScreen();
    });
  });

  describe('module settings', () => {
    afterEach(async () => {
      await act(() => {
        setPreference('hiddenModules', []);
        setPreference('moduleOrder', ['expenses', 'stocks', 'wealth', 'agenda', 'habits']);
      });
    });

    /** Nombres de las tarjetas de módulo del Hub, en orden. */
    const hubCards = () =>
      screen
        .getAllByRole('button', {
          name: /^Abrir (Gastos|Bolsa|Patrimonio|Agenda|Hábitos y Metas)$/,
        })
        .map((card) => String((card.props as { accessibilityLabel?: string }).accessibilityLabel));

    it('shows the module, its route and its position, and moves it from the list', async () => {
      await render('/settings/modules/wealth');
      expect(await screen.findByText('/settings/modules/wealth')).toBeOnTheScreen();
      expect(screen.getByRole('switch', { name: 'Mostrar módulo' })).toBeChecked();
      expect(screen.getByText('Las opciones de Patrimonio llegan en F6.')).toBeOnTheScreen();

      await fireEvent.press(screen.getByRole('button', { name: 'Posición en el Hub, 3 de 5' }));
      await fireEvent.press(await screen.findByRole('radio', { name: 'Posición 1' }));
      expect(
        await screen.findByRole('button', { name: 'Posición en el Hub, 1 de 5' }),
      ).toBeOnTheScreen();

      // Sin historial (se abrió por enlace), Atrás lleva al Hub.
      await goBack();
      expect(await hubTitle()).toBeOnTheScreen();
      expect(hubCards()[0]).toBe('Abrir Patrimonio');
    });

    it('reorders with the move up and move down actions of the handle', async () => {
      await render('/settings');
      const handle = await screen.findByLabelText('Mover Hábitos y Metas');
      await act(async () => {
        await fireEvent(handle, 'accessibilityAction', { nativeEvent: { actionName: 'moveUp' } });
      });
      await act(async () => {
        await fireEvent(screen.getByLabelText('Mover Gastos'), 'accessibilityAction', {
          nativeEvent: { actionName: 'increment' },
        });
      });
      expect(getPreferences().moduleOrder).toEqual([
        'stocks',
        'expenses',
        'wealth',
        'habits',
        'agenda',
      ]);
      // En el borde no se mueve más.
      await act(async () => {
        await fireEvent(screen.getByLabelText('Mover Bolsa'), 'accessibilityAction', {
          nativeEvent: { actionName: 'decrement' },
        });
      });
      expect(getPreferences().moduleOrder[0]).toBe('stocks');
    });

    it('sends a link to a hidden module back to the hub with a notice', async () => {
      await act(() => {
        setPreference('hiddenModules', ['stocks']);
      });
      await render('/stocks/market');
      expect(
        await screen.findByText('Bolsa está oculto. Lo puedes mostrar en Configuración.'),
      ).toBeOnTheScreen();
      expect(await hubTitle()).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Abrir Bolsa' })).not.toBeOnTheScreen();
    });

    it('shows the not-found page for an unknown module', async () => {
      await render('/settings/modules/crypto');
      expect(await screen.findByText('No encontramos esta página')).toBeOnTheScreen();
    });
  });

  describe('appearance, security and language', () => {
    afterEach(async () => {
      jest.mocked(LocalAuthentication.hasHardwareAsync).mockResolvedValue(false);
      jest.mocked(LocalAuthentication.isEnrolledAsync).mockResolvedValue(false);
      jest.mocked(LocalAuthentication.supportedAuthenticationTypesAsync).mockResolvedValue([]);
      await act(() => {
        setPreference('theme', 'system');
        setPreference('reduceTransparency', false);
        setPreference('showGamification', true);
        setPreference('privacyOnOpen', false);
        setPreference('biometricUnlock', false);
        setPreference('autoLockMinutes', 1);
        setPreference('language', null);
        setPreference('dateFormat', null);
        setPreference('numberFormat', null);
        setPreference('reportingCurrency', 'USD');
        setPreference('activeCurrencies', ['COP', 'USD']);
      });
    });

    /** El equipo tiene huella (en Jest corre como iOS: "Touch ID"). */
    function withFingerprint(success: boolean) {
      jest.mocked(LocalAuthentication.hasHardwareAsync).mockResolvedValue(true);
      jest.mocked(LocalAuthentication.isEnrolledAsync).mockResolvedValue(true);
      jest
        .mocked(LocalAuthentication.supportedAuthenticationTypesAsync)
        .mockResolvedValue([LocalAuthentication.AuthenticationType.FINGERPRINT]);
      jest
        .mocked(LocalAuthentication.authenticateAsync)
        .mockResolvedValue(success ? { success: true } : { success: false, error: 'user_cancel' });
    }

    it('changes the theme and the appearance switches (GLB-10)', async () => {
      await render('/settings');
      await fireEvent.press(await screen.findByRole('button', { name: 'Apariencia, Sistema' }));
      expect(await screen.findByRole('radio', { name: 'Sistema' })).toBeChecked();
      await fireEvent.press(screen.getByRole('radio', { name: 'Claro' }));
      expect(getPreferences().theme).toBe('light');
      expect(screen.getByRole('radio', { name: 'Claro' })).toBeChecked();

      await fireEvent.press(screen.getByRole('switch', { name: 'Reducir transparencia' }));
      await fireEvent.press(screen.getByRole('switch', { name: 'Mostrar gamificación' }));
      await fireEvent.press(screen.getByRole('switch', { name: 'Modo privado al abrir' }));
      expect(getPreferences()).toMatchObject({
        reduceTransparency: true,
        showGamification: false,
        privacyOnOpen: true,
      });

      // Configuración muestra el tema nuevo y, sin gamificación, no muestra el nivel.
      await goBack();
      expect(await screen.findByRole('button', { name: 'Apariencia, Claro' })).toBeOnTheScreen();
      expect(screen.queryByText('Nv. 1')).not.toBeOnTheScreen();
    });

    it('changes the PIN after asking for the current one (GLB-11)', async () => {
      await render('/settings/security');
      await fireEvent.press(await screen.findByRole('button', { name: 'Cambiar PIN' }));
      expect(await screen.findByText('Escribe tu PIN actual')).toBeOnTheScreen();
      await typePin('1111');
      expect(await screen.findByText('PIN incorrecto. Intentos que quedan: 4.')).toBeOnTheScreen();

      await typePin(PIN);
      expect(await screen.findByText('Elige tu PIN nuevo')).toBeOnTheScreen();
      await typePin('1357');
      expect(await screen.findByText('Confirma tu PIN')).toBeOnTheScreen();
      await typePin('1357');

      expect(await screen.findByText('Listo. Tu PIN cambió.')).toBeOnTheScreen();
      expect(await screen.findByRole('header', { name: 'Seguridad' })).toBeOnTheScreen();
      const userId = useSessionStore.getState().user?.id ?? '';
      const pins = createPinRepository(secureStorage);
      expect(await pins.verifyPin(userId, '1357')).toBe(true);
      expect(await pins.verifyPin(userId, PIN)).toBe(false);
    });

    it('chooses the auto-lock time and shows this device (GLB-11)', async () => {
      await render('/settings/security');
      await fireEvent.press(
        await screen.findByRole('button', { name: 'Bloqueo automático, Tras 1 min' }),
      );
      await fireEvent.press(await screen.findByRole('radio', { name: 'Tras 5 min' }));
      expect(getPreferences().autoLockMinutes).toBe(5);
      expect(
        await screen.findByRole('button', { name: 'Bloqueo automático, Tras 5 min' }),
      ).toBeOnTheScreen();

      // Sin biometría en el equipo, el interruptor queda apagado.
      expect(screen.getByRole('switch', { name: 'Biometría' })).toBeDisabled();
      expect(screen.getByText('Este equipo')).toBeOnTheScreen();
      expect(
        screen.getByLabelText('Cerrar sesión en todos los dispositivos, Disponible en B1'),
      ).toBeDisabled();
    });

    it('turns biometrics on only after the system recognizes the person (GLB-11)', async () => {
      withFingerprint(false);
      await render('/settings');
      await fireEvent.press(await screen.findByRole('button', { name: 'Seguridad, PIN' }));
      await fireEvent.press(await screen.findByRole('switch', { name: 'Touch ID' }));
      expect(await screen.findByText('No se pudo activar Touch ID.')).toBeOnTheScreen();
      expect(getPreferences().biometricUnlock).toBe(false);

      withFingerprint(true);
      await fireEvent.press(screen.getByRole('switch', { name: 'Touch ID' }));
      await waitFor(() => {
        expect(getPreferences().biometricUnlock).toBe(true);
      });
      expect(screen.getByRole('switch', { name: 'Touch ID' })).toBeChecked();

      await goBack();
      expect(await screen.findByRole('button', { name: 'Seguridad, Touch ID' })).toBeOnTheScreen();
    });

    it('opens the language sheet from its link and changes the language at once (GLB-12)', async () => {
      // Bloqueada, la hoja no se ve encima del PIN; aparece al desbloquear.
      await render('/settings/language', { keepLocked: true });
      expect(await screen.findByText(LOCK_SUBTITLE)).toBeOnTheScreen();
      expect(screen.queryByText('Idioma de la app')).not.toBeOnTheScreen();
      await unlock();
      expect(await screen.findByText('Idioma de la app')).toBeOnTheScreen();
      expect(
        screen.getByLabelText('Tasa de cambio, Sin dato, TRM oficial · llega en B4'),
      ).toBeOnTheScreen();

      await fireEvent.press(screen.getByRole('radio', { name: 'English' }));
      expect(getPreferences().language).toBe('en');
      expect(await screen.findByText('App language')).toBeOnTheScreen();
    });

    it('chooses the currencies and the formats (GLB-12)', async () => {
      await render('/settings');
      await fireEvent.press(
        await screen.findByRole('button', { name: 'Idioma y región, Español · USD' }),
      );

      await fireEvent.press(await screen.findByRole('button', { name: 'Moneda de reporte, USD' }));
      await fireEvent.press(await screen.findByRole('radio', { name: 'COP' }));
      expect(
        await screen.findByRole('button', { name: 'Moneda de reporte, COP' }),
      ).toBeOnTheScreen();

      // La moneda de reporte no se puede apagar; la otra sí.
      await fireEvent.press(screen.getByRole('button', { name: 'Monedas activas, COP · USD' }));
      expect(await screen.findByRole('checkbox', { name: 'COP' })).toBeDisabled();
      await fireEvent.press(screen.getByRole('checkbox', { name: 'USD' }));
      expect(getPreferences().activeCurrencies).toEqual(['COP']);
      await fireEvent.press(screen.getByRole('button', { name: 'Volver a Idioma y región' }));

      await fireEvent.press(
        await screen.findByRole('button', { name: /^Formato de fecha, \d{2}\/\d{2}\/\d{4}$/ }),
      );
      await fireEvent.press(await screen.findByRole('radio', { name: /^\d{4}-\d{2}-\d{2}$/ }));
      expect(getPreferences().dateFormat).toBe('ymd');
      expect(
        await screen.findByRole('button', { name: /^Formato de fecha, \d{4}-\d{2}-\d{2}$/ }),
      ).toBeOnTheScreen();

      await fireEvent.press(
        screen.getByRole('button', { name: 'Formato de números, 1.234.567,89' }),
      );
      await fireEvent.press(await screen.findByRole('radio', { name: '1,234,567.89' }));
      expect(getPreferences().numberFormat).toBe('en-US');
      expect(
        await screen.findByRole('button', { name: 'Formato de números, 1,234,567.89' }),
      ).toBeOnTheScreen();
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

  describe('hub', () => {
    it('opens each module from its card, keeping the module state', async () => {
      await render('/expenses/budgets');
      expect(await screen.findByText('Gastos · Presupuestos')).toBeOnTheScreen();
      await fireEvent.press(await screen.findByRole('button', { name: /Cambiar de módulo/ }));
      await fireEvent.press(screen.getByRole('button', { name: /^Inicio\./ }));
      await fireEvent.press(await screen.findByRole('button', { name: 'Abrir Gastos' }));
      expect(await screen.findByText('Gastos · Presupuestos')).toBeOnTheScreen();
    });

    it('opens wealth from the net worth card', async () => {
      await render();
      await fireEvent.press(await screen.findByRole('button', { name: 'Ir a Patrimonio' }));
      expect(await screen.findByText('Patrimonio · Resumen')).toBeOnTheScreen();
    });

    // Plan §5: cualquier destino frecuente en 3 toques o menos desde el Hub.
    it.each(MODULE_IDS)('reaches every tab of %s in at most three taps', async (moduleId) => {
      await render();
      const tabs = MODULE_TABS[moduleId];
      const last = tabs[tabs.length - 1] ?? tabs[0];
      // 1: tarjeta del módulo · 2: pestaña.
      await fireEvent.press(
        await screen.findByRole('button', { name: `Abrir ${MODULE_NAMES[moduleId]}` }),
      );
      await fireEvent.press(await screen.findByRole('tab', { name: TAB_NAMES[moduleId]?.[last] }));
      expect(
        await screen.findByText(`${MODULE_NAMES[moduleId]} · ${TAB_NAMES[moduleId]?.[last]}`),
      ).toBeOnTheScreen();
    });
  });

  // F2.9 · tabla de usabilidad (docs/flujo/F2.md): todo destino de F2 en 3 toques o menos, también
  // desde otro módulo y no solo desde el Hub.
  describe('three taps from anywhere', () => {
    it.each(MODULE_IDS.filter((id) => id !== 'expenses'))(
      'reaches the last tab of %s from another module',
      async (moduleId) => {
        await render('/expenses');
        const tabs = MODULE_TABS[moduleId];
        const last = tabs[tabs.length - 1] ?? tabs[0];
        // 1: conmutador · 2: módulo · 3: pestaña.
        await fireEvent.press(await screen.findByRole('button', { name: /Cambiar de módulo/ }));
        await fireEvent.press(
          await screen.findByRole('button', { name: new RegExp(`^${MODULE_NAMES[moduleId]}\\.`) }),
        );
        await fireEvent.press(
          await screen.findByRole('tab', { name: TAB_NAMES[moduleId]?.[last] }),
        );
        expect(
          await screen.findByText(`${MODULE_NAMES[moduleId]} · ${TAB_NAMES[moduleId]?.[last]}`),
        ).toBeOnTheScreen();
      },
    );

    it.each([
      ['Apariencia, Sistema', 'Reducir movimiento'],
      ['Seguridad, PIN', 'Bloqueo automático'],
      ['Idioma y región, Español · USD', 'Idioma de la app'],
    ])('opens "%s" from a module in three taps', async (row, content) => {
      await render('/stocks/market');
      // 1: avatar · 2: engranaje · 3: la fila.
      await fireEvent.press(await screen.findByRole('button', { name: /Abrir el perfil de/ }));
      await fireEvent.press(await screen.findByRole('button', { name: 'Abrir la configuración' }));
      await fireEvent.press(await screen.findByRole('button', { name: row }));
      expect(await screen.findByText(content)).toBeOnTheScreen();
    });
  });

  describe('quick actions', () => {
    it('opens the menu with the module actions first and shows a coming-soon notice', async () => {
      await render('/stocks');
      await fireEvent.press(await screen.findByRole('button', { name: 'Acciones rápidas' }));
      const items = screen
        .getAllByRole('menuitem')
        .map((item) => String((item.props as { accessibilityLabel?: string }).accessibilityLabel));
      // Se pintan de abajo hacia arriba: la primera del arreglo es la última del DOM.
      expect(items.reverse()[0]).toBe('Registrar operación');
      await fireEvent.press(screen.getByRole('menuitem', { name: 'Registrar operación' }));
      expect(await screen.findByText('Registrar operación: llega en F5.')).toBeOnTheScreen();
      expect(screen.queryByRole('menuitem')).not.toBeOnTheScreen();
    });

    it('closes the menu from the backdrop', async () => {
      await render();
      await fireEvent.press(await screen.findByRole('button', { name: 'Acciones rápidas' }));
      expect(screen.getAllByRole('menuitem').length).toBe(6);
      await fireEvent.press(
        screen.getAllByRole('button', { name: 'Cerrar acciones rápidas' })[0] as never,
      );
      expect(screen.queryByRole('menuitem')).not.toBeOnTheScreen();
    });
  });
});
