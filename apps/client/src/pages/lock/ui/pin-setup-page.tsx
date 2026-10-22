import { ScrollView } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { signOut } from '@/entities/session';
import { finishPinSetup, PinSetup } from '@/features/lock';
import { useTranslation } from '@/shared/i18n';
import { Button, CoverScreen } from '@/shared/ui';

/**
 * Crear PIN tras el primer inicio de sesión en este dispositivo (F2.5). Tapa la app hasta que el
 * PIN quede guardado. "Cerrar sesión" deja salir sin crearlo.
 */
export function PinSetupPage() {
  const { t } = useTranslation();
  return (
    <CoverScreen intensity="dimmed">
      <ScrollView contentContainerStyle={styles.content} bounces={false}>
        <PinSetup onDone={finishPinSetup} />
        <Button
          variant="ghost"
          size="s"
          label={t('lock.setup.signOut')}
          onPress={() => {
            void signOut();
          }}
          style={styles.signOut}
        />
      </ScrollView>
    </CoverScreen>
  );
}

const styles = StyleSheet.create((theme) => ({
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: theme.space[6],
    paddingVertical: theme.space[8],
  },
  signOut: {
    alignSelf: 'center',
  },
}));
