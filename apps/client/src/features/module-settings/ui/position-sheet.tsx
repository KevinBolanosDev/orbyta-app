import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import type { ModuleId } from '@/shared/config';
import { useTranslation } from '@/shared/i18n';
import { BottomSheet, Radio } from '@/shared/ui';

import { moveModuleTo } from '../model/module-settings';

interface PositionSheetProps {
  visible: boolean;
  onClose: () => void;
  moduleId: ModuleId;
  order: readonly ModuleId[];
}

/**
 * GLB-17 · "Posición en el Hub": la lista de posiciones con el módulo que hoy ocupa cada una.
 * Elegir una mueve el módulo ahí y cierra la hoja. Es también la alternativa al arrastre (GL07) para
 * quien no puede arrastrar.
 */
export function PositionSheet({ visible, onClose, moduleId, order }: PositionSheetProps) {
  const { t } = useTranslation();
  const current = order.indexOf(moduleId);

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      closeLabel={t('common.close')}
      title={t('moduleSettings.position')}
    >
      <View style={styles.list}>
        {order.map((occupant, index) => (
          <Radio
            key={occupant}
            label={t('moduleSettings.positionOption', { position: index + 1 })}
            description={t('moduleSettings.positionNow', { module: t(`modules.${occupant}`) })}
            selected={index === current}
            onSelect={() => {
              moveModuleTo(moduleId, index);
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
