import type { ReactNode } from 'react';
import { StyleSheet as NativeStyleSheet, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { AuroraBackground, type AuroraIntensity } from '@repo/ui';

interface CoverScreenProps {
  intensity?: AuroraIntensity;
  children: ReactNode;
}

/**
 * Pantalla completa que tapa la app (arranque GLB-01 y bloqueo GLB-02): fondo sólido, aurora y
 * áreas seguras. Vive fuera de los navegadores, por eso no usa `AppBackground` (lee el foco de la
 * pantalla) ni desenfoque: encima solo hay rellenos de vidrio sin `BlurView`.
 */
export function CoverScreen({ intensity = 'full', children }: CoverScreenProps) {
  return (
    <View style={styles.root}>
      <View style={NativeStyleSheet.absoluteFill}>
        <AuroraBackground intensity={intensity} />
      </View>
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  root: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  content: {
    flex: 1,
    paddingTop: rt.insets.top,
    paddingBottom: rt.insets.bottom,
    paddingHorizontal: theme.layout.screenGutter,
  },
}));
