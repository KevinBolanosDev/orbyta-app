import { DarkTheme, DefaultTheme, ThemeProvider, type Theme } from 'expo-router';
import { useMemo, type ReactNode } from 'react';
import { useUnistyles } from 'react-native-unistyles';

/**
 * Tema de la navegación con los colores de Cristal Aurora. Lo importante es `background`
 * transparente: en web la pila pinta cada pantalla con ese color (por defecto `#f2f2f2`) y taparía
 * la aurora del shell; en Android e iOS la pila nativa ya usa el `contentStyle` transparente.
 */
export function NavigationTheme({ children }: { children: ReactNode }) {
  const { theme } = useUnistyles();
  const value = useMemo<Theme>(() => {
    const base = theme.scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      dark: theme.scheme === 'dark',
      colors: {
        ...base.colors,
        primary: theme.colors.primary,
        background: 'transparent',
        card: theme.colors.bg,
        text: theme.colors.ink,
        border: theme.glass.chrome.border,
        notification: theme.colors.loss,
      },
    };
  }, [theme]);
  return <ThemeProvider value={value}>{children}</ThemeProvider>;
}
