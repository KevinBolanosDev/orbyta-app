import { useIsFocused } from 'expo-router';
import {
  createContext,
  use,
  useRef,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { StyleSheet as NativeStyleSheet, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { AuroraBackground, GlassBlurTarget, type AuroraIntensity } from '@repo/ui';

type BlurTargetRef = RefObject<ComponentRef<typeof View> | null>;

const BlurTargetContext = createContext<BlurTargetRef | undefined>(undefined);

/**
 * Vista que el vidrio desenfoca en Android (`blurTarget` de GlassSurface). `undefined` fuera de un
 * AppBackground; en iOS y web no hace falta, pero pasarla no estorba.
 */
export function useBlurTarget(): BlurTargetRef | undefined {
  return use(BlurTargetContext);
}

interface AppBackgroundProps {
  /** Atenuada (50 %) en formularios y hojas para que no compita con los campos (§3.3). */
  intensity?: AuroraIntensity;
  children: ReactNode;
}

/**
 * Fondo de la app: la aurora dentro del destino de desenfoque de Android y, encima, el contenido.
 * Hay una sola aurora para todo el shell (módulos, perfil, configuración): al navegar no se vuelve
 * a crear. Se pausa si la pantalla que la contiene pierde el foco. El contenido que lleva vidrio
 * (header, tab bar, hojas) lee el destino con `useBlurTarget`.
 */
export function AppBackground({ intensity = 'full', children }: AppBackgroundProps) {
  const targetRef = useRef<ComponentRef<typeof View>>(null);
  const focused = useIsFocused();
  return (
    <BlurTargetContext value={targetRef}>
      <View style={styles.root}>
        <GlassBlurTarget ref={targetRef} style={NativeStyleSheet.absoluteFill}>
          <AuroraBackground intensity={intensity} paused={!focused} />
        </GlassBlurTarget>
        {children}
      </View>
    </BlurTargetContext>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
}));
