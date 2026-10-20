import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import type { ModuleId } from '@/shared/config';
import { useTranslation } from '@/shared/i18n';
import {
  focusRing,
  GlassSurface,
  ModuleGlyph,
  radius,
  Text,
  useBlurTarget,
  usePress,
} from '@/shared/ui';

interface ModuleRailProps {
  current: ModuleId | 'hub';
  modules: readonly ModuleId[];
  onSelect: (id: ModuleId | 'hub') => void;
  /** `expanded` suma el nombre junto al ícono; en `medium` el riel es solo de íconos. */
  labels: boolean;
}

/**
 * W02 · ModuleSwitcher desde `medium`: riel vertical fijo a la izquierda con el Hub y los módulos
 * visibles, siempre a la vista. Es vidrio `chrome`; el módulo actual lleva el halo de M22.
 */
export function ModuleRail({ current, modules, onSelect, labels }: ModuleRailProps) {
  const { t } = useTranslation();
  const blurTarget = useBlurTarget();
  const destinations: readonly (ModuleId | 'hub')[] = ['hub', ...modules];

  return (
    <View style={styles.wrap} accessibilityLabel={t('nav.switcher.rail')} accessibilityRole="menu">
      <GlassSurface level="chrome" cornerRadius={radius.xl} blurTarget={blurTarget}>
        <View style={styles.list(labels)}>
          {destinations.map((id) => (
            <RailItem
              key={id}
              id={id}
              active={id === current}
              label={t(`modules.${id}`)}
              showLabel={labels}
              onPress={() => {
                onSelect(id);
              }}
            />
          ))}
        </View>
      </GlassSurface>
    </View>
  );
}

interface RailItemProps {
  id: ModuleId | 'hub';
  active: boolean;
  label: string;
  showLabel: boolean;
  onPress: () => void;
}

function RailItem({ id, active, label, showLabel, onPress }: RailItemProps) {
  const { theme } = useUnistyles();
  const { animatedStyle, onPressIn, onPressOut } = usePress();
  return (
    <Pressable
      accessibilityRole="menuitem"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={styles.item}
    >
      <Animated.View style={[styles.itemBody(active, theme.colors.primary), animatedStyle]}>
        <ModuleGlyph id={id} size={40} active={active} />
        {showLabel ? (
          <Text variant="label" numberOfLines={1} style={styles.label}>
            {label}
          </Text>
        ) : null}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  wrap: {
    paddingTop: rt.insets.top + theme.space[2],
    paddingBottom: rt.insets.bottom + theme.space[2],
    paddingStart: theme.space[3],
  },
  list: (labels: boolean) => ({
    gap: theme.space[1],
    padding: theme.space[2],
    width: labels ? 200 : undefined,
  }),
  item: { ...focusRing(theme.colors.focus), borderRadius: radius.l },
  itemBody: (active: boolean, accent: string) => ({
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[3],
    minHeight: 48,
    padding: theme.space[1],
    borderRadius: radius.l,
    borderWidth: 1,
    borderColor: active ? accent : 'transparent',
  }),
  label: { flexShrink: 1 },
}));
