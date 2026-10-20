import type { LucideIcon } from 'lucide-react-native';
import type { ComponentRef, Ref } from 'react';
import { Pressable, type GestureResponderEvent, type ViewProps } from 'react-native';
import Animated from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { focusRing, GlassSurface, Icon, radius, Text, useBlurTarget, usePress } from '@/shared/ui';

/** Alto de la barra flotante en `compact` y `medium` (el Hub y las pantallas lo suman a su relleno). */
export const TAB_BAR_HEIGHT = 64;
/** Separación de la barra con el borde inferior y los costados (§6.1). */
export const TAB_BAR_MARGIN = 12;

export type TabBarLayout = 'bar' | 'sidebar';

interface ModuleTabBarSurfaceProps extends ViewProps {
  /** `bar`: píldora flotante abajo · `sidebar`: columna a la izquierda del contenido (`expanded`). */
  layout: TabBarLayout;
  /** Nombre accesible de la lista de pestañas. */
  label: string;
}

/**
 * Contenedor de vidrio (`chrome`) de las pestañas del módulo. Es el hijo directo de `TabList asChild`
 * (los `TabTrigger` deben ser hijos suyos para que Expo Router los encuentre), por eso reenvía el
 * `style` y las demás props que `TabList` le inyecta.
 */
export function ModuleTabBarSurface({
  layout,
  label,
  style,
  children,
  ...rest
}: ModuleTabBarSurfaceProps) {
  const blurTarget = useBlurTarget();
  return (
    <GlassSurface
      level="chrome"
      cornerRadius={layout === 'bar' ? radius.pill : radius.xl}
      blurTarget={blurTarget}
      accessibilityRole="tablist"
      accessibilityLabel={label}
      {...rest}
      style={[styles.surface(layout), style]}
    >
      {children}
    </GlassSurface>
  );
}

interface ModuleTabItemProps {
  label: string;
  icon: LucideIcon;
  layout: TabBarLayout;
  /** Acción central de la barra (Escanear en Gastos): siempre se ve resaltada. */
  central?: boolean;
  // Las inyecta `TabTrigger asChild`.
  isFocused?: boolean;
  onPress?: (event: GestureResponderEvent) => void;
  onLongPress?: (event: GestureResponderEvent) => void;
  ref?: Ref<ComponentRef<typeof Pressable>>;
}

/**
 * Una pestaña de W03. La activa es una pastilla `primary` con glow y su nombre; las demás, solo el
 * ícono. En `sidebar` todas muestran su nombre. El color del módulo es identidad, no acción: la
 * pastilla activa siempre usa `primary` (§11.6).
 */
export function ModuleTabItem({
  label,
  icon,
  layout,
  central = false,
  isFocused = false,
  onPress,
  onLongPress,
  ref,
}: ModuleTabItemProps) {
  const { theme } = useUnistyles();
  const { animatedStyle, onPressIn, onPressOut } = usePress();
  const showLabel = isFocused || layout === 'sidebar';
  const textColor = isFocused ? theme.colors.onPrimary : theme.colors.ink;
  const iconColor = isFocused
    ? theme.colors.onPrimary
    : central
      ? theme.colors.primary
      : theme.colors.inkMuted;

  return (
    <Pressable
      ref={ref}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={styles.item(layout, isFocused)}
    >
      <Animated.View style={[styles.itemBody(layout, isFocused, central), animatedStyle]}>
        <Icon icon={icon} size="nav" color={iconColor} />
        {showLabel ? (
          <Text variant="label" numberOfLines={1} style={{ color: textColor }}>
            {label}
          </Text>
        ) : null}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  surface: (layout: TabBarLayout) =>
    layout === 'bar'
      ? {
          position: 'absolute',
          bottom: rt.insets.bottom + TAB_BAR_MARGIN,
          alignSelf: 'center',
          width: '92%',
          maxWidth: 440,
          height: TAB_BAR_HEIGHT,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-around',
          paddingHorizontal: theme.space[2],
          zIndex: theme.z.tabbar,
        }
      : {
          width: 220,
          alignSelf: 'flex-start',
          marginStart: theme.space[3],
          marginBottom: theme.space[3],
          padding: theme.space[2],
          gap: theme.space[1],
        },
  item: (layout: TabBarLayout, focused: boolean) => ({
    flex: layout === 'bar' && focused ? 2 : layout === 'bar' ? 1 : undefined,
    borderRadius: radius.pill,
    ...focusRing(theme.colors.focus),
  }),
  itemBody: (layout: TabBarLayout, focused: boolean, central: boolean) => ({
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: layout === 'bar' ? 'center' : 'flex-start',
    gap: theme.space[2],
    minHeight: 48,
    paddingHorizontal: theme.space[3],
    borderRadius: radius.pill,
    backgroundColor: focused ? theme.colors.primary : 'transparent',
    boxShadow: focused ? `0 0 16px ${theme.colors.glow}` : undefined,
    borderWidth: central && !focused ? 1.5 : 0,
    borderColor: central && !focused ? theme.colors.primary : 'transparent',
  }),
}));
