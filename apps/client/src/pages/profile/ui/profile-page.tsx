import LogOut from 'lucide-react-native/icons/log-out';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { signOut, useCurrentUser } from '@/entities/session';
import { useTranslation } from '@/shared/i18n';
import { Avatar, Button, Card, ScreenScroll, Text } from '@/shared/ui';
import { ScreenHeader } from '@/widgets/screen-header';

/**
 * Perfil PROVISIONAL de F2.4: la cuenta actual y "Cerrar sesión", para poder probar el acceso de
 * punta a punta. F2.6 lo reemplaza por el perfil completo (GLB-15).
 */
export function ProfilePage() {
  const { t } = useTranslation();
  const user = useCurrentUser();
  const name = user?.name ?? t('profile.provisionalName');

  return (
    <View style={styles.page}>
      <ScreenHeader title={t('profile.title')} />
      <ScreenScroll>
        <Card>
          <View style={styles.account}>
            <Avatar name={name} size={56} />
            <View style={styles.texts}>
              <Text variant="titleS">{name}</Text>
              {user ? <Text tone="muted">{user.email}</Text> : null}
            </View>
          </View>
          <Text variant="caption" tone="muted">
            {t('profile.comingSoon')}
          </Text>
        </Card>
        <Button
          variant="secondary"
          icon={LogOut}
          label={t('profile.signOut')}
          onPress={() => {
            void signOut();
          }}
          fullWidth
        />
      </ScreenScroll>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  page: { flex: 1 },
  account: { flexDirection: 'row', alignItems: 'center', gap: theme.space[3] },
  texts: { flex: 1, gap: theme.space[1] },
}));
