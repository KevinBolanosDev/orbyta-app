// shared/config — API pública. Variables públicas de entorno, la versión de la app y el registro de
// módulos.
// Lo consumen: shared/api (URL del API), la ruta /dev/ui (si el catálogo visual está habilitado),
// entities/preference (orden de módulos), conmutador, tab bar, Hub, menú rápido y configuración.
export { appVersion } from './app-version';
export { env, isDevCatalogEnabled, isScreenPrivacyEnabled } from './env';
export {
  DEFAULT_MODULE_ORDER,
  isModuleId,
  MODULE_IDS,
  MODULE_PHASE,
  MODULE_TABS,
  MODULES,
  moduleFromPathname,
  moduleTabHref,
  tabLabelKey,
  normalizeModuleOrder,
  type ModuleDefinition,
  type ModuleId,
  type ModuleTab,
  type ModuleTabId,
} from './modules';
export { QUICK_ACTIONS, quickActionsFor, type QuickAction } from './quick-actions';
