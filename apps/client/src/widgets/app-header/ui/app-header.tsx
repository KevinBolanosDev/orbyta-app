import { router } from 'expo-router';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import Search from 'lucide-react-native/icons/search';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { toggleAmountsHidden, useAmountsHidden } from '@/entities/preference';
import type { ModuleId } from '@/shared/config';
import { useTranslation } from '@/shared/i18n';
import {
  Avatar,
  focusRing,
  GlassSurface,
  Icon,
  IconButton,
  ModuleGlyph,
  radius,
  Text,
  useBlurTarget,
  useHeaderScroll,
  usePress,
} from '@/shared/ui';

/** Px de scroll en los que el header pasa de su alto completo al compacto. */
const COMPACT_AFTER = 48;

interface AppHeaderProps {
  /** Módulo actual o `hub`: decide el símbolo y el título de la izquierda. */
  current: ModuleId | 'hub';
  /** Nombre de la cuenta: da las iniciales del avatar. */
  userName: string;
  /**
   * Abre el conmutador de módulos (la hoja). Solo en `compact`: desde `medium` el riel ya lo muestra
   * y el título deja de ser un botón.
   */
  onOpenSwitcher?: () => void;
}

/**
 * W01 · AppHeader: arriba de cada pantalla de módulo. A la izquierda, el módulo actual (logo en el
 * Hub, su ícono en los demás) y su nombre, que abre el conmutador; a la derecha, buscar, modo
 * privado (ojo) y el avatar, que abre el perfil. Es vidrio `chrome`. Se encoge al hacer scroll
 * (§7.4): pierde relleno arriba y abajo, en el hilo de UI y siguiendo al dedo; los botones conservan
 * sus 44 px.
 */
export function AppHeader({ current, userName, onOpenSwitcher }: AppHeaderProps) {
  const { t } = useTranslation();
  const blurTarget = useBlurTarget();
  const hidden = useAmountsHidden();
  const title = t(`modules.${current}`);
  const compactStyle = useCompactOnScroll();

  const content = (
    <>
      <ModuleGlyph id={current} size={32} active />
      <Text variant="titleS" numberOfLines={1} style={styles.title}>
        {title}
      </Text>
      {onOpenSwitcher ? <Icon icon={ChevronDown} size="inline" tone="muted" /> : null}
    </>
  );

  return (
    <Animated.View style={[styles.header, compactStyle]}>
      {onOpenSwitcher ? (
        <TitleButton
          label={t('nav.switcher.open', { module: title })}
          onPress={onOpenSwitcher}
          blurTarget={blurTarget}
        >
          {content}
        </TitleButton>
      ) : (
        <GlassSurface level="chrome" cornerRadius={radius.pill} blurTarget={blurTarget}>
          <View style={styles.titleBody}>{content}</View>
        </GlassSurface>
      )}
      <View style={styles.actions}>
        <IconButton
          icon={Search}
          accessibilityLabel={t('nav.header.search')}
          onPress={() => {
            router.push('/search');
          }}
        />
        <IconButton
          icon={hidden ? EyeOff : Eye}
          accessibilityLabel={hidden ? t('amount.show') : t('amount.hide')}
          selected={hidden}
          onPress={toggleAmountsHidden}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('nav.header.profile', { name: userName })}
          onPress={() => {
            router.push('/profile');
          }}
          style={styles.avatar}
        >
          <Avatar name={userName} size={40} />
        </Pressable>
      </View>
    </Animated.View>
  );
}

/** Relleno vertical según el scroll de la pantalla al frente: completo arriba, compacto tras 48 px. */
function useCompactOnScroll() {
  const scroll = useHeaderScroll();
  const insets = useSafeAreaInsets();
  const { theme } = useUnistyles();
  const full = theme.space[2];
  const compact = theme.space[1];
  return useAnimatedStyle(() => {
    const progress = interpolate(
      scroll?.get() ?? 0,
      [0, COMPACT_AFTER],
      [0, 1],
      Extrapolation.CLAMP,
    );
    return {
      paddingTop: insets.top + full - (full - compact) * progress,
      paddingBottom: full - (full - compact) * progress,
    };
  });
}

interface TitleButtonProps {
  label: string;
  onPress: () => void;
  blurTarget: ReturnType<typeof useBlurTarget>;
  children: ReactNode;
}

/** Píldora de vidrio presionable (M02) con el módulo actual. */
function TitleButton({ label, onPress, blurTarget, children }: TitleButtonProps) {
  const { animatedStyle, onPressIn, onPressOut } = usePress();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={styles.pressable}
    >
      <Animated.View style={animatedStyle}>
        <GlassSurface level="chrome" cornerRadius={radius.pill} blurTarget={blurTarget}>
          <View style={styles.titleBody}>{children}</View>
        </GlassSurface>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space[3],
    paddingHorizontal: theme.layout.screenGutter,
    zIndex: theme.z.sticky,
  },
  pressable: { flexShrink: 1, ...focusRing(theme.colors.focus) },
  titleBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[2],
    minHeight: theme.layout.minTouchTarget,
    paddingHorizontal: theme.space[3],
  },
  title: { flexShrink: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: theme.space[2] },
  avatar: {
    width: theme.layout.minTouchTarget,
    height: theme.layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    ...focusRing(theme.colors.focus),
  },
}));
