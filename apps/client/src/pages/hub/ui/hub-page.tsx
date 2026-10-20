import LayoutDashboard from 'lucide-react-native/icons/layout-dashboard';

import { useTranslation } from '@/shared/i18n';
import { EmptyState, ScreenScroll } from '@/shared/ui';

/**
 * Hub (GLB-07), solo el esqueleto de la ruta `/`. TODO(F2.3): saludo, nivel y racha, tarjeta héroe
 * de patrimonio, "Hoy" y las tarjetas de los módulos.
 */
export function HubPage() {
  const { t } = useTranslation();
  return (
    <ScreenScroll>
      <EmptyState icon={LayoutDashboard} title={t('hub.title')} message={t('hub.message')} />
    </ScreenScroll>
  );
}
