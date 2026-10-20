import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { MODULE_PHASE, tabLabelKey, type ModuleId, type ModuleTabId } from '@/shared/config';
import { useTranslation } from '@/shared/i18n';
import { ModuleGlyph, ScreenScroll, Text } from '@/shared/ui';

interface ModulePlaceholderPageProps<Id extends ModuleId> {
  moduleId: Id;
  tab: ModuleTabId<Id>;
}

/**
 * Pantalla provisional de cada pestaña de cada módulo: muestra qué módulo y qué pestaña es y en qué
 * fase se construye. Permite navegar todo el esqueleto de F2 (módulos, pestañas, estado conservado,
 * deep links). Las fases F4–F8 reemplazan cada ruta por su página real.
 */
export function ModulePlaceholderPage<Id extends ModuleId>({
  moduleId,
  tab,
}: ModulePlaceholderPageProps<Id>) {
  const { t } = useTranslation();
  const moduleName = t(`modules.${moduleId}`);
  const tabName = t(tabLabelKey(moduleId, tab));

  return (
    <ScreenScroll>
      <View style={styles.block}>
        <ModuleGlyph id={moduleId} size={64} active />
        <Text variant="titleL" accessibilityRole="header" style={styles.center}>
          {t('modulePlaceholder.title', { module: moduleName, tab: tabName })}
        </Text>
        <Text tone="muted" style={styles.center}>
          {t('modulePlaceholder.message', { phase: MODULE_PHASE[moduleId] })}
        </Text>
      </View>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create((theme) => ({
  block: { alignItems: 'center', gap: theme.space[3], paddingVertical: theme.space[8] },
  center: { textAlign: 'center' },
}));
