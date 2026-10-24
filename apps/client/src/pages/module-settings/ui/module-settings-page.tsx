import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { PositionSheet, setModuleVisible, useModuleSettings } from '@/features/module-settings';
import { MODULE_PHASE, type ModuleId } from '@/shared/config';
import { useTranslation } from '@/shared/i18n';
import {
  ModuleIcon,
  ScreenScroll,
  SettingsGroup,
  SettingsRow,
  SettingsSection,
  Text,
} from '@/shared/ui';
import { ScreenHeader } from '@/widgets/screen-header';

/**
 * GLB-17 · Configuración de un módulo. Arriba su ícono (BR02), su nombre y la ruta. Luego "Mostrar
 * módulo" (ocultarlo conserva los datos), "Posición en el Hub" (abre la lista de posiciones) y
 * "Notificaciones del módulo" (F7). La sección "Opciones de <módulo>" la llena cada módulo en su
 * fase (F4–F8).
 */
export function ModuleSettingsPage({ moduleId }: { moduleId: ModuleId }) {
  const { t } = useTranslation();
  const settings = useModuleSettings(moduleId);
  const [choosingPosition, setChoosingPosition] = useState(false);
  const name = t(`modules.${moduleId}`);

  return (
    <View style={styles.page}>
      {/* El nombre va grande abajo, con su ícono; arriba, de dónde se viene. */}
      <ScreenHeader title={t('settings.title')} />
      <ScreenScroll narrow>
        <View style={styles.identity}>
          <ModuleIcon moduleId={moduleId} size={56} />
          <View style={styles.texts}>
            <Text variant="titleL" accessibilityRole="header" numberOfLines={1}>
              {name}
            </Text>
            <Text variant="numM" tone="muted" numberOfLines={1}>
              {`/settings/modules/${moduleId}`}
            </Text>
          </View>
        </View>

        <SettingsGroup>
          <SettingsRow
            title={t('moduleSettings.show')}
            subtitle={t('moduleSettings.showHint')}
            switch={{
              value: settings.visible,
              onValueChange: (visible) => {
                setModuleVisible(moduleId, visible);
              },
            }}
          />
          <SettingsRow
            title={t('moduleSettings.position')}
            value={t('moduleSettings.positionValue', {
              position: settings.position,
              total: settings.order.length,
            })}
            onPress={() => {
              setChoosingPosition(true);
            }}
          />
          <SettingsRow
            title={t('moduleSettings.notifications')}
            onPress={() => {
              router.push('/settings/notifications');
            }}
          />
        </SettingsGroup>

        <SettingsSection title={t('moduleSettings.options', { module: name })}>
          {/* TODO(F4–F8): opciones propias de cada módulo (GLB-17, "Opciones de Gastos"). */}
          <View style={styles.empty}>
            <Text tone="muted">
              {t('moduleSettings.optionsEmpty', { module: name, phase: MODULE_PHASE[moduleId] })}
            </Text>
          </View>
        </SettingsSection>
      </ScreenScroll>

      <PositionSheet
        visible={choosingPosition}
        onClose={() => {
          setChoosingPosition(false);
        }}
        moduleId={moduleId}
        order={settings.order}
      />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  page: { flex: 1 },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[3],
  },
  texts: { flex: 1, gap: theme.space[1] },
  empty: { paddingVertical: theme.space[4] },
}));
