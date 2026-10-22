import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { StyleSheet } from 'react-native';

import { MODULES, moduleTabHref, tabLabelKey, type ModuleId } from '@/shared/config';
import { useTranslation } from '@/shared/i18n';
import { ShellInsetsProvider, useBreakpoint } from '@/shared/ui';
import {
  ModuleTabBarSurface,
  ModuleTabItem,
  TAB_BAR_HEIGHT,
  TAB_BAR_MARGIN,
} from '@/widgets/module-tab-bar';
import { FAB_CLEARANCE } from '@/widgets/quick-action-menu';

/**
 * Layout de un módulo: sus pestañas (plan §5) con la barra W03. Es la pastilla flotante abajo en
 * `compact` y `medium`, y una columna a la izquierda del contenido en `expanded`. Las pantallas
 * suman a su relleno inferior el espacio de la barra y del FAB (ShellInsetsProvider). Cada ruta de
 * `src/app/(app)/(modules)/<módulo>/_layout.tsx` es solo `<ModuleNavigator moduleId="…" />`.
 */
export function ModuleNavigator({ moduleId }: { moduleId: ModuleId }) {
  const { t } = useTranslation();
  const module = MODULES[moduleId];
  const sidebar = useBreakpoint() === 'expanded';

  return (
    <ShellInsetsProvider
      bottom={sidebar ? FAB_CLEARANCE : TAB_BAR_HEIGHT + TAB_BAR_MARGIN + FAB_CLEARANCE}
    >
      <Tabs
        options={{ backBehavior: 'initialRoute' }}
        style={sidebar ? styles.tabsRow : styles.tabsColumn}
      >
        {/* Los TabTrigger deben ser hijos directos de TabList (los lee así Expo Router) y su nombre
            debe ser único entre el navegador padre y este (por eso lleva el prefijo del módulo). */}
        <TabList asChild>
          <ModuleTabBarSurface
            layout={sidebar ? 'sidebar' : 'bar'}
            label={t('nav.tabBar', { module: t(`modules.${moduleId}`) })}
          >
            {module.tabs.map((tab) => (
              <TabTrigger
                key={tab.id}
                name={`${moduleId}-${tab.id}`}
                href={moduleTabHref(module, tab)}
                asChild
              >
                <ModuleTabItem
                  label={t(tabLabelKey(moduleId, tab.id))}
                  icon={tab.icon}
                  layout={sidebar ? 'sidebar' : 'bar'}
                  central={tab.central === true}
                />
              </TabTrigger>
            ))}
          </ModuleTabBarSurface>
        </TabList>
        <TabSlot style={styles.slot} />
      </Tabs>
    </ShellInsetsProvider>
  );
}

// StyleSheet de React Native, no de Unistyles: `Tabs` y `TabSlot` son de Expo Router y en web no
// aplican los estilos de Unistyles (el módulo quedaba sin alto y la tab bar a media pantalla).
const styles = StyleSheet.create({
  tabsColumn: { flex: 1, flexDirection: 'column' },
  tabsRow: { flex: 1, flexDirection: 'row' },
  slot: { flex: 1 },
});
