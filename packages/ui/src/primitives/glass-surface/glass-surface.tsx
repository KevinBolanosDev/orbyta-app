import { BlurView, type BlurViewProps } from 'expo-blur';
import { StyleSheet as NativeStyleSheet, Platform, View, type ViewProps } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { fillParent } from '../../lib/fill-parent';
import { cssBackdropFilter, glassRendering, nativeBlurIntensity } from '../../lib/glass';
import { useReduceTransparency } from '../../motion/accessibility-preferences';
import { settledOpacity } from '../../motion/motion-math';
import type { SheenMode } from '../../motion/use-sheen';
import { radius, type GlassLevel } from '../../tokens';
import { GradientFill, type GradientFillProps } from '../gradient-fill/gradient-fill';
import { HoloSheen } from '../holo-sheen/holo-sheen';

import { HudCorners } from './hud-corners';

export interface GlassSurfaceProps extends ViewProps {
  /** chrome (header, tab bar), card (tarjetas) o sheet (hojas y diálogos). Por defecto `card`. */
  level?: GlassLevel;
  /** Esquinas HUD en L; solo en tarjetas héroe. */
  hud?: boolean;
  /** Reflejo holográfico (M08): `manual`, `idle` o `false` (por defecto). */
  holo?: SheenMode | false;
  /** Cambiar este valor dispara otro barrido del reflejo. */
  holoTrigger?: unknown;
  /**
   * Android: la vista que hay detrás (`BlurTargetView` de expo-blur). Sin ella, en Android no hay
   * desenfoque y queda el relleno translúcido. En iOS y web no hace falta.
   */
  blurTarget?: BlurViewProps['blurTarget'];
  /**
   * Radio en las cuatro esquinas, en lugar de la forma del nivel. Lo usan el diálogo centrado
   * (`sheet` con 28) y el toast (22).
   */
  cornerRadius?: number;
  /**
   * Entrada con fundido (0–1) de diálogos y toasts: se aplica solo al relleno. Quien la usa desvanece
   * su contenido aparte y no anima la opacidad de un contenedor: en web, un ancestro con opacidad
   * animada deja a Chrome sin desenfocar el fondo aunque vuelva a 1.
   */
  fade?: SharedValue<number>;
}

/**
 * P05 · GlassSurface: superficie de vidrio de Cristal Aurora (§3.1). Capas, de abajo hacia arriba:
 * desenfoque del fondo → relleno translúcido con borde de 1 px y brillo interior superior → sombra
 * `elevation.2` → contenido → esquinas HUD → reflejo. Con "reducir transparencia" usa el relleno
 * sólido de respaldo y no desenfoca.
 */
export function GlassSurface({
  level = 'card',
  hud = false,
  holo = false,
  holoTrigger,
  blurTarget,
  cornerRadius,
  fade,
  style,
  children,
  ...rest
}: GlassSurfaceProps) {
  const { theme } = useUnistyles();
  const reduceTransparency = useReduceTransparency();
  const rendering = glassRendering({
    os: Platform.OS,
    level,
    reduceTransparency,
    hasBlurTarget: blurTarget !== undefined,
  });

  return (
    <View style={[styles.surface(level, cornerRadius), style]} {...rest}>
      {rendering === 'native-blur' ? (
        <BlurView
          style={NativeStyleSheet.absoluteFill}
          intensity={nativeBlurIntensity(theme.glass[level].blur)}
          tint={theme.scheme}
          blurMethod="dimezisBlurViewSdk31Plus"
          blurTarget={blurTarget}
        />
      ) : null}
      {fade ? (
        <FadingFill fade={fade} style={styles.fill(level, isOpaque(rendering), cornerRadius)} />
      ) : (
        <View pointerEvents="none" style={styles.fill(level, isOpaque(rendering), cornerRadius)} />
      )}
      {rendering === 'tinted' ? <TintedFill gradient={theme.glass.tinted} fade={fade} /> : null}
      {children}
      {hud ? <HudCorners /> : null}
      {holo ? <HoloSheen mode={holo} trigger={holoTrigger} /> : null}
    </View>
  );
}

/** Sólido y teñido no dejan ver lo de atrás: usan el relleno de respaldo y no desenfocan. */
function isOpaque(rendering: ReturnType<typeof glassRendering>): boolean {
  return rendering === 'solid' || rendering === 'tinted';
}

/** Degradado del vidrio teñido; con `fade`, entra junto con el relleno. */
function TintedFill({
  gradient,
  fade,
}: {
  gradient: GradientFillProps['gradient'];
  fade: SharedValue<number> | undefined;
}) {
  const fadeStyle = useAnimatedStyle(() => ({
    opacity: fade ? settledOpacity(fade.get()) : 1,
  }));
  return (
    <Animated.View pointerEvents="none" style={[NativeStyleSheet.absoluteFill, fadeStyle]}>
      <GradientFill gradient={gradient} />
    </Animated.View>
  );
}

function FadingFill({ fade, style }: { fade: SharedValue<number>; style: ViewProps['style'] }) {
  const fadeStyle = useAnimatedStyle(() => ({ opacity: settledOpacity(fade.get()) }));
  return <Animated.View pointerEvents="none" style={[style, fadeStyle]} />;
}

// Forma por nivel: las hojas solo redondean arriba. Chrome usa 28 y puede pasar a pill con `style`.
function shape(level: GlassLevel, cornerRadius: number | undefined) {
  if (cornerRadius !== undefined) return { borderRadius: cornerRadius };
  return level === 'sheet'
    ? { borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet }
    : { borderRadius: radius.xl };
}

const styles = StyleSheet.create((theme) => ({
  // Contenedor: recorta las capas a la forma y lleva la sombra exterior.
  surface: (level: GlassLevel, cornerRadius: number | undefined) => ({
    ...shape(level, cornerRadius),
    overflow: 'hidden',
    boxShadow: theme.elevation.e2,
  }),
  // Relleno, borde y brillo interior; en web, también el desenfoque del fondo.
  fill: (level: GlassLevel, solid: boolean, cornerRadius: number | undefined) => ({
    ...fillParent,
    ...shape(level, cornerRadius),
    borderWidth: 1,
    borderColor: theme.glass[level].border,
    backgroundColor: solid ? theme.glass.solidFallback : theme.glass[level].fill,
    boxShadow: `inset 0 1px 0 ${theme.glass[level].highlight}`,
    _web: {
      backdropFilter: solid ? 'none' : cssBackdropFilter(theme.glass[level]),
      WebkitBackdropFilter: solid ? 'none' : cssBackdropFilter(theme.glass[level]),
    },
  }),
}));
