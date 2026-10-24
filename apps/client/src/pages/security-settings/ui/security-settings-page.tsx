import { router } from 'expo-router';
import FingerprintPattern from 'lucide-react-native/icons/fingerprint-pattern';
import Laptop from 'lucide-react-native/icons/laptop';
import LogOut from 'lucide-react-native/icons/log-out';
import RectangleEllipsis from 'lucide-react-native/icons/rectangle-ellipsis';
import Smartphone from 'lucide-react-native/icons/smartphone';
import Tablet from 'lucide-react-native/icons/tablet';
import Timer from 'lucide-react-native/icons/timer';
import { useState } from 'react';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { usePreferences } from '@/entities/preference';
import { useBiometricMethod, useBiometricSetting } from '@/features/lock';
import { useTranslation } from '@/shared/i18n';
import { thisDevice, type DeviceKind, type ThisDevice } from '@/shared/lib';
import {
  Badge,
  ScreenScroll,
  SettingsRow,
  SettingsSection,
  useToast,
  type IconComponent,
} from '@/shared/ui';
import { ScreenHeader } from '@/widgets/screen-header';

import { AutoLockSheet, useAutoLockLabel } from './auto-lock-sheet';

const DEVICE_ICONS: Record<DeviceKind, IconComponent> = {
  phone: Smartphone,
  tablet: Tablet,
  desktop: Laptop,
};

// El equipo no cambia mientras la app está abierta.
const DEVICE: ThisDevice = thisDevice();

/**
 * GLB-11 · Seguridad. DESBLOQUEO: la biometría del equipo (activarla pide identificarse una vez; si
 * falla, el bloqueo pide el PIN), "Cambiar PIN" y el bloqueo automático. SESIONES: este equipo;
 * cerrar la sesión en los demás llega con la cuenta en la nube (B1). Sin biometría (la web, o un
 * equipo sin huella registrada), la fila queda apagada.
 */
export function SecuritySettingsPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const biometric = useBiometricSetting();
  const method = useBiometricMethod(biometric.kind);
  const autoLock = usePreferences((preferences) => preferences.autoLockMinutes);
  const autoLockLabel = useAutoLockLabel();
  const [choosingAutoLock, setChoosingAutoLock] = useState(false);
  const [asking, setAsking] = useState(false);

  const deviceName =
    DEVICE.browser && DEVICE.os
      ? t('security.browserOn', { browser: DEVICE.browser, os: DEVICE.os })
      : (DEVICE.model ?? DEVICE.browser ?? DEVICE.os ?? t('security.thisDevice'));

  return (
    <View style={styles.page}>
      <ScreenHeader title={t('security.title')} />
      <ScreenScroll narrow>
        <SettingsSection title={t('security.unlock')}>
          {biometric.available ? (
            <SettingsRow
              icon={method.icon}
              title={method.title}
              subtitle={t('security.biometricHint')}
              switch={{
                value: biometric.enabled,
                disabled: asking,
                onValueChange: (next) => {
                  setAsking(true);
                  void biometric.setEnabled(next).then((ok) => {
                    setAsking(false);
                    if (!ok) {
                      toast.show({
                        tone: 'error',
                        message: t('security.biometricFailed', { method: method.name }),
                      });
                    }
                  });
                },
              }}
            />
          ) : (
            <SettingsRow
              icon={FingerprintPattern}
              title={t('security.biometricNone')}
              subtitle={t('security.biometricNoneHint')}
              switch={{ value: false, disabled: true, onValueChange: () => undefined }}
            />
          )}
          <SettingsRow
            icon={RectangleEllipsis}
            title={t('security.changePin')}
            onPress={() => {
              router.push('/settings/security/pin');
            }}
          />
          <SettingsRow
            icon={Timer}
            title={t('security.autoLock')}
            value={autoLockLabel(autoLock)}
            onPress={() => {
              setChoosingAutoLock(true);
            }}
          />
        </SettingsSection>

        <SettingsSection title={t('security.sessions')}>
          <SettingsRow
            icon={DEVICE_ICONS[DEVICE.kind]}
            title={deviceName}
            subtitle={t('security.activeNow')}
            trailing={<Badge tone="primary" label={t('security.thisDevice')} />}
          />
          {/* TODO(B1): cerrar la sesión en los demás equipos, con las sesiones de la nube. */}
          <SettingsRow
            icon={LogOut}
            tone="danger"
            title={t('security.signOutAll')}
            subtitle={t('security.signOutAllLater')}
            disabled
          />
        </SettingsSection>
      </ScreenScroll>

      <AutoLockSheet
        visible={choosingAutoLock}
        onClose={() => {
          setChoosingAutoLock(false);
        }}
        value={autoLock}
      />
    </View>
  );
}

const styles = StyleSheet.create(() => ({
  page: { flex: 1 },
}));
