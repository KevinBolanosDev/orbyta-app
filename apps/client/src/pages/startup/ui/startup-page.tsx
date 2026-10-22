import { useCallback, useEffect, useState } from 'react';
import { StyleSheet as NativeStyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';
import { scheduleOnRN } from 'react-native-worklets';

import { useTranslation } from '@/shared/i18n';
import {
  BrandMark,
  CoverScreen,
  ProgressBar,
  Text,
  timing,
  timingConfig,
  useReduceMotion,
} from '@/shared/ui';

export interface StartupPageProps {
  /** Sesión restaurada y bloqueo leído: ya se sabe qué pantalla sigue. */
  ready: boolean;
  /** Terminó la salida: la capa de arranque se quita. */
  onDone: () => void;
}

/** Escala final del logo al salir. */
const EXIT_SCALE = 0.8;

/**
 * GLB-01 · Arranque. El logo animado (BR01, 200 px) sobre la aurora con una barra fina y
 * "Restaurando tu sesión…". La entrada M21 nunca se corta: si todo carga antes, se espera a que
 * termine; si tarda más, sigue la órbita M20. Al final el logo se reduce y la pantalla se desvanece
 * (`power2.in`, 300 ms) y deja ver la siguiente (bloqueo, Hub o acceso). Con "reducir movimiento"
 * no hay entrada ni salida: se quita en cuanto todo está listo.
 */
export function StartupPage({ ready, onDone }: StartupPageProps) {
  const { t } = useTranslation();
  const reduceMotion = useReduceMotion();
  const [entranceDone, setEntranceDone] = useState(false);
  const exit = useSharedValue(0);
  const finished = ready && entranceDone;

  const onEntranceEnd = useCallback(() => {
    setEntranceDone(true);
  }, []);

  useEffect(() => {
    if (!finished) return;
    if (reduceMotion) {
      onDone();
      return;
    }
    exit.set(
      withTiming(1, timingConfig(timing.startupExit, 'power2In'), (done) => {
        if (done) scheduleOnRN(onDone);
      }),
    );
  }, [finished, reduceMotion, exit, onDone]);

  const fade = useAnimatedStyle(() => ({ opacity: 1 - exit.get() }));
  const shrink = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - (1 - EXIT_SCALE) * exit.get() }],
  }));

  // Dos tareas: la entrada del logo y leer lo guardado. La barra avanza con cada una.
  const progress = (entranceDone ? 0.5 : 0.2) + (ready ? 0.5 : 0);

  return (
    <Animated.View style={[NativeStyleSheet.absoluteFill, fade]}>
      <CoverScreen>
        <View style={styles.center}>
          <Animated.View style={shrink}>
            <BrandMark
              size={200}
              variant="animated"
              accessibilityLabel={t('brand.name')}
              onEntranceEnd={onEntranceEnd}
            />
          </Animated.View>
        </View>
        <View style={styles.footer}>
          <ProgressBar
            size="thin"
            value={progress}
            accessibilityLabel={t('startup.progress')}
            style={styles.bar}
          />
          <Text variant="caption" tone="muted">
            {t('startup.restoring')}
          </Text>
        </View>
      </CoverScreen>
    </Animated.View>
  );
}

const styles = StyleSheet.create((theme) => ({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    alignItems: 'center',
    gap: theme.space[3],
    paddingBottom: theme.space[10],
  },
  bar: {
    width: 120,
  },
}));
