import GripVertical from 'lucide-react-native/icons/grip-vertical';
import { useEffect, type ReactNode } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { scheduleOnRN } from 'react-native-worklets';

import type { ModuleId } from '@/shared/config';
import { useTranslation } from '@/shared/i18n';
import {
  duration,
  focusRing,
  Icon,
  timingConfig,
  triggerHaptic,
  useReduceMotion,
} from '@/shared/ui';

import {
  moveModule,
  movePosition,
  orderFromPositions,
  positionsFromOrder,
  type ModulePositions,
} from '../model/module-order';

export interface SortableModuleListProps {
  order: readonly ModuleId[];
  onReorder: (next: ModuleId[]) => void;
  /** Alto fijo de cada fila: las filas se ubican por posición, no por el flujo del layout. */
  rowHeight: number;
  /** La fila; `handle` es el asa para arrastrar, que va a su izquierda. */
  renderRow: (id: ModuleId, handle: ReactNode) => ReactNode;
}

/** Escala de la fila mientras se arrastra: se despega un poco de las demás. */
const LIFTED_SCALE = 1.02;

/**
 * GL07 · Reordenar módulos arrastrando el asa (GLB-09). Propio sobre gesture-handler y Reanimated
 * (ADR 0016): cada fila se ubica por su posición, la arrastrada sigue al dedo en el hilo de UI y
 * las demás se corren con un fundido corto. Al soltar se guarda el orden. Para el lector de
 * pantalla, el asa ofrece "Subir" y "Bajar" y anuncia la posición nueva; GLB-17 permite además
 * elegir la posición desde una lista.
 */
export function SortableModuleList({
  order,
  onReorder,
  rowHeight,
  renderRow,
}: SortableModuleListProps) {
  const { t } = useTranslation();
  const positions = useSharedValue<ModulePositions>(positionsFromOrder(order));
  const dragging = useSharedValue<string | null>(null);

  // Si el orden cambia desde afuera (GLB-17, "Subir"/"Bajar"), las filas van a su nuevo lugar.
  useEffect(() => {
    positions.set(positionsFromOrder(order));
  }, [order, positions]);

  const commit = () => {
    const next = orderFromPositions(positions.get());
    if (next.join() !== order.join()) onReorder(next);
  };

  const moveBy = (id: ModuleId, step: -1 | 1) => {
    const from = order.indexOf(id);
    const next = moveModule(order, id, from + step);
    if (next.join() === order.join()) return;
    onReorder(next);
    AccessibilityInfo.announceForAccessibility(
      t('moduleSettings.reorder.moved', {
        module: t(`modules.${id}`),
        position: next.indexOf(id) + 1,
        total: next.length,
      }),
    );
  };

  return (
    <View style={styles.list(order.length * rowHeight)}>
      {order.map((id, index) => (
        <SortableRow
          key={id}
          id={id}
          index={index}
          count={order.length}
          rowHeight={rowHeight}
          positions={positions}
          dragging={dragging}
          onDrop={commit}
          onMove={(step) => {
            moveBy(id, step);
          }}
          label={t('moduleSettings.reorder.handle', { module: t(`modules.${id}`) })}
          hint={t('moduleSettings.reorder.hint')}
          moveUpLabel={t('moduleSettings.reorder.moveUp')}
          moveDownLabel={t('moduleSettings.reorder.moveDown')}
          renderRow={renderRow}
        />
      ))}
    </View>
  );
}

interface SortableRowProps {
  id: ModuleId;
  /** Posición al montar (después la lleva `positions`, en el hilo de UI). */
  index: number;
  count: number;
  rowHeight: number;
  positions: SharedValue<ModulePositions>;
  dragging: SharedValue<string | null>;
  onDrop: () => void;
  onMove: (step: -1 | 1) => void;
  label: string;
  hint: string;
  moveUpLabel: string;
  moveDownLabel: string;
  renderRow: SortableModuleListProps['renderRow'];
}

