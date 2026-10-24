import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { ChangePin } from '@/features/lock';
import { useTranslation } from '@/shared/i18n';
import { ScreenScroll, useToast } from '@/shared/ui';
import { goBackOrHome, ScreenHeader } from '@/widgets/screen-header';

/**
 * "Cambiar PIN" (GLB-11 → GL02): el PIN actual y luego el nuevo dos veces. Al terminar vuelve a
 * Seguridad con el aviso.
 */
export function ChangePinPage() {
  const { t } = useTranslation();
  const toast = useToast();

  return (
    <View style={styles.page}>
      <ScreenHeader title={t('security.changePin')} />
      <ScreenScroll narrow>
        <ChangePin
          onDone={() => {
            toast.show({ tone: 'success', message: t('security.pinChanged') });
            goBackOrHome();
          }}
        />
      </ScreenScroll>
    </View>
  );
}

const styles = StyleSheet.create(() => ({
  page: { flex: 1 },
}));
