import { createContext, use, useMemo, type ReactNode } from 'react';
import { ScrollView, View, type ScrollViewProps } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

// Espacio que el shell ya ocupa o cubre alrededor del contenido de una pantalla. Lo da quien dibuja
// una barra flotante (la tab bar de cada módulo) y lo lee ScreenScroll para que el último elemento
// no quede tapado (§6.1: relleno inferior = alto de la barra + 24).

interface ShellInsets {
  /** Px que tapa algo flotante en la parte de abajo (tab bar + margen). */
  bottom: number;
}

const ShellInsetsContext = createContext<ShellInsets>({ bottom: 0 });

export function ShellInsetsProvider({ bottom, children }: ShellInsets & { children: ReactNode }) {
  const value = useMemo(() => ({ bottom }), [bottom]);
  return <ShellInsetsContext value={value}>{children}</ShellInsetsContext>;
}

export function useShellInsets(): ShellInsets {
  return use(ShellInsetsContext);
}

type ScreenScrollProps = Pick<ScrollViewProps, 'refreshControl' | 'children' | 'testID'>;

/**
 * Contenido con scroll de una pantalla dentro del shell: márgenes laterales del breakpoint, ancho
 * máximo centrado y relleno inferior para la barra flotante. El fondo (aurora) y el header los
 * pone el shell; aquí no se dibuja nada de eso.
 */
export function ScreenScroll({ children, refreshControl, testID }: ScreenScrollProps) {
  const { bottom } = useShellInsets();
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content(bottom)}
      {...(refreshControl ? { refreshControl } : {})}
      testID={testID}
    >
      <View style={styles.column}>{children}</View>
    </ScrollView>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  scroll: { flex: 1 },
  content: (bottom: number) => ({
    paddingTop: theme.space[4],
    paddingBottom: rt.insets.bottom + bottom + theme.space[6],
    paddingHorizontal: theme.layout.screenGutter,
  }),
  column: {
    width: '100%',
    maxWidth: theme.layout.contentMaxWidth,
    alignSelf: 'center',
    gap: theme.layout.cardGap,
  },
}));
