import ChevronRight from 'lucide-react-native/icons/chevron-right';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import {
  focusRing,
  GlassSurface,
  Icon,
  IconButton,
  Switch,
  Text,
  type IconComponent,
} from '@repo/ui';

import { useBlurTarget } from './app-background';

export interface SettingsRowSwitch {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}

export interface SettingsRowProps {
  title: string;
  subtitle?: string;
  /** Ícono de Lucide a la izquierda; o `leading` para otra cosa (avatar, ícono de módulo). */
  icon?: IconComponent;
  leading?: ReactNode;
  /** Valor actual a la derecha ("Oscuro", "Español · USD"). */
  value?: string;
  /** Cómo lee el valor el lector de pantalla, si el texto no se lee bien ("—" → "Sin dato"). */
  valueLabel?: string;
  /** Algo más a la derecha (una insignia "Conectado", "Nv. 12"). */
  trailing?: ReactNode;
  /** Abre otra pantalla: la fila se puede tocar y lleva la flecha. */
  onPress?: () => void;
  /**
   * Interruptor P14 en lugar de texto (mostrar u ocultar un módulo). Con `onPress`, la flecha queda
   * aparte como botón (`chevronLabel` es su nombre accesible).
   */
  switch?: SettingsRowSwitch;
  chevronLabel?: string;
  /** Asa para reordenar arrastrando (GL07, F2.7), a la izquierda de todo. */
  dragHandle?: ReactNode;
  /** `danger` para acciones como "Cerrar sesión". */
  tone?: 'default' | 'danger';
  /** Se ve atenuada y no se puede tocar (algo que llega en otra fase). */
  disabled?: boolean;
  testID?: string;
}

/**
 * GL04 · SettingsRow: una fila de configuración (GLB-09, GLB-15). Ícono, título y subtítulo; a la
 * derecha el valor actual y la flecha, o un interruptor. Va dentro de un `SettingsGroup`.
 */
export function SettingsRow({
  title,
  subtitle,
  icon,
  leading,
  value,
  valueLabel,
  trailing,
  onPress,
  switch: toggle,
  chevronLabel,
  dragHandle,
  tone = 'default',
  disabled = false,
  testID,
}: SettingsRowProps) {
  const { theme } = useUnistyles();
  const danger = tone === 'danger';
  const start = (
    <>
      {dragHandle}
      {icon ? (
        <Icon icon={icon} size="list" color={danger ? theme.colors.loss : theme.colors.inkMuted} />
      ) : (
        leading
      )}
    </>
  );
  const chevron = <Icon icon={ChevronRight} size="list" color={theme.colors.inkSubtle} />;
  const spokenValue = valueLabel ?? value;

  if (toggle) {
    return (
      <View style={styles.row} testID={testID}>
        {start}
        <Switch
          label={title}
          {...(subtitle ? { description: subtitle } : {})}
          value={toggle.value}
          onValueChange={toggle.onValueChange}
          disabled={toggle.disabled ?? false}
          style={styles.grow}
        />
        {onPress ? (
          <IconButton
            icon={ChevronRight}
            variant="plain"
            tone="muted"
            accessibilityLabel={chevronLabel ?? title}
            onPress={onPress}
          />
        ) : null}
      </View>
    );
  }

  const body = (
    <>
      {start}
      <View style={styles.texts}>
        <Text tone={danger ? 'loss' : 'default'} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="muted" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text tone="muted" numberOfLines={1} style={styles.value}>
          {value}
        </Text>
      ) : null}
      {trailing}
      {onPress && !disabled ? chevron : null}
    </>
  );

  if (!onPress || disabled) {
    return (
      <View
        style={[styles.row, disabled && styles.disabled]}
        testID={testID}
        accessible
        accessibilityLabel={[title, spokenValue, subtitle].filter(Boolean).join(', ')}
        {...(disabled ? { accessibilityState: { disabled: true } } : {})}
      >
        {body}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label(title, spokenValue)}
      {...(subtitle ? { accessibilityHint: subtitle } : {})}
      onPress={onPress}
      style={({ pressed }) => [styles.row, styles.focus, pressed && styles.pressed]}
      testID={testID}
    >
      {body}
    </Pressable>
  );
}

/** El lector de pantalla lee el título con su valor: "Apariencia, Oscuro". */
const label = (title: string, value: string | undefined) => (value ? `${title}, ${value}` : title);

/**
 * Grupo de filas en una tarjeta de vidrio, con una línea fina entre cada una: cada fila trae su línea
 * arriba y el grupo esconde la de la primera.
 */
export function SettingsGroup({ children }: { children: ReactNode }) {
  const blurTarget = useBlurTarget();
  return (
    <GlassSurface level="card" {...(blurTarget ? { blurTarget } : {})}>
      <View style={styles.group}>{children}</View>
    </GlassSurface>
  );
}

/** Sección con su título en mayúsculas ("GENERAL", "MÓDULOS") y el grupo de filas. */
export function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text variant="overline" tone="muted" accessibilityRole="header" style={styles.sectionTitle}>
        {title}
      </Text>
      <SettingsGroup>{children}</SettingsGroup>
    </View>
  );
}

const ROW_HEIGHT = 56;

const styles = StyleSheet.create((theme) => ({
  focus: focusRing(theme.colors.focus),
  group: {
    paddingHorizontal: theme.space[4],
    marginTop: -1,
    overflow: 'hidden',
  },
  row: {
    minHeight: ROW_HEIGHT,
    borderTopWidth: 1,
    borderTopColor: theme.glass.card.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[3],
    paddingVertical: theme.space[2],
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.45,
  },
  grow: {
    flex: 1,
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  value: {
    maxWidth: '45%',
  },
  section: {
    gap: theme.space[2],
  },
  sectionTitle: {
    paddingHorizontal: theme.space[1],
  },
}));
