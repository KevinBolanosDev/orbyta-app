import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';

import { timing, timingConfig, useReduceMotion } from '@/shared/ui';

import { PIN_LENGTH } from '../model/pin-policy';

export interface PinDotsProps {
  /** Dígitos escritos. */
  filled: number;
  /** Sube en cada fallo: los puntos hacen una sacudida corta (GLB-02). */
  shakeKey: number;
  /** Puntos en rojo mientras se muestra el error. */
  error?: boolean;
  /** "2 de 4 dígitos". */
  accessibilityLabel: string;
}

/** Desplazamientos de la sacudida en px: ida y vuelta que se apaga. */
const SHAKE_STEPS = [-10, 10, -6, 6, 0] as const;

/**
 * GL02 · PinDots: un punto por dígito, lleno al escribirlo. Al fallar, sacudida horizontal corta;
 * con "reducir movimiento" solo cambian de color.
 */
export function PinDots({ filled, shakeKey, error = false, accessibilityLabel }: PinDotsProps) {
  const reduceMotion = useReduceMotion();
  const offset = useSharedValue(0);

  useEffect(() => {
    if (shakeKey === 0 || reduceMotion) return;
    const step = timing.pinShake / SHAKE_STEPS.length;
    offset.set(
      withSequence(...SHAKE_STEPS.map((to) => withTiming(to, timingConfig(step, 'power2Out')))),
    );
  }, [shakeKey, reduceMotion, offset]);

  const shake = useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() }] }));

  return (
    <Animated.View
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel}
      style={[styles.row, shake]}
    >
      {Array.from({ length: PIN_LENGTH }, (_, index) => (
        <View key={index} style={styles.dot(index < filled, error)} />
      ))}
    </Animated.View>
  );
}

const DOT_SIZE = 14;

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: theme.space[5],
    paddingVertical: theme.space[2],
  },
  dot: (filled: boolean, error: boolean) => {
    const color = error ? theme.colors.loss : theme.colors.primary;
    return {
      width: DOT_SIZE,
      height: DOT_SIZE,
      borderRadius: DOT_SIZE / 2,
      borderWidth: 1.5,
      borderColor: filled || error ? color : theme.colors.inkMuted,
      backgroundColor: filled ? color : 'transparent',
    };
  },
}));
