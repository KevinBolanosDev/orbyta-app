import { Pressable, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { useTranslation } from '@/shared/i18n';
import { focusRing, Text, themes, type ThemeName, type ThemePreference } from '@/shared/ui';

/** En el orden del wireframe de GLB-10. */
const OPTIONS = ['system', 'dark', 'light'] as const satisfies readonly ThemePreference[];

interface ThemePickerProps {
  value: ThemePreference;
  onChange: (value: ThemePreference) => void;
}

/**
 * P12 de GLB-10: Sistema / Oscuro / Claro, cada uno con una vista previa pintada con los colores de
 * su tema (Sistema, mitad y mitad). Se comporta como un grupo de radios.
 */
export function ThemePicker({ value, onChange }: ThemePickerProps) {
  const { t } = useTranslation();
  return (
    <View
      style={styles.row}
      accessibilityRole="radiogroup"
      accessibilityLabel={t('appearance.theme')}
    >
      {OPTIONS.map((option) => {
        const selected = option === value;
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityLabel={t(`preferences.theme.${option}`)}
            accessibilityState={{ selected, checked: selected }}
            onPress={() => {
              if (!selected) onChange(option);
            }}
            style={({ pressed }) => [styles.option, styles.focus, pressed && styles.pressed]}
          >
            <View style={styles.frame(selected)}>
              {option === 'system' ? (
                <View style={styles.split}>
                  <Preview scheme="dark" />
                  <Preview scheme="light" />
                </View>
              ) : (
                <Preview scheme={option} />
              )}
            </View>
            <Text variant="label" tone={selected ? 'primary' : 'muted'}>
              {t(`preferences.theme.${option}`)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Pantalla en miniatura: fondo, dos tarjetas de vidrio y un orbe de la aurora. */
function Preview({ scheme }: { scheme: ThemeName }) {
  const palette = themes[scheme];
  return (
    <View style={[styles.preview, { backgroundColor: palette.colors.bg }]}>
      <View style={[styles.orb, { backgroundColor: palette.colors.orb2 }]} />
      <View
        style={[
          styles.bar,
          { backgroundColor: palette.glass.card.fill, borderColor: palette.glass.card.border },
        ]}
      />
      <View style={[styles.line, { backgroundColor: palette.colors.inkSubtle }]} />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: 'row',
    gap: theme.space[3],
  },
  option: {
    flex: 1,
    alignItems: 'center',
    gap: theme.space[2],
    borderRadius: theme.radius.m,
  },
  focus: focusRing(theme.colors.focus),
  pressed: { opacity: 0.8 },
  frame: (selected: boolean) => ({
    width: '100%',
    aspectRatio: 0.95,
    borderRadius: theme.radius.m,
    borderWidth: 2,
    borderColor: selected ? theme.colors.primary : theme.glass.card.border,
    overflow: 'hidden',
  }),
  split: { flex: 1, flexDirection: 'row' },
  preview: {
    flex: 1,
    padding: theme.space[2],
    gap: theme.space[2],
    overflow: 'hidden',
  },
  orb: {
    position: 'absolute',
    width: '90%',
    aspectRatio: 1,
    borderRadius: theme.radius.pill,
    right: '-35%',
    bottom: '-45%',
  },
  bar: {
    height: 18,
    borderRadius: theme.radius.xs,
    borderWidth: 1,
  },
  line: {
    height: 6,
    width: '60%',
    borderRadius: theme.radius.pill,
    opacity: 0.6,
  },
}));
