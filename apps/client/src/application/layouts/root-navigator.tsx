import { router, Stack, useSegments } from 'expo-router';
import { useEffect } from 'react';

import { useIsSignedIn } from '@/entities/session';

import { NavigationTheme } from './navigation-theme';

/** Rutas que se ven sin sesión, además del grupo de acceso: textos legales y el catálogo. */
const PUBLIC_SEGMENTS: readonly string[] = ['(auth)', 'legal', 'dev'];

/**
 * Navegador raíz: `(app)` (módulos, perfil, configuración) solo con sesión y `(auth)` solo sin ella
 * (ADR 0022). Al entrar, la ruta protegida lleva sola al Hub. Al salir (o al abrir un enlace a
 * una pantalla privada sin sesión) `Stack.Protected` solo oculta la ruta, que terminaría en la 404:
 * por eso aquí se lleva a "Inicia sesión". `/legal/*` y `/dev/ui` no están protegidas. Las
 * pantallas son transparentes: cada grupo pone su propio fondo.
 */
export function RootNavigator() {
  const signedIn = useIsSignedIn();
  const segments = useSegments();
  const [first] = segments;
  const mustSignIn = !signedIn && !PUBLIC_SEGMENTS.includes(first);

  useEffect(() => {
    if (mustSignIn) router.replace('/sign-in');
  }, [mustSignIn]);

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
