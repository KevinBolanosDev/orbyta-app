import ArrowRight from 'lucide-react-native/icons/arrow-right';
import { useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';

import { usePreferences, useVisibleModules } from '@/entities/preference';
import { useCurrentUser } from '@/entities/session';
import type { ModuleId } from '@/shared/config';
import { useLanguage, useNumberLocale, useTimeZone, useTranslation } from '@/shared/i18n';
import { useSwitchModule } from '@/shared/lib';
import {
  Button,
  Card,
  LevelBadge,
  ModuleGlyph,
  ProgressRing,
  ScreenScroll,
  StreakCounter,
  Text,
  useEnter,
} from '@/shared/ui';

import { formatHubDate } from '../lib/format-hub-date';

/**
 * Hub (GLB-07), esqueleto de F2.3. De arriba hacia abajo: fecha y saludo con nivel y racha, la
 * tarjeta héroe de patrimonio neto, "Hoy" (agenda y hábitos) y una tarjeta por módulo visible.
 * Todo en estado vacío: los datos llegan en F9 (patrimonio, hábitos, agenda) y la gamificación en F9.
 * Nivel y racha se ocultan si "Mostrar gamificación" está apagado.
 */
export function HubPage() {
  const switchModule = useSwitchModule();
  const modules = useVisibleModules();

  return (
    <ScreenScroll>
      <Greeting />
      <NetWorthCard
        onOpenWealth={() => {
          switchModule('wealth');
        }}
      />
      <TodayCard />
      <View style={styles.grid}>
        {modules.map((id, index) => (
          <ModuleCard
            key={id}
            id={id}
            enterIndex={3 + index}
            onPress={() => {
              switchModule(id);
            }}
          />
        ))}
      </View>
    </ScreenScroll>
  );
}

/** "Valentina Ríos" → "Valentina": el saludo usa solo el primer nombre (GLB-07). */
function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

function Greeting() {
  const { t } = useTranslation();
  const language = useLanguage();
  const locale = useNumberLocale();
  const timeZone = useTimeZone();
  const user = useCurrentUser();
  const showGamification = usePreferences((preferences) => preferences.showGamification);
  const enter = useEnter({ index: 0 });
  // La fecha se toma una vez al montar; leer la hora durante el render lo haría impuro.
  const [now] = useState(() => new Date());

  // TODO(F9): nivel y racha reales del módulo de gamificación (XP por acción, §5.1).
  const level = 1;
  const streak = 0;

  return (
    <Animated.View style={[styles.greeting, enter]}>
      <View style={styles.greetingText}>
        <Text variant="caption" tone="muted">
          {formatHubDate(now, language, timeZone)}
        </Text>
        <Text variant="titleL" accessibilityRole="header" numberOfLines={1}>
          {user?.name ? t('hub.greeting', { name: firstName(user.name) }) : t('hub.greetingNoName')}
        </Text>
      </View>
      {showGamification ? (
        <View style={styles.badges}>
          <StreakCounter
            days={streak}
            unit={t('hub.streak.unit')}
            locale={locale}
            accessibilityLabel={t('hub.streak.label', { count: streak })}
          />
          <LevelBadge level={level} size="s" accessibilityLabel={t('hub.level', { level })} />
        </View>
      ) : null}
    </Animated.View>
  );
}

function NetWorthCard({ onOpenWealth }: { onOpenWealth: () => void }) {
  const { t } = useTranslation();
  return (
    <Card hero enterIndex={1}>
      <Text variant="overline" tone="muted">
        {t('hub.netWorth.title')}
      </Text>
      {/* Sin activos todavía: una raya, no un "$ 0" que parezca un dato real. */}
      <Text variant="displayL" accessibilityElementsHidden importantForAccessibility="no">
        —
      </Text>
      <Text tone="muted">{t('hub.netWorth.empty')}</Text>
      <Button
        variant="ghost"
        size="s"
        icon={ArrowRight}
        label={t('hub.netWorth.action')}
        onPress={onOpenWealth}
        style={styles.start}
      />
    </Card>
  );
}

function TodayCard() {
  const { t } = useTranslation();
  // TODO(F7/F8): eventos de la agenda (AC03) y hábitos del día (HC09).
  const { done, total }: { done: number; total: number } = { done: 0, total: 0 };
  return (
    <Card enterIndex={2}>
      <View style={styles.today}>
        <ProgressRing
          value={total === 0 ? 0 : done / total}
          size={56}
          strokeWidth={5}
          accessibilityLabel={t('hub.today.progress', { done, total })}
        >
          <Text variant="label">{`${String(done)}/${String(total)}`}</Text>
        </ProgressRing>
        <View style={styles.todayText}>
          <View style={styles.todayHeader}>
            <Text variant="titleS" accessibilityRole="header">
              {t('hub.today.title')}
            </Text>
            <Text variant="caption" tone="muted">
              {t('hub.today.progress', { done, total })}
            </Text>
          </View>
          <Text tone="muted">{t('hub.today.empty')}</Text>
        </View>
      </View>
    </Card>
  );
}

interface ModuleCardProps {
  id: ModuleId;
  enterIndex: number;
  onPress: () => void;
}

/** GL05 en esqueleto: ícono BR02, nombre y descripción; el dato vivo y la sparkline llegan en F9. */
function ModuleCard({ id, enterIndex, onPress }: ModuleCardProps) {
  const { t } = useTranslation();
  const name = t(`modules.${id}`);
  return (
    <View style={styles.cell}>
      <Card
        enterIndex={enterIndex}
        onPress={onPress}
        accessibilityLabel={t('hub.openModule', { module: name })}
      >
        <View style={styles.moduleRow}>
          <ModuleGlyph id={id} size={36} />
          <View style={styles.moduleText}>
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {name}
            </Text>
            <Text variant="caption" numberOfLines={1} style={styles.mono}>
              {t(`nav.switcher.subtitles.${id}`)}
            </Text>
          </View>
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  greeting: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: theme.space[3],
  },
  greetingText: { flexShrink: 1, gap: theme.space[1] },
  badges: { flexDirection: 'row', alignItems: 'center', gap: theme.space[2] },
  start: { alignSelf: 'flex-start' },
  today: { flexDirection: 'row', alignItems: 'center', gap: theme.space[4] },
  todayText: { flex: 1, gap: theme.space[1] },
  todayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: theme.space[2],
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.layout.cardGap },
  cell: { width: '47%', flexGrow: 1 },
  moduleRow: { flexDirection: 'row', alignItems: 'center', gap: theme.space[3] },
  moduleText: { flex: 1, gap: theme.space[1] },
  mono: { fontFamily: theme.font.mono500 },
}));
