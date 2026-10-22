import { useIsFocused } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import {
  AccessibilityPreferencesProvider,
  BrandMark,
  GlassSurface,
  Icon,
  MARK_VARIANT_MIN_SIZE,
  Text,
  useReduceMotion,
  type IconComponent,
} from '@repo/ui';

/** Lado del logo en el acceso: el mínimo de la variante animada (§11.4). */
const FORM_BRAND_SIZE = MARK_VARIANT_MIN_SIZE.animated;

/**
 * Logo de las pantallas de acceso (GLB-03, 04, 05): BR01 animado y centrado, girando siempre (M20).
 * Sin la entrada M21, que ya se vio en el arranque. Si otra pantalla de la pila lo tapa (por ejemplo,
 * "Recupera tu contraseña" encima de "Inicia sesión"), queda quieto para no gastar en lo que no se
 * ve. Con "reducir movimiento" queda en su pose de reposo.
 */
export function FormBrand() {
  const focused = useIsFocused();
  const reduceMotion = useReduceMotion();
  return (
    <View style={styles.brand}>
      <AccessibilityPreferencesProvider reduceMotion={reduceMotion || !focused}>
        <BrandMark size={FORM_BRAND_SIZE} variant="animated" entrance={false} />
      </AccessibilityPreferencesProvider>
    </View>
  );
}

/** Título grande y subtítulo de las pantallas de acceso (GLB-03/04/05). */
export function FormTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.titles}>
      <Text variant="displayL" accessibilityRole="header">
        {title}
      </Text>
      {subtitle ? <Text tone="muted">{subtitle}</Text> : null}
    </View>
  );
}

/** Ícono en una baldosa de vidrio cuadrada (GLB-05: candado de recuperación, sobre de correo). */
export function IconTile({ icon, size = 56 }: { icon: IconComponent; size?: number }) {
  return (
    <GlassSurface level="card" cornerRadius={16} style={styles.tile(size)}>
      <View style={styles.tileBody}>
        <Icon icon={icon} size="nav" tone="primary" />
      </View>
    </GlassSurface>
  );
}

/** Tarjeta de vidrio que agrupa los campos de un formulario. */
export function FormCard({ children }: { children: ReactNode }) {
  return (
    <GlassSurface level="card">
      <View style={styles.card}>{children}</View>
    </GlassSurface>
  );
}

const styles = StyleSheet.create((theme) => ({
  brand: { alignItems: 'center' },
  titles: { gap: theme.space[2] },
  tile: (size: number) => ({ width: size, height: size }),
  tileBody: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: { padding: theme.layout.cardPadding, gap: theme.space[4] },
}));
