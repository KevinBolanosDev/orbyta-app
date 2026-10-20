import { router } from 'expo-router';
import SearchX from 'lucide-react-native/icons/search-x';

import { useTranslation } from '@/shared/i18n';
import { EmptyState, Screen } from '@/shared/ui';

/**
 * 404 de la raíz: se muestra para cualquier URL que no existe, con su propia aurora porque queda
 * fuera del shell (header y tab bar). Un módulo que falla muestra su ErrorBoundary dentro del shell.
 */
export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <Screen>
      <EmptyState
        icon={SearchX}
        title={t('notFound.title')}
        message={t('notFound.message')}
        actionLabel={t('notFound.action')}
        onAction={() => {
          router.replace('/');
        }}
      />
    </Screen>
  );
}
