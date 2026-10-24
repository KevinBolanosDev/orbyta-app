import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { setPreference, usePreferences } from '@/entities/preference';
import { useTranslation } from '@/shared/i18n';
import {
  GlassSurface,
  ScreenScroll,
  SettingsGroup,
  SettingsRow,
  Text,
  useBlurTarget,
  useThemeFade,
} from '@/shared/ui';
import { ScreenHeader } from '@/widgets/screen-header';

import { ThemePicker } from './theme-picker';

type AppearanceSwitch =
  'reduceMotion' | 'reduceTransparency' | 'showGamification' | 'privacyOnOpen';

const SWITCHES = [
  {
    preference: 'reduceMotion',
    title: 'appearance.reduceMotion',
    hint: 'appearance.reduceMotionHint',
  },
  {
    preference: 'reduceTransparency',
    title: 'appearance.reduceTransparency',
    hint: 'appearance.reduceTransparencyHint',
  },
  {
    preference: 'showGamification',
    title: 'appearance.gamification',
    hint: 'appearance.gamificationHint',
  },
  {
    preference: 'privacyOnOpen',
    title: 'appearance.privacyOnOpen',
    hint: 'appearance.privacyOnOpenHint',
  },
] as const satisfies readonly { preference: AppearanceSwitch; title: string; hint: string }[];

/**
 * GLB-10 · Apariencia. Arriba el tema con su vista previa: al elegir otro, la pantalla se funde en
 * 300 ms (sin animación con "reducir movimiento"). Abajo, los interruptores: reducir movimiento y
 * transparencia (apagados siguen al sistema), mostrar gamificación y abrir con los montos ocultos.
 * Todo se aplica al instante.
 */
export function AppearanceSettingsPage() {
  const { t } = useTranslation();
  const blurTarget = useBlurTarget();
  const fade = useThemeFade();
  const theme = usePreferences((preferences) => preferences.theme);

  return (
    <View style={styles.page}>
      <ScreenHeader title={t('appearance.title')} />
      <ScreenScroll narrow>
        <GlassSurface level="card" {...(blurTarget ? { blurTarget } : {})}>
          <View style={styles.themeCard}>
            <Text variant="titleS" accessibilityRole="header">
              {t('appearance.theme')}
            </Text>
            <ThemePicker
              value={theme}
              onChange={(next) => {
                fade(() => {
                  setPreference('theme', next);
                });
              }}
            />
          </View>
        </GlassSurface>

        <SettingsGroup>
          {SWITCHES.map((item) => (
            <PreferenceSwitch key={item.preference} {...item} />
          ))}
        </SettingsGroup>
      </ScreenScroll>
    </View>
  );
}

/** Una fila con su interruptor; lee solo su preferencia. */
function PreferenceSwitch({ preference, title, hint }: (typeof SWITCHES)[number]) {
  const { t } = useTranslation();
  const value = usePreferences((preferences) => preferences[preference]);
  return (
    <SettingsRow
      title={t(title)}
      subtitle={t(hint)}
      switch={{
        value,
        onValueChange: (next) => {
          setPreference(preference, next);
        },
      }}
    />
  );
}

const styles = StyleSheet.create((theme) => ({
  page: { flex: 1 },
  themeCard: { padding: theme.layout.cardPadding, gap: theme.space[4] },
}));
