import './crypto-polyfill';

import * as SplashScreen from 'expo-splash-screen';
import { Fragment, useEffect, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAmountsHidden, usePreferences } from '@/entities/preference';
import { I18nProvider, useTranslation } from '@/shared/i18n';
import { useLowPowerMode } from '@/shared/lib';
import {
  AccessibilityPreferencesProvider,
  AmountPrivacyProvider,
  ThemeSystemBars,
  ToastProvider,
} from '@/shared/ui';

import { useAppReady } from './use-app-ready';

// La splash nativa se queda hasta que fuentes y preferencias estén listas (en web no hace nada).
void SplashScreen.preventAutoHideAsync();

/**
 * Raíz de gesture-handler (deslizar filas, tirar para actualizar, arrastrar hojas). Solo en nativo:
 * en web no hace falta y su View no aplica los estilos de Unistyles (la app quedaría sin alto).
 */
const GestureRoot = Platform.OS === 'web' ? Fragment : GestureHandlerRootView;

/**
 * Preferencias que se pasan a @repo/ui por contexto: "reducir movimiento" y "reducir transparencia"
 * (apagadas siguen al sistema), el modo privado de la sesión y los toasts de toda la app. Con el
 * ahorro de batería del sistema también se reduce el movimiento: los bucles (aurora, órbita del
 * logo, reflejos) se quedan quietos (design-system.md §4, M09 y M20).
 */
function PreferenceProviders({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const reduceMotion = usePreferences((preferences) => preferences.reduceMotion);
  const lowPower = useLowPowerMode();
  const reduceTransparency = usePreferences((preferences) => preferences.reduceTransparency);
  const amountsHidden = useAmountsHidden();

  return (
    <AccessibilityPreferencesProvider
      reduceMotion={reduceMotion || lowPower ? true : undefined}
      reduceTransparency={reduceTransparency ? true : undefined}
    >
      <AmountPrivacyProvider hidden={amountsHidden} hiddenLabel={t('amount.hidden')}>
        <ToastProvider dismissLabel={t('common.dismiss')}>{children}</ToastProvider>
      </AmountPrivacyProvider>
    </AccessibilityPreferencesProvider>
  );
}

/**
 * Providers raíz (capa app de FSD, fuera de src/app porque esa carpeta es de Expo Router — plan §4.2).
 * Los temas de Unistyles ya quedaron registrados al importar @/shared/ui (ADR 0012).
 * TODO(F2): providers de auth (F2.4) y bloqueo (F2.5) · TODO(F3): QueryProvider.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  const ready = useAppReady();

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureRoot>
      <SafeAreaProvider>
        <I18nProvider>
          <ThemeSystemBars />
          <PreferenceProviders>{children}</PreferenceProviders>
        </I18nProvider>
      </SafeAreaProvider>
    </GestureRoot>
  );
}
