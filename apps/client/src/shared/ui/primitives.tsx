import type { ReactNode } from 'react';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { AppBackground } from './app-background';
import { ScreenScroll } from './screen-scroll';

/**
 * Pantalla independiente, fuera del shell de la app (404 de la raíz y, desde F2.4, las pantallas de
 * acceso): trae su propia aurora, áreas seguras y contenido con scroll. Dentro del shell las
 * pantallas usan `ScreenScroll` porque el fondo y el header ya los pone el layout.
 */
export function Screen({ children }: { children: ReactNode }) {
  return (
    <AppBackground>
      <View style={styles.safe}>
        <ScreenScroll>{children}</ScreenScroll>
      </View>
    </AppBackground>
  );
}

const styles = StyleSheet.create((_theme, rt) => ({
  safe: { flex: 1, paddingTop: rt.insets.top },
}));
