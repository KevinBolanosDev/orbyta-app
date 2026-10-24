import { router, useIsFocused, usePathname } from 'expo-router';
import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { useEffect, useState } from 'react';
import { StyleSheet as NativeStyleSheet, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { usePreferences, useVisibleModules } from '@/entities/preference';
import { useCurrentUser } from '@/entities/session';
import {
  MODULE_IDS,
  MODULE_PHASE,
  MODULES,
  moduleFromPathname,
  quickActionsFor,
  type ModuleId,
  type QuickAction,
} from '@/shared/config';
import { useTranslation } from '@/shared/i18n';
import { useIsOnline, useSwitchModule } from '@/shared/lib';
import {
  HeaderScrollProvider,
  OfflineBanner,
  ShellInsetsProvider,
  useBreakpoint,
  useToast,
} from '@/shared/ui';
import { AppHeader } from '@/widgets/app-header';
import { ModuleRail, ModuleSwitcherSheet } from '@/widgets/module-switcher';
import { TAB_BAR_HEIGHT, TAB_BAR_MARGIN } from '@/widgets/module-tab-bar';
import { FAB_CLEARANCE, QuickActionMenu } from '@/widgets/quick-action-menu';

/**
 * Navegador de los destinos principales (Hub y los cinco módulos): pestañas sin barra propia de
 * Expo Router, así cada módulo se queda montado con su estado (pestaña y scroll) al cambiar de
 * módulo y volver (ADR 0022). Lo que se ve para cambiar es el conmutador W02: la hoja en `compact`,
 * el riel desde `medium`. Alrededor van el header W01, el aviso global sin conexión y el FAB con su
 * menú de acciones rápidas (W04).
 *
 * Todos los módulos tienen su pestaña aunque estén ocultos: ocultarlos (F2.7) solo los quita del
 * conmutador, el riel, el Hub y el menú rápido. Si se llega a uno oculto (un enlace, o se ocultó
 * estando en él), se vuelve al Hub con un aviso.
 */
export function ModulesNavigator() {
  return (
    <Tabs options={{ backBehavior: 'initialRoute' }} style={nativeStyles.row}>
      {/* Los TabTrigger deben ser hijos directos de TabList (los lee así Expo Router). */}
      <TabList style={nativeStyles.hidden}>
        <TabTrigger name="index" href="/" />
        {MODULE_IDS.map((id) => (
          <TabTrigger key={id} name={id} href={MODULES[id].route} />
        ))}
      </TabList>
      <ModulesShell />
    </Tabs>
  );
}

/**
 * Marco de los destinos principales. Va dentro de `Tabs` porque cambia de módulo con la acción de
 * pestañas (`switchTab`): así el módulo al que se vuelve conserva su pestaña y su scroll, cosa que
 * `router.navigate('/expenses')` no hace (volvería a su primera pestaña).
 */
function ModulesShell() {
  const { t } = useTranslation();
  const { rt } = useUnistyles();
  const toast = useToast();
  const breakpoint = useBreakpoint();
  const pathname = usePathname();
  const current = moduleFromPathname(pathname);
  const modules = useVisibleModules();
  const user = useCurrentUser();
  const online = useIsOnline();
  const switchModule = useSwitchModule();
  const [sheetOpen, setSheetOpen] = useState(false);
  const focused = useIsFocused();
  const hiddenModules = usePreferences((preferences) => preferences.hiddenModules);
  const currentHidden = current !== 'hub' && hiddenModules.includes(current);

  // Solo con la pantalla al frente: si se oculta el módulo desde Configuración, el salto se ve al
  // volver, con su aviso.
  useEffect(() => {
    if (!focused || current === 'hub' || !currentHidden) return;
    switchModule('hub');
    toast.show({
      message: t('moduleSettings.hiddenRedirect', { module: t(`modules.${current}`) }),
    });
  }, [focused, current, currentHidden, switchModule, toast, t]);

  const compact = breakpoint === 'compact';

  const select = (id: ModuleId | 'hub') => {
    setSheetOpen(false);
    switchModule(id);
  };

  // El FAB va sobre la tab bar flotante de los módulos (§6.1); en el Hub y con la columna lateral
  // (`expanded`) no hay barra abajo. El mock de Unistyles en Jest no trae `insets`.
  const safeBottom = (rt.insets as { bottom?: number } | undefined)?.bottom ?? 0;
  const hasTabBar = current !== 'hub' && breakpoint !== 'expanded';
  const fabBottom = safeBottom + (hasTabBar ? TAB_BAR_HEIGHT + TAB_BAR_MARGIN : 0);

  // Las pantallas de cada acción llegan con su módulo (F4–F8); mientras tanto, un aviso.
  const runAction = (action: QuickAction) => {
    toast.show({
      message: t('nav.quickActions.comingSoon', {
        action: t(`nav.quickActions.actions.${action.id}`),
        phase: MODULE_PHASE[action.moduleId],
      }),
    });
  };

  return (
    <>
      {compact ? null : (
        <ModuleRail
          current={current}
          modules={modules}
          onSelect={select}
          labels={breakpoint === 'expanded'}
        />
      )}
      <View style={styles.column}>
        {/* El header se encoge con el scroll de la pantalla al frente (W01, §7.4). */}
        <HeaderScrollProvider>
          <AppHeader
            current={current}
            userName={user?.name ?? user?.email ?? t('profile.provisionalName')}
            {...(compact
              ? {
                  onOpenSwitcher: () => {
                    setSheetOpen(true);
                  },
                }
              : {})}
          />
          <OfflineBanner visible={!online} message={t('sync.offline')} />
          {/* En el Hub el final del scroll deja libre el FAB; cada módulo suma además su tab bar. */}
          <ShellInsetsProvider bottom={FAB_CLEARANCE}>
            <TabSlot style={nativeStyles.content} />
          </ShellInsetsProvider>
        </HeaderScrollProvider>
      </View>
      <QuickActionMenu
        actions={quickActionsFor(current, modules)}
        bottom={fabBottom}
        onAction={runAction}
      />
      <ModuleSwitcherSheet
        visible={compact && sheetOpen}
        onClose={() => {
          setSheetOpen(false);
        }}
        current={current}
        modules={modules}
        onSelect={select}
        onManage={() => {
          setSheetOpen(false);
          router.push('/settings');
        }}
      />
    </>
  );
}

const styles = StyleSheet.create(() => ({
  column: { flex: 1 },
}));

// `Tabs`, `TabList` y `TabSlot` son de Expo Router: en web no aplican los estilos de Unistyles, así
// que llevan el StyleSheet de React Native.
const nativeStyles = NativeStyleSheet.create({
  row: { flex: 1, flexDirection: 'row' },
  content: { flex: 1 },
  hidden: { display: 'none' },
});
