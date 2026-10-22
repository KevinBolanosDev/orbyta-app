import Delete from 'lucide-react-native/icons/delete';
import { useEffect, useRef, type ReactNode } from 'react';
import { Platform, Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { focusRing, Icon, Text, usePress, type IconComponent } from '@/shared/ui';

import { isPinDigit, type PinDigit } from '../model/pin-policy';

export interface PinPadBiometricKey {
  icon: IconComponent;
  /** "Desbloquear con tu huella". */
  label: string;
  onPress: () => void;
}

export interface PinPadProps {
  onDigit: (digit: PinDigit) => void;
  onBackspace: () => void;
  /** Nombre accesible del pad ("Teclado del PIN"). */
  accessibilityLabel: string;
  backspaceLabel: string;
  /** Tecla de biometría abajo a la izquierda; sin ella, ese lugar queda vacío. */
  biometric?: PinPadBiometricKey | undefined;
  disabled?: boolean;
}

const ROWS: readonly (readonly PinDigit[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

/**
 * GL02 · PinPad (GLB-02): teclas redondas de vidrio del 0 al 9, con la biometría abajo a la
 * izquierda y borrar abajo a la derecha, las dos como íconos sueltos del color primario. No es P09
 * `NumberPad` (teclas anchas para montos, con `000` o la coma). En web también se escribe con el
 * teclado físico.
 */
export function PinPad({
  onDigit,
  onBackspace,
  accessibilityLabel,
  backspaceLabel,
  biometric,
  disabled = false,
}: PinPadProps) {
  const { theme } = useUnistyles();
  usePhysicalKeyboard({ onDigit, onBackspace, disabled });

  return (
    <View accessibilityLabel={accessibilityLabel} style={styles.pad}>
      {ROWS.map((row) => (
        <View key={row.join()} style={styles.row}>
          {row.map((digit) => (
            <DigitKey key={digit} digit={digit} disabled={disabled} onDigit={onDigit} />
          ))}
        </View>
      ))}
      <View style={styles.row}>
        {biometric ? (
          <IconKey label={biometric.label} onPress={biometric.onPress}>
            <Icon icon={biometric.icon} size="empty" color={theme.colors.primary} />
          </IconKey>
        ) : (
          <View style={styles.slot} />
        )}
        <DigitKey digit="0" disabled={disabled} onDigit={onDigit} />
        <IconKey label={backspaceLabel} onPress={onBackspace} disabled={disabled}>
          <Icon icon={Delete} size="empty" color={theme.colors.primary} />
        </IconKey>
      </View>
    </View>
  );
}

function DigitKey({
  digit,
  disabled,
  onDigit,
}: {
  digit: PinDigit;
  disabled: boolean;
  onDigit: (digit: PinDigit) => void;
}) {
  const { animatedStyle, onPressIn, onPressOut } = usePress();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={digit}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        onDigit(digit);
      }}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={[styles.slot, styles.focus]}
    >
      <Animated.View style={[styles.key(disabled), animatedStyle]}>
        <Text variant="titleL">{digit}</Text>
      </Animated.View>
    </Pressable>
  );
}

function IconKey({
  label,
  onPress,
  disabled = false,
  children,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  const { animatedStyle, onPressIn, onPressOut } = usePress();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={[styles.slot, styles.focus]}
    >
      <Animated.View style={[styles.iconKey(disabled), animatedStyle]}>{children}</Animated.View>
    </Pressable>
  );
}

interface KeyboardEventLike {
  key: string;
  metaKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
}

interface KeyboardTarget {
  addEventListener(type: 'keydown', listener: (event: KeyboardEventLike) => void): void;
  removeEventListener(type: 'keydown', listener: (event: KeyboardEventLike) => void): void;
}

/** Web: los dígitos y Retroceso del teclado físico también escriben el PIN. */
function usePhysicalKeyboard({
  onDigit,
  onBackspace,
  disabled,
}: {
  onDigit: (digit: PinDigit) => void;
  onBackspace: () => void;
  disabled: boolean;
}) {
  // Las funciones cambian en cada render; el listener se registra una sola vez y lee las últimas.
  const handlersRef = useRef({ onDigit, onBackspace, disabled });
  useEffect(() => {
    handlersRef.current = { onDigit, onBackspace, disabled };
  });

  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    // En web existe `window`; el cliente no usa los tipos del DOM.
    const target = globalThis as unknown as KeyboardTarget;
    const listener = (event: KeyboardEventLike) => {
      const current = handlersRef.current;
      if (current.disabled || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isPinDigit(event.key)) current.onDigit(event.key);
      else if (event.key === 'Backspace') current.onBackspace();
    };
    target.addEventListener('keydown', listener);
    return () => {
      target.removeEventListener('keydown', listener);
    };
  }, []);
}

/** Lado de cada tecla: más que los 44 px mínimos, cómodo para el pulgar (GLB-02). */
const KEY_SIZE = 76;

const styles = StyleSheet.create((theme) => ({
  focus: focusRing(theme.colors.focus),
  pad: {
    gap: theme.space[4],
    alignSelf: 'center',
  },
  row: {
    flexDirection: 'row',
    gap: theme.space[6],
  },
  slot: {
    width: KEY_SIZE,
    height: KEY_SIZE,
    borderRadius: KEY_SIZE / 2,
  },
  key: (disabled: boolean) => ({
    width: KEY_SIZE,
    height: KEY_SIZE,
    borderRadius: KEY_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.glass.card.border,
    backgroundColor: theme.glass.card.fill,
    opacity: disabled ? 0.45 : 1,
  }),
  iconKey: (disabled: boolean) => ({
    width: KEY_SIZE,
    height: KEY_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: disabled ? 0.45 : 1,
  }),
}));
