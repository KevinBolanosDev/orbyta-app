// shared/config — API pública. Variables públicas de entorno y el registro de módulos.
// Lo consumen: shared/api (URL del API), la ruta /dev/ui (si el catálogo visual está habilitado),
// entities/preference (orden de módulos) y, desde F2.2, conmutador, tab bar, Hub y configuración.
export { env, isDevCatalogEnabled } from './env';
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
