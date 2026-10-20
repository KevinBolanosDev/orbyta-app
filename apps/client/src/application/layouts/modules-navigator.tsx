import { router, usePathname } from 'expo-router';
import { TabList, TabSlot, TabTrigger, Tabs, useTabTrigger } from 'expo-router/ui';
import { useState } from 'react';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { useVisibleModules } from '@/entities/preference';
import { MODULE_IDS, MODULES, moduleFromPathname, type ModuleId } from '@/shared/config';
import { useTranslation } from '@/shared/i18n';
import { useIsOnline } from '@/shared/lib';
import { OfflineBanner, useBreakpoint } from '@/shared/ui';
import { AppHeader } from '@/widgets/app-header';
import { ModuleRail, ModuleSwitcherSheet } from '@/widgets/module-switcher';

import { useCurrentUser } from '../session/use-session';

/**
 * Navegador de los destinos principales (Hub y los cinco módulos): pestañas sin barra propia de
 * Expo Router, así cada módulo se queda montado con su estado (pestaña y scroll) al cambiar de
 * módulo y volver (ADR 0022). Lo que se ve para cambiar es el conmutador W02: la hoja en `compact`,
 * el riel desde `medium`. Alrededor van el header W01 y el aviso global sin conexión.
 *
 * Todos los módulos tienen su pestaña aunque estén ocultos: ocultarlos (F2.7) solo los quita del
 * conmutador, el Hub y el menú rápido, no de las rutas.
 */
export function ModulesNavigator() {
  return (
    <Tabs options={{ backBehavior: 'initialRoute' }} style={styles.row}>
      {/* Los TabTrigger deben ser hijos directos de TabList (los lee así Expo Router). */}
      <TabList style={styles.hidden}>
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
  const breakpoint = useBreakpoint();
  const pathname = usePathname();
  const current = moduleFromPathname(pathname);
  const modules = useVisibleModules();
  const user = useCurrentUser();
  const online = useIsOnline();
  const { switchTab } = useTabTrigger({ name: 'index' });
  const [sheetOpen, setSheetOpen] = useState(false);

  const compact = breakpoint === 'compact';

  const select = (id: ModuleId | 'hub') => {
    setSheetOpen(false);
    switchTab(id === 'hub' ? 'index' : id, { resetOnFocus: false });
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
        <AppHeader
          current={current}
          userName={user.name}
          {...(compact
            ? {
                onOpenSwitcher: () => {
                  setSheetOpen(true);
                },
              }
            : {})}
        />
        <OfflineBanner visible={!online} message={t('sync.offline')} />
        <TabSlot style={styles.content} />
      </View>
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
  row: { flex: 1, flexDirection: 'row' },
  column: { flex: 1 },
  content: { flex: 1 },
  hidden: { display: 'none' },
}));
