import { router, useLocalSearchParams, type Href } from 'expo-router';
import Bell from 'lucide-react-native/icons/bell';
import FileText from 'lucide-react-native/icons/file-text';
import Globe from 'lucide-react-native/icons/globe';
import HardDrive from 'lucide-react-native/icons/hard-drive';
import Info from 'lucide-react-native/icons/info';
import LockKeyhole from 'lucide-react-native/icons/lock-keyhole';
import Palette from 'lucide-react-native/icons/palette';
import ScrollText from 'lucide-react-native/icons/scroll-text';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import { useState } from 'react';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { usePreferences } from '@/entities/preference';
import { useCurrentUser } from '@/entities/session';
import { useBiometricMethod, useBiometricSetting } from '@/features/lock';
import { setModuleOrder, setModuleVisible, SortableModuleList } from '@/features/module-settings';
import { appVersion } from '@/shared/config';
import { useLanguage, useTranslation } from '@/shared/i18n';
import {
  Badge,
  ModuleGlyph,
  RingedAvatar,
  ScreenScroll,
  SettingsGroup,
  SettingsRow,
  SettingsSection,
} from '@/shared/ui';
import { ScreenHeader } from '@/widgets/screen-header';

import { LanguageRegionSheet } from './language-region-sheet';

/** Alto de cada fila de módulo: la lista ordenable ubica las filas por posición (GL07). */
const MODULE_ROW_HEIGHT = 64;

const open = (href: Href) => () => {
  router.push(href);
};

/**
 * GLB-09 · Configuración: el centro global. Arriba la fila del perfil con el nivel; GENERAL con el
 * valor actual de cada opción: Apariencia (GLB-10), Idioma y región (la hoja GLB-12, también con
 * `/settings?sheet=language`), Seguridad (GLB-11), Notificaciones (F7) y Datos (F3); MÓDULOS con el
 * asa para reordenarlos (GL07), su interruptor de mostrar u ocultar y la flecha a su configuración
 * (GLB-17); y "Acerca de" con la versión y los textos legales.
 */
export function SettingsPage() {
  const { t } = useTranslation();
  const language = useLanguage();
  const user = useCurrentUser();
  const theme = usePreferences((preferences) => preferences.theme);
  const currency = usePreferences((preferences) => preferences.reportingCurrency);
  const biometric = useBiometricSetting();
  const method = useBiometricMethod(biometric.kind);
  const { sheet } = useLocalSearchParams<{ sheet?: string }>();
  const [languageOpen, setLanguageOpen] = useState(sheet === 'language');
  const showGamification = usePreferences((preferences) => preferences.showGamification);
  const order = usePreferences((preferences) => preferences.moduleOrder);
  const hidden = usePreferences((preferences) => preferences.hiddenModules);
  // TODO(F9): nivel real del módulo de gamificación, como en el Hub y el perfil.
  const level = 1;

  return (
    <View style={styles.page}>
      <ScreenHeader title={t('settings.title')} />
      <ScreenScroll narrow>
        <SettingsGroup>
          <SettingsRow
            leading={<RingedAvatar name={user?.name ?? user?.email ?? '?'} size={40} />}
            title={user?.name ?? user?.email ?? t('profile.noName')}
            subtitle={t('settings.profileRow')}
            {...(showGamification
              ? { trailing: <Badge tone="primary" label={t('settings.levelShort', { level })} /> }
              : {})}
            onPress={open('/profile')}
          />
        </SettingsGroup>

        <SettingsSection title={t('settings.general')}>
          <SettingsRow
            icon={Palette}
            title={t('settings.appearance')}
            value={t(`preferences.theme.${theme}`)}
            onPress={open('/settings/appearance')}
          />
          <SettingsRow
            icon={Globe}
            title={t('settings.language')}
            value={`${t(`preferences.language.${language}`)} · ${currency}`}
            onPress={() => {
              setLanguageOpen(true);
            }}
          />
          <SettingsRow
            icon={LockKeyhole}
            title={t('settings.security')}
            value={biometric.enabled ? method.title : t('settings.securityPin')}
            onPress={open('/settings/security')}
          />
          <SettingsRow
            icon={Bell}
            title={t('settings.notifications')}
            onPress={open('/settings/notifications')}
          />
          <SettingsRow
            icon={HardDrive}
            title={t('settings.data')}
            value={t('settings.dataLocal')}
            onPress={open('/settings/data')}
          />
        </SettingsSection>

        <SettingsSection title={t('settings.modules')}>
          <SortableModuleList
            order={order}
            onReorder={setModuleOrder}
            rowHeight={MODULE_ROW_HEIGHT}
            renderRow={(id, handle) => {
              const name = t(`modules.${id}`);
              return (
                <SettingsRow
                  dragHandle={handle}
                  leading={<ModuleGlyph id={id} size={32} />}
                  title={name}
                  switch={{
                    value: !hidden.includes(id),
                    onValueChange: (visible) => {
                      setModuleVisible(id, visible);
                    },
                  }}
                  chevronLabel={t('settings.moduleSettings', { module: name })}
                  onPress={open({
                    pathname: '/settings/modules/[moduleId]',
                    params: { moduleId: id },
                  })}
                />
              );
            }}
          />
        </SettingsSection>

        <SettingsSection title={t('settings.about')}>
          <SettingsRow icon={Info} title={t('settings.version')} value={appVersion()} />
          <SettingsRow
            icon={FileText}
            title={t('settings.licenses')}
            onPress={open('/settings/licenses')}
          />
          <SettingsRow icon={ScrollText} title={t('legal.terms')} onPress={open('/legal/terms')} />
          <SettingsRow
            icon={ShieldCheck}
            title={t('legal.privacy')}
            onPress={open('/legal/privacy')}
          />
        </SettingsSection>
      </ScreenScroll>

      <LanguageRegionSheet
        visible={languageOpen}
        onClose={() => {
          setLanguageOpen(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create(() => ({
  page: { flex: 1 },
}));
