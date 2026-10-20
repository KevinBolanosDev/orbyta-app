import { Stack } from 'expo-router';

import { AppBackground } from '@/shared/ui';

/**
 * Navegador de `(app)`: una pila sobre el fondo aurora del shell. La primera pantalla son los
 * módulos (`(modules)`); perfil, configuración y búsqueda se abren encima con su propio atrás. Hay
 * una sola aurora para todo (no se recrea al navegar) y las pantallas son transparentes.
 */
export function AppNavigator() {
  return (
    <AppBackground>
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}
      />
    </AppBackground>
  );
}

/** Navegador de `(auth)`: mismo fondo, atenuado (§3.3) porque son formularios. */
export function AuthNavigator() {
  return (
    <AppBackground intensity="dimmed">
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}
      />
    </AppBackground>
  );
}
