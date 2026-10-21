import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import type { ModuleId } from '@/shared/config';
import { useTranslation } from '@/shared/i18n';
import {
  BottomSheet,
  Button,
  focusRing,
  GlassSurface,
  ModuleGlyph,
  Text,
  usePress,
  withAlpha,
} from '@/shared/ui';

interface ModuleSwitcherSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Destino actual (o `hub`): su tarjeta lleva el borde de color y la etiqueta "Actual". */
  current: ModuleId | 'hub';
  /** Módulos visibles, en su orden. El Hub va siempre primero. */
  modules: readonly ModuleId[];
  onSelect: (id: ModuleId | 'hub') => void;
  /** Lleva a "Ordenar y ocultar módulos" (configuración). */
  onManage: () => void;
}

/**
 * W02 · ModuleSwitcher en `compact`: hoja con una tarjeta por destino (Hub + módulos visibles). La
 * abre el título del header. Al elegir uno se cierra y navega quien la monta. Desde `medium` la
 * reemplaza el riel (ModuleRail).
 */
export function ModuleSwitcherSheet({
  visible,
  onClose,
  current,
  modules,
  onSelect,
  onManage,
}: ModuleSwitcherSheetProps) {
  const { t } = useTranslation();
  const destinations: readonly (ModuleId | 'hub')[] = ['hub', ...modules];

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      closeLabel={t('common.close')}
      title={t('nav.switcher.title')}
      footer={
        <Button
          variant="ghost"
          icon={SlidersHorizontal}
          label={t('nav.switcher.manage')}
          onPress={onManage}
          fullWidth
        />
      }
    >
      <View style={styles.grid}>
        {destinations.map((id) => (
          <SwitcherCard
            key={id}
            id={id}
            active={id === current}
            onPress={() => {
              onSelect(id);
            }}
          />
        ))}
      </View>
    </BottomSheet>
  );
}

interface SwitcherCardProps {
  id: ModuleId | 'hub';
  active: boolean;
  onPress: () => void;
}

function SwitcherCard({ id, active, onPress }: SwitcherCardProps) {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const { animatedStyle, onPressIn, onPressOut } = usePress();
  const name = t(`modules.${id}`);
  const subtitle = t(`nav.switcher.subtitles.${id}`);
  const accent = id === 'hub' ? theme.colors.primary : theme.modules[id].color;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}. ${subtitle}`}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={styles.cell}
    >
      <Animated.View style={animatedStyle}>
        <GlassSurface
          level="card"
          style={styles.card(active, accent, withAlpha(accent, 0.35), withAlpha(accent, 0.1))}
        >
          <View style={styles.cardTop}>
            <ModuleGlyph id={id} size={40} active={active} />
            {active ? (
              <Text variant="overline" tone="primary">
                {t('nav.switcher.current')}
              </Text>
            ) : null}
          </View>
          <Text variant="titleS" numberOfLines={1}>
            {name}
          </Text>
          {/* Monoespaciada como el dato vivo que mostrará en F9 ("$ 1,2 M este mes"). */}
          <Text variant="caption" tone="muted" numberOfLines={2} style={styles.subtitle}>
            {subtitle}
          </Text>
        </GlassSurface>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[3] },
  cell: { width: '47.5%', flexGrow: 1, ...focusRing(theme.colors.focus) },
  // La tarjeta actual lleva el borde y el brillo del color de su destino (cian en el Hub).
  card: (active: boolean, accent: string, glow: string, tint: string) => ({
    padding: theme.space[3],
    gap: theme.space[1],
    minHeight: 112,
    borderWidth: active ? 1.5 : 0,
    borderColor: active ? accent : 'transparent',
    backgroundColor: active ? tint : 'transparent',
    boxShadow: active ? `0 0 18px ${glow}` : theme.elevation.e2,
  }),
  subtitle: { fontFamily: theme.font.mono400 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
}));
