import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { usePreferences } from '@/entities/preference';
import { useCurrentUser } from '@/entities/session';
import { useNumberLocale, useTranslation } from '@/shared/i18n';
import { Card, LevelBadge, levelFromXp, RingedAvatar, Text, XPBar } from '@/shared/ui';

/**
 * GL06 · ProfileHeader (GLB-15): avatar con anillo, nombre y correo; debajo, el nivel con su rango y
 * la barra de experiencia. Nivel y XP se ocultan si "Mostrar gamificación" está apagado. La foto
 * llega en B2 (`TODO(B2)`): por ahora, las iniciales.
 */
export function ProfileHeader() {
  const { t } = useTranslation();
  const locale = useNumberLocale();
  const user = useCurrentUser();
  const showGamification = usePreferences((preferences) => preferences.showGamification);

  // TODO(F9): XP real del módulo de gamificación (§5.1); hasta entonces, nivel 1 sin XP.
  const progress = levelFromXp(0);
  const tier = t(`gamification.tiers.${progress.tier}`);
  const name = user?.name ?? t('profile.noName');

  return (
    <Card hero>
      <View style={styles.identity}>
        <RingedAvatar name={user?.name ?? user?.email ?? name} size={88} />
        <Text variant="titleM" accessibilityRole="header" style={styles.center}>
          {name}
        </Text>
        {user ? (
          <Text tone="muted" style={styles.center}>
            {user.email}
          </Text>
        ) : null}
      </View>
      {showGamification ? (
        <View style={styles.level}>
          <View style={styles.tier}>
            <LevelBadge
              level={progress.level}
              size="s"
              accessibilityLabel={t('profile.level', { level: progress.level, tier })}
            />
            <Text variant="titleS">{tier}</Text>
          </View>
          <XPBar
            current={progress.current}
            goal={progress.goal}
            level={progress.level}
            locale={locale}
            accessibilityLabel={t('profile.xpLabel', { level: progress.level })}
          />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create((theme) => ({
  identity: {
    alignItems: 'center',
    gap: theme.space[2],
  },
  center: {
    textAlign: 'center',
  },
  level: {
    gap: theme.space[2],
    marginTop: theme.space[4],
  },
  tier: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[2],
  },
}));
