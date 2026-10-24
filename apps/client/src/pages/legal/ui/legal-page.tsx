import FileText from 'lucide-react-native/icons/file-text';

import { useTranslation } from '@/shared/i18n';
import { AppBackground, EmptyState, ScreenScroll } from '@/shared/ui';
import { ScreenHeader } from '@/widgets/screen-header';

export type LegalDocument = 'terms' | 'privacy';

/**
 * Términos y política de privacidad. Se abren desde el registro (GLB-04) y, en F2.6, desde
 * Configuración. El texto real se escribe antes de abrir la app a terceros: `TODO(público)` Ley 1581
 * de 2012 (habeas data, plan §16).
 */
export function LegalPage({ document }: { document: LegalDocument }) {
  const { t } = useTranslation();
  return (
    <AppBackground intensity="dimmed">
      <ScreenHeader title={t(`legal.${document}`)} />
      <ScreenScroll narrow>
        <EmptyState icon={FileText} title={t('comingSoon.title')} message={t('legal.message')} />
      </ScreenScroll>
    </AppBackground>
  );
}