function SortableRow({
  id,
  index,
  count,
  rowHeight,
  positions,
  dragging,
  onDrop,
  onMove,
  label,
  hint,
  moveUpLabel,
  moveDownLabel,
  renderRow,
}: SortableRowProps) {
  const { theme } = useUnistyles();
  const reduceMotion = useReduceMotion();
  const top = useSharedValue(index * rowHeight);
  const startTop = useSharedValue(0);
  const shift = timingConfig(reduceMotion ? 0 : duration.fast, 'power2Out');

  // Las filas que no se arrastran van a su lugar cada vez que cambia su posición.
  useAnimatedReaction(
    () => positions.get()[id] ?? 0,
    (position, previous) => {
      if (position === previous || dragging.get() === id) return;
      top.set(withTiming(position * rowHeight, shift));
    },
  );

  const pan = usePanGesture({
    // El asa reacciona al instante: un arrastre corto en otro lugar sigue moviendo la pantalla.
    minDistance: 0,
    onActivate: () => {
      'worklet';
      dragging.set(id);
      startTop.set(top.get());
      scheduleOnRN(triggerHaptic, 'medium');
    },
    onUpdate: (event) => {
      'worklet';
      const y = Math.min(Math.max(startTop.get() + event.translationY, 0), (count - 1) * rowHeight);
      top.set(y);
      const to = Math.round(y / rowHeight);
      if (to !== positions.get()[id]) {
        positions.set(movePosition(positions.get(), id, to));
        scheduleOnRN(triggerHaptic, 'selection');
      }
    },
    onDeactivate: () => {
      'worklet';
      top.set(withTiming((positions.get()[id] ?? 0) * rowHeight, shift));
      dragging.set(null);
      scheduleOnRN(onDrop);
    },
  });

  // Color real (no la variable CSS de web) para usarlo en el estilo animado.
  const liftedColor = theme.colors.bg;
  const rowStyle = useAnimatedStyle(() => {
    const lifted = dragging.get() === id;
    return {
      top: top.get(),
      zIndex: lifted ? 1 : 0,
      // Fondo sólido mientras se arrastra, para que no se lea la fila de abajo a través.
      backgroundColor: lifted ? liftedColor : 'transparent',
      transform: [{ scale: lifted && !reduceMotion ? LIFTED_SCALE : 1 }],
    };
  });

  const handle = (
    <GestureDetector gesture={pan}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityHint={hint}
        accessibilityActions={[
          { name: 'moveUp', label: moveUpLabel },
          { name: 'moveDown', label: moveDownLabel },
          // "adjustable" en iOS: deslizar arriba o abajo con VoiceOver.
          { name: 'decrement', label: moveUpLabel },
          { name: 'increment', label: moveDownLabel },
        ]}
        onAccessibilityAction={(event) => {
          const action = event.nativeEvent.actionName;
          if (action === 'moveUp' || action === 'decrement') onMove(-1);
          else if (action === 'moveDown' || action === 'increment') onMove(1);
        }}
        hitSlop={8}
        {...webKeyboard(onMove)}
        style={styles.handle}
      >
        <Icon icon={GripVertical} size="list" color={theme.colors.inkSubtle} />
      </View>
    </GestureDetector>
  );

  return (
    <Animated.View style={[styles.row(rowHeight), rowStyle]}>{renderRow(id, handle)}</Animated.View>
  );
}

interface WebKeyEvent {
  key: string;
  preventDefault: () => void;
}

/**
 * Web: el asa entra en el orden de Tab y las flechas arriba y abajo la mueven, como "Subir" y
 * "Bajar". react-native-web pasa `onKeyDown` al elemento; los tipos de React Native no lo tienen.
 */
function webKeyboard(onMove: (step: -1 | 1) => void): object {
  if (Platform.OS !== 'web') return {};
  return {
    focusable: true,
    onKeyDown: (event: WebKeyEvent) => {
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
      event.preventDefault();
      onMove(event.key === 'ArrowUp' ? -1 : 1);
    },
  };
}

const styles = StyleSheet.create((theme) => ({
  list: (height: number) => ({
    height,
  }),
  row: (height: number) => ({
    position: 'absolute',
    left: 0,
    right: 0,
    height,
    justifyContent: 'center',
    borderRadius: theme.radius.m,
  }),
  handle: {
    width: 28,
    height: theme.layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.xs,
    ...focusRing(theme.colors.focus),
  },
}));
