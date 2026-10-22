import Plus from 'lucide-react-native/icons/plus';
import { useEffect, useState } from 'react';
import { BackHandler, Platform, Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';

import type { QuickAction } from '@/shared/config';
import { useTranslation } from '@/shared/i18n';
import {
  componentSize,
  Fab,
  focusRing,
  GlassSurface,
  Icon,
  radius,
  Text,
  useBlurTarget,
  useEnter,
  usePress,
} from '@/shared/ui';

/** Paso de la entrada escalonada del abanico (W04, §7.4). */
const FAN_STEP_MS = 40;
/** Separación entre el borde de la pantalla (o la tab bar) y el FAB. */
export const FAB_MARGIN = 16;
/** Espacio que el contenido deja libre abajo para que el FAB no tape el último elemento. */
export const FAB_CLEARANCE = componentSize.fab + FAB_MARGIN * 2;

interface QuickActionMenuProps {
  actions: readonly QuickAction[];
  /** Distancia desde el borde inferior: la tab bar del módulo, si hay, más el área segura. */
  bottom: number;
  onAction: (action: QuickAction) => void;
}

/**
 * W04 · QuickActionMenu: el FAB (P32) abajo a la derecha y, al tocarlo, un abanico de acciones que
 * sube escalonado (40 ms) sobre un fondo oscuro. El "+" gira a "×". Se cierra al elegir una acción,
 * al tocar el fondo o con Atrás (Android). Lo monta el shell de los módulos con las acciones del
 * destino actual (`quickActionsFor`).
 */
export function QuickActionMenu({ actions, bottom, onAction }: QuickActionMenuProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  // Atrás de Android cierra el menú. En web BackHandler no existe (avisa en la consola) e iOS no
  // tiene botón Atrás: ahí se cierra con el fondo o eligiendo una acción.
  useEffect(() => {
    if (!open || Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setOpen(false);
      return true;
    });
    return () => {
      subscription.remove();
    };
  }, [open]);

  return (
    <View pointerEvents="box-none" style={styles.layer}>
      {open ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('nav.quickActions.close')}
          onPress={() => {
            setOpen(false);
          }}
          style={styles.scrim}
        />
      ) : null}
      <View pointerEvents="box-none" style={styles.anchor(bottom)}>
        {open ? (
          <View style={styles.list} accessibilityRole="menu">
            {/* De abajo hacia arriba: la primera acción queda junto al FAB y entra primero. */}
            {[...actions].reverse().map((action, reversedIndex) => (
              <ActionPill
                key={action.id}
                action={action}
                index={actions.length - 1 - reversedIndex}
                label={t(`nav.quickActions.actions.${action.id}`)}
                onPress={() => {
                  setOpen(false);
                  onAction(action);
                }}
              />
            ))}
          </View>
        ) : null}
        <Fab
          icon={Plus}
          accessibilityLabel={open ? t('nav.quickActions.close') : t('nav.quickActions.open')}
          expanded={open}
          onPress={() => {
            setOpen((value) => !value);
          }}
        />
      </View>
    </View>
  );
}

interface ActionPillProps {
  action: QuickAction;
  index: number;
  label: string;
  onPress: () => void;
}

function ActionPill({ action, index, label, onPress }: ActionPillProps) {
  const enter = useEnter({ index, step: FAN_STEP_MS });
  const blurTarget = useBlurTarget();
  const { animatedStyle, onPressIn, onPressOut } = usePress();
  return (
    <Animated.View style={enter}>
      <Pressable
        accessibilityRole="menuitem"
        accessibilityLabel={label}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={styles.pill}
      >
        <Animated.View style={animatedStyle}>
          <GlassSurface level="chrome" cornerRadius={radius.pill} blurTarget={blurTarget}>
            <View style={styles.pillBody}>
              <Text variant="label">{label}</Text>
              <Icon icon={action.icon} size="nav" tone="primary" />
            </View>
          </GlassSurface>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create((theme) => ({
  layer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: theme.z.fab,
  },
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: theme.colors.scrim,
  },
  anchor: (bottom: number) => ({
    position: 'absolute',
    right: theme.layout.screenGutter,
    bottom: bottom + FAB_MARGIN,
    alignItems: 'flex-end',
    gap: theme.space[3],
  }),
  list: { alignItems: 'flex-end', gap: theme.space[2] },
  pill: { borderRadius: radius.pill, ...focusRing(theme.colors.focus) },
  pillBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[3],
    minHeight: theme.layout.minTouchTarget,
    paddingHorizontal: theme.space[4],
  },
}));
