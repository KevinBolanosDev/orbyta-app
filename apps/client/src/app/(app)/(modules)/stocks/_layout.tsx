// Layout del módulo stocks: sus pestañas con la barra W03. Si una pantalla falla, solo este módulo
// muestra el error y la app sigue funcionando.
import { ModuleNavigator } from '@/application';

export { ModuleErrorBoundary as ErrorBoundary } from '@/application';

export default function StocksLayout() {
  return <ModuleNavigator moduleId="stocks" />;
}
