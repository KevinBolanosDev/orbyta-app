import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { StyleSheet, UnistylesRuntime } from 'react-native-unistyles';
import { scheduleOnRN } from 'react-native-worklets';

import { themes, timingConfig, useReduceMotion } from '@repo/ui';

/** Duración del fundido al cambiar de tema (GLB-10, design-system.md). */
export const THEME_FADE_MS = 300;

type ApplyTheme = () => void;

const ThemeFadeContext = createContext<(apply: ApplyTheme) => void>((apply) => {
  apply();
});

interface WebDocument {
  startViewTransition?: (update: () => Promise<void>) => unknown;
}

/**
 * Web: fundido cruzado real con la View Transitions API (el navegador toma una foto de la pantalla
 * de antes y la funde con la nueva; la duración está en public/index.html). Sin la API, cambia de
 * golpe.
 */
function fadeOnWeb(apply: ApplyTheme): void {
  const scope = globalThis as { document?: WebDocument };
  const start = scope.document?.startViewTransition?.bind(scope.document);
  if (!start) {
    apply();
    return;
  }
  // La foto nueva se toma cuando la promesa termina: un cuadro después, con los estilos ya puestos.
  start(
    () =>
      new Promise<void>((resolve) => {
        apply();
        requestAnimationFrame(() => {
          resolve();
        });
      }),
  );
}

/**
 * Fundido al cambiar de tema (GLB-10). Nativo no tiene foto de la pantalla, así que una tapa del
 * color de fondo del tema que se va cubre el cambio y se desvanece en 300 ms. Con "reducir
 * movimiento", el tema cambia de golpe. Va en la raíz, encima de todo.
 */
export function ThemeFadeProvider({ children }: { children: ReactNode }) {
  const reduceMotion = useReduceMotion();
  const [cover, setCover] = useState<{ id: number; color: string; apply: ApplyTheme } | null>(null);

  const fade = useCallback(
    (apply: ApplyTheme) => {
      if (reduceMotion) {
        apply();
        return;
      }
      if (Platform.OS === 'web') {
        fadeOnWeb(apply);
        return;
      }
      const leaving = UnistylesRuntime.themeName ?? 'dark';
      setCover((previous) => ({
        id: (previous?.id ?? 0) + 1,
        color: themes[leaving].colors.bg,
        apply,
      }));
    },
    [reduceMotion],
  );

  const end = useCallback(() => {
    setCover(null);
  }, []);

  return (
    <ThemeFadeContext value={fade}>
      {children}
      {cover ? (
        <FadeCover key={cover.id} color={cover.color} apply={cover.apply} onEnd={end} />
      ) : null}
    </ThemeFadeContext>
  );
}

/** La tapa se pinta primero; en el cuadro siguiente cambia el tema y la tapa se desvanece. */
function FadeCover({
  color,
  apply,
  onEnd,
}: {
  color: string;
  apply: ApplyTheme;
  onEnd: () => void;
}) {
  const opacity = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  useEffect(() => {
    // Un cuadro para pintar la tapa; otro para que lo que lee el tema desde JS (interruptores,
    // íconos) se vuelva a pintar antes de destapar.
    let frame = requestAnimationFrame(() => {
      apply();
      frame = requestAnimationFrame(() => {
        opacity.set(
          withTiming(0, timingConfig(THEME_FADE_MS, 'power2InOut'), (finished) => {
            if (finished) scheduleOnRN(onEnd);
          }),
        );
      });
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [apply, onEnd, opacity]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.cover, { backgroundColor: color }, style]}
      testID="theme-fade"
    />
  );
}

/** Cambia el tema con el fundido: `fade(() => setPreference('theme', 'light'))`. */
export function useThemeFade(): (apply: ApplyTheme) => void {
  return use(ThemeFadeContext);
}

const styles = StyleSheet.create((theme) => ({
  cover: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: theme.z.lock + 1,
  },
}));
