import type { ReactNode } from 'react';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { GlassSurface, Icon, Text, type IconComponent } from '@repo/ui';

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
  titles: { gap: theme.space[2] },
  tile: (size: number) => ({ width: size, height: size }),
  tileBody: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: { padding: theme.layout.cardPadding, gap: theme.space[4] },
}));
