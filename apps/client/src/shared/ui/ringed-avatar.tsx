import type { ReactNode } from 'react';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { Avatar, GradientFill, holoGradient } from '@repo/ui';

interface RingedAvatarProps {
  name: string;
  /** Lado del avatar sin el anillo (px). */
  size: number;
  /** Insignia abajo a la derecha, sobre el anillo (X01 LevelBadge). */
  badge?: ReactNode;
}

const RING = 3;
const GAP = 3;

/**
 * Avatar de la cuenta con el anillo holográfico (GLB-02; en F2.6 también GL06 del perfil) y, si se
 * pasa, la insignia de nivel encima del borde.
 */
export function RingedAvatar({ name, size, badge }: RingedAvatarProps) {
  const outer = size + 2 * (RING + GAP);
  return (
    <View style={styles.box(outer)}>
      <View style={styles.ring(outer)}>
        <GradientFill gradient={holoGradient} />
        <View style={styles.gap(outer - 2 * RING)}>
          <Avatar name={name} size={size} />
        </View>
      </View>
      {badge ? <View style={styles.badge}>{badge}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  box: (side: number) => ({ width: side, height: side }),
  ring: (side: number) => ({
    width: side,
    height: side,
    borderRadius: side / 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  }),
  gap: (side: number) => ({
    width: side,
    height: side,
    borderRadius: side / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.bg,
  }),
  badge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
  },
}));
