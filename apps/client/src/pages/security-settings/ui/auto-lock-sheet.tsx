import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { AUTO_LOCK_MINUTES, setPreference, type AutoLockMinutes } from '@/entities/preference';
import { useTranslation } from '@/shared/i18n';
import { BottomSheet, Radio, Text } from '@/shared/ui';

/** "Inmediato" o "Tras 5 min". */
export function useAutoLockLabel(): (minutes: AutoLockMinutes) => string {
  const { t } = useTranslation();
  return (minutes) =>
    minutes === 0 ? t('security.autoLockImmediate') : t('security.autoLockAfter', { minutes });
}

interface AutoLockSheetProps {
  visible: boolean;
  onClose: () => void;
  value: AutoLockMinutes;
}

/** P10 de GLB-11: inmediato, 1, 5 o 15 minutos. Elegir guarda y cierra. */
export function AutoLockSheet({ visible, onClose, value }: AutoLockSheetProps) {
  const { t } = useTranslation();
  const label = useAutoLockLabel();
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      closeLabel={t('common.close')}
      title={t('security.autoLock')}
    >
      <View style={styles.list}>
        <Text tone="muted">{t('security.autoLockHint')}</Text>
        {AUTO_LOCK_MINUTES.map((minutes) => (
          <Radio
            key={minutes}
            label={label(minutes)}
            selected={minutes === value}
            onSelect={() => {
              setPreference('autoLockMinutes', minutes);
              onClose();
            }}
          />
        ))}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create((theme) => ({
  list: { gap: theme.space[1] },
}));
