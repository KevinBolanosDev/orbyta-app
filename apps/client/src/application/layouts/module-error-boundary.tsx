import { usePathname } from 'expo-router';

import { moduleFromPathname } from '@/shared/config';
import { useTranslation } from '@/shared/i18n';
import { ErrorState, ScreenScroll } from '@/shared/ui';

interface ModuleErrorBoundaryProps {
  error: Error;
  /** Vuelve a montar el módulo (la entrega Expo Router). */
  retry: () => Promise<void>;
}

/**
 * Límite de error de cada módulo (`export { ModuleErrorBoundary as ErrorBoundary }` en su layout):
 * si una pantalla de un módulo falla, solo ese módulo muestra el error con "Reintentar" y el resto
 * de la app (header, conmutador, otros módulos) sigue funcionando.
 */
export function ModuleErrorBoundary({ retry }: ModuleErrorBoundaryProps) {
  const { t } = useTranslation();
  const current = moduleFromPathname(usePathname());
  return (
    <ScreenScroll>
      <ErrorState
        title={t('moduleError.title', { module: t(`modules.${current}`) })}
        message={t('moduleError.message')}
        retryLabel={t('common.retry')}
        onRetry={() => {
          void retry();
        }}
      />
    </ScreenScroll>
  );
}
