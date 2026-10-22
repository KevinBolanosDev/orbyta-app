import './crypto-polyfill';

import * as SplashScreen from 'expo-splash-screen';
import { Fragment, useEffect, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAmountsHidden, usePreferences } from '@/entities/preference';
import { I18nProvider, useTranslation } from '@/shared/i18n';
import { protectScreen, useLowPowerMode } from '@/shared/lib';
import {
  AccessibilityPreferencesProvider,
  AmountPrivacyProvider,
  ThemeFadeProvider,
  ThemeSystemBars,
  ToastProvider,
} from '@/shared/ui';

import { AppCover } from './app-cover';
import { useAppReady } from './use-app-ready';

// La splash nativa se queda hasta que fuentes y preferencias estén listas (en web no hace nada).
// Después sigue el arranque propio (GLB-01) mientras se restaura la sesión.
void SplashScreen.preventAutoHideAsync();

/**
 * Raíz de gesture-handler (deslizar filas, tirar para actualizar, arrastrar hojas). Solo en nativo:
 * en web no hace falta y su View no aplica los estilos de Unistyles (la app quedaría sin alto).
 */
const GestureRoot = Platform.OS === 'web' ? Fragment : GestureHandlerRootView;

/**
 * Preferencias que se pasan a @repo/ui por contexto: "reducir movimiento" y "reducir transparencia"
 * (apagadas siguen al sistema), el modo privado de la sesión, los toasts de toda la app y el fundido
 * al cambiar de tema (GLB-10, encima de todo, también del bloqueo). Con el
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
        <ToastProvider dismissLabel={t('common.dismiss')}>
          <ThemeFadeProvider>{children}</ThemeFadeProvider>
        </ToastProvider>
      </AmountPrivacyProvider>
    </AccessibilityPreferencesProvider>
  );
}

/**
 * Providers raíz (capa app de FSD, fuera de src/app porque esa carpeta es de Expo Router — plan §4.2).
 * Los temas de Unistyles ya quedaron registrados al importar @/shared/ui (ADR 0012).
 * Encima de las pantallas va la capa de arranque y bloqueo (`AppCover`); las pantallas se montan
 * cuando la sesión y el PIN ya se leyeron. Al arrancar se activa la privacidad de pantalla
 * (ADR 0024). TODO(F3): QueryProvider.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  const { shellReady, stateReady } = useAppReady();

  useEffect(() => {
    if (shellReady) void SplashScreen.hideAsync();
  }, [shellReady]);

  useEffect(() => {
    void protectScreen();
  }, []);

  if (!shellReady) return null;

  return (
    <GestureRoot>
      <SafeAreaProvider>
        <I18nProvider>
          <ThemeSystemBars />
          <PreferenceProviders>
            <AppCover stateReady={stateReady}>{children}</AppCover>
          </PreferenceProviders>
        </I18nProvider>
      </SafeAreaProvider>
    </GestureRoot>
  );
}
