import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { PREFERENCES_STORAGE_KEY, setAmountsHidden, setPreference } from '@/entities/preference';
import { AmountText, useReduceMotion, useReduceTransparency, useToast } from '@/shared/ui';

import { AppProviders } from './app-providers';

// Sin las medidas nativas, SafeAreaProvider no pinta a sus hijos: se usa el mock oficial (las
// pruebas de rutas no lo necesitan porque expo-router/testing-library ya lo simula).
jest.mock(
  'react-native-safe-area-context',
  () =>
    jest.requireActual<{ default: Record<string, unknown> }>(
      'react-native-safe-area-context/jest/mock',
    ).default,
);

/** Muestra lo que reciben los componentes de @repo/ui desde la raíz. */
function Probe() {
  const reduceMotion = useReduceMotion();
  const reduceTransparency = useReduceTransparency();
  const toast = useToast();
  return (
    <>
      <Text>{`motion:${String(reduceMotion)}`}</Text>
      <Text>{`transparency:${String(reduceTransparency)}`}</Text>
      <AmountText value="1234" currency="COP" testID="amount" />
      <Text
        onPress={() => {
          toast.show({ message: 'Guardado' });
        }}
      >
        toast
      </Text>
    </>
  );
}

const store = (state: object) =>
  AsyncStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify({ state, version: 1 }));

describe('AppProviders', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  afterEach(async () => {
    await act(() => {
      setPreference('reduceMotion', false);
      setPreference('reduceTransparency', false);
      setPreference('privacyOnOpen', false);
      setAmountsHidden(false);
    });
  });

  it('passes the saved accessibility and privacy preferences to the design system', async () => {
    await store({ reduceMotion: true, reduceTransparency: true, privacyOnOpen: true });
    await render(
      <AppProviders>
        <Probe />
      </AppProviders>,
    );

    expect(await screen.findByText('motion:true')).toBeOnTheScreen();
    expect(screen.getByText('transparency:true')).toBeOnTheScreen();
    expect(screen.getByTestId('amount')).toHaveTextContent(/•••/);
  });

  it('follows the system when the options are off and shows root toasts', async () => {
    await render(
      <AppProviders>
        <Probe />
      </AppProviders>,
    );

    expect(await screen.findByText('transparency:false')).toBeOnTheScreen();
    expect(screen.getByTestId('amount')).not.toHaveTextContent(/•••/);

    await fireEvent.press(screen.getByText('toast'));
    expect(await screen.findByText('Guardado')).toBeOnTheScreen();
  });
});
