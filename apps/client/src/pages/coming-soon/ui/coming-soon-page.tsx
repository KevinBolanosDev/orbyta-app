import Sparkles from 'lucide-react-native/icons/sparkles';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { useTranslation } from '@/shared/i18n';
import { EmptyState, ScreenScroll } from '@/shared/ui';
import { goBackOrHome, ScreenHeader } from '@/widgets/screen-header';

/** Funciones que todavía no existen y la fase en que llegan (plan §13). */
export const COMING_SOON_PHASE = {
  search: 'F9',
  moduleSettings: 'F2.7',
  appearance: 'F2.8',
  language: 'F2.8',
  security: 'F2.8',
  notifications: 'F7',
  data: 'F3',
  licenses: 'F9',
} as const;

export type ComingSoonFeature = keyof typeof COMING_SOON_PHASE;

/**
 * Estado vacío "Disponible pronto" para las filas y botones que llevan a pantallas de otras
 * fases (búsqueda global, pantallas de configuración…). Se abre encima de los módulos, con su atrás.
 */
export function ComingSoonPage({ feature }: { feature: ComingSoonFeature }) {
  const { t } = useTranslation();
  return (
    <View style={styles.page}>
      <ScreenHeader title={t('comingSoon.title')} />
      <ScreenScroll>
        <EmptyState
          icon={Sparkles}
          title={t('comingSoon.title')}
          message={t('comingSoon.message', {
            feature: t(`comingSoon.features.${feature}`),
            phase: COMING_SOON_PHASE[feature],
          })}
          actionLabel={t('nav.back')}
          onAction={goBackOrHome}
        />
      </ScreenScroll>
    </View>
  );
}

const styles = StyleSheet.create(() => ({
  page: { flex: 1 },
}));
