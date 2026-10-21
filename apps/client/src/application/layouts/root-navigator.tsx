import { Stack } from 'expo-router';

import { useIsSignedIn } from '../session/use-session';

import { NavigationTheme } from './navigation-theme';

/**
 * Navegador raíz: `(app)` (módulos, perfil, configuración) solo con sesión y `(auth)` solo sin ella.
 * Las rutas protegidas se redirigen solas cuando la sesión cambia (ADR 0022). `/dev/ui` y la 404
 * no están protegidas. Las pantallas son transparentes: cada grupo pone su propio fondo.
 */
export function RootNavigator() {
  const signedIn = useIsSignedIn();
  return (
    <NavigationTheme>
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}
      >
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
    </NavigationTheme>
  );
}
