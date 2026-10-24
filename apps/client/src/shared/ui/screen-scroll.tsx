import { useIsFocused } from 'expo-router';
import { createContext, use, useEffect, useMemo, type ReactNode } from 'react';
import { View, type ScrollViewProps } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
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

// Cuánto se desplazó la pantalla que está al frente, para que el header del shell (W01) se encoja
// (§7.4). Lo crea el shell de módulos; fuera de él (perfil, configuración) no hay y no se mide.
const HeaderScrollContext = createContext<SharedValue<number> | null>(null);

export function HeaderScrollProvider({ children }: { children: ReactNode }) {
  const offset = useSharedValue(0);
  return <HeaderScrollContext value={offset}>{children}</HeaderScrollContext>;
}

/** Desplazamiento de la pantalla al frente (px), o `null` fuera del shell de módulos. */
export function useHeaderScroll(): SharedValue<number> | null {
  return use(HeaderScrollContext);
}

type ScreenScrollProps = Pick<ScrollViewProps, 'refreshControl' | 'children' | 'testID'> & {
  /** Listas de ajustes y formularios: ancho de lectura (720) en vez del de contenido (1200). */
  narrow?: boolean;
};

/**
 * Contenido con scroll de una pantalla dentro del shell: márgenes laterales del breakpoint, ancho
 * máximo centrado y relleno inferior para la barra flotante. El fondo (aurora) y el header los
 * pone el shell; aquí no se dibuja nada de eso. Dentro del shell de módulos avisa al header cuánto
 * se desplazó (en el hilo de UI); al volver a una pestaña, el header toma el desplazamiento de esa.
 */
export function ScreenScroll({
  children,
  refreshControl,
  testID,
  narrow = false,
}: ScreenScrollProps) {
  const { bottom } = useShellInsets();
  const header = useHeaderScroll();
  const own = useSharedValue(0);

  const onScroll = useAnimatedScrollHandler((event) => {
    own.set(event.contentOffset.y);
    if (header) header.set(event.contentOffset.y);
  });

  return (
    <Animated.ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content(bottom)}
      onScroll={onScroll}
      scrollEventThrottle={16}
      {...(refreshControl ? { refreshControl } : {})}
      testID={testID}
    >
      {header ? <SyncHeaderOnFocus header={header} own={own} /> : null}
      <View style={styles.column(narrow)}>{children}</View>
    </Animated.ScrollView>
  );
}

/**
 * Al volver a esta pantalla, el header toma su desplazamiento. Solo existe dentro del shell de
 * módulos, que siempre está en un navegador (`useIsFocused` falla fuera de uno, como en la pantalla
 * de error de un módulo).
 */
function SyncHeaderOnFocus({
  header,
  own,
}: {
  header: SharedValue<number>;
  own: SharedValue<number>;
}) {
  const focused = useIsFocused();
  useEffect(() => {
    if (focused) header.set(own.get());
  }, [focused, header, own]);
  return null;
}

const styles = StyleSheet.create((theme, rt) => ({
  scroll: { flex: 1 },
  content: (bottom: number) => ({
    paddingTop: theme.space[4],
    paddingBottom: rt.insets.bottom + bottom + theme.space[6],
    paddingHorizontal: theme.layout.screenGutter,
  }),
  column: (narrow: boolean) => ({
    width: '100%',
    maxWidth: narrow ? theme.layout.readingMaxWidth : theme.layout.contentMaxWidth,
    alignSelf: 'center',
    gap: theme.layout.cardGap,
  }),
}));
