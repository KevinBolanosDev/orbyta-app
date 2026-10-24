import { router } from 'expo-router';
import Link2 from 'lucide-react-native/icons/link-2';
import LogOut from 'lucide-react-native/icons/log-out';
import Mail from 'lucide-react-native/icons/mail';
import Settings from 'lucide-react-native/icons/settings';
import UserRound from 'lucide-react-native/icons/user-round';
import { useState } from 'react';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { usePreferences } from '@/entities/preference';
import { signOut, useCurrentUser } from '@/entities/session';
import { EditNameSheet } from '@/features/auth';
import { useTranslation } from '@/shared/i18n';
import {
  Badge,
  Card,
  Dialog,
  IconButton,
  ScreenScroll,
  SectionHeader,
  SettingsGroup,
  SettingsRow,
  Text,
} from '@/shared/ui';
import { ProfileHeader } from '@/widgets/profile-header';
import { ScreenHeader } from '@/widgets/screen-header';

/**
 * GLB-15 · Perfil. Arriba GL06 (avatar, nombre, correo, nivel y XP); "Tu progreso" queda para F9;
 * luego la cuenta: nombre (se cambia en una hoja), "Correo y contraseña", Google y "Cerrar sesión"
 * con confirmación. El engranaje abre la configuración (GLB-09).
 */
export function ProfilePage() {
  const { t } = useTranslation();
  const user = useCurrentUser();
  const showGamification = usePreferences((preferences) => preferences.showGamification);
  const [editingName, setEditingName] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const google = user?.providers.includes('google') ?? false;

  return (
    <View style={styles.page}>
      <ScreenHeader
        title={t('profile.title')}
        action={
          <IconButton
            icon={Settings}
            accessibilityLabel={t('profile.openSettings')}
            onPress={() => {
              router.push('/settings');
            }}
          />
        }
      />
      <ScreenScroll narrow>
        <ProfileHeader />

        {showGamification ? (
          <View style={styles.section}>
            <SectionHeader title={t('profile.progress.title')} />
            {/* TODO(F9): progreso por módulo (rachas, logros) y "Ver logros" (GLB-16). */}
            <Card>
              <Text tone="muted">{t('profile.progress.empty')}</Text>
            </Card>
          </View>
        ) : null}

        <SettingsGroup>
          <SettingsRow
            icon={UserRound}
            title={t('profile.account.name')}
            value={user?.name ?? t('profile.noName')}
            onPress={() => {
              setEditingName(true);
            }}
          />
          <SettingsRow
            icon={Mail}
            title={t('profile.account.security')}
            onPress={() => {
              router.push('/profile/security');
            }}
          />
          <SettingsRow
            icon={Link2}
            title={t('profile.account.google')}
            {...(google
              ? { trailing: <Badge tone="gain" label={t('profile.account.connected')} /> }
              : { value: t('profile.account.notConnected') })}
          />
        </SettingsGroup>

        <SettingsGroup>
          <SettingsRow
            icon={LogOut}
            title={t('profile.signOut')}
            tone="danger"
            onPress={() => {
              setConfirmSignOut(true);
            }}
          />
        </SettingsGroup>
      </ScreenScroll>

      <EditNameSheet
        visible={editingName}
        onClose={() => {
          setEditingName(false);
        }}
      />
      <Dialog
        visible={confirmSignOut}
        title={t('profile.signOutTitle')}
        message={t('profile.signOutMessage')}
        confirmLabel={t('profile.signOut')}
        cancelLabel={t('profile.cancel')}
        onConfirm={() => {
          setConfirmSignOut(false);
          void signOut();
        }}
        onCancel={() => {
          setConfirmSignOut(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  page: { flex: 1 },
  section: { gap: theme.space[2] },
}));
