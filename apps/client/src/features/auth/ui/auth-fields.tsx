import Circle from 'lucide-react-native/icons/circle';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import { useState } from 'react';
import { View, type TextInputProps } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { StyleSheet } from 'react-native-unistyles';

import type { PasswordRules } from '@/entities/session';
import { useTranslation } from '@/shared/i18n';
import { Button, Icon, IconButton, Text, TextField, type IconComponent } from '@/shared/ui';

import type { FormError } from '../model/auth-errors';

interface PasswordFieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  /** `current`: entrar (autocompleta lo guardado) · `new`: registrarse o restablecer. */
  purpose: 'current' | 'new';
  error?: string | undefined;
  onSubmitEditing?: TextInputProps['onSubmitEditing'];
}

/**
 * Contraseña con el botón de ojo para mostrarla (GLB-03/04). Autocompletado del llavero en iOS
 * (`textContentType`) y del gestor de contraseñas en Android y web (`autoComplete`).
 */
export function PasswordField({
  label,
  value,
  onChangeText,
  purpose,
  error,
  onSubmitEditing,
}: PasswordFieldProps) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      label={label}
      value={value}
      onChangeText={onChangeText}
      placeholder={t('auth.fields.passwordPlaceholder')}
      secureTextEntry={!visible}
      autoCapitalize="none"
      autoCorrect={false}
      textContentType={purpose === 'new' ? 'newPassword' : 'password'}
      autoComplete={purpose === 'new' ? 'new-password' : 'current-password'}
      returnKeyType="go"
      {...(onSubmitEditing ? { onSubmitEditing } : {})}
      {...(error ? { error } : {})}
      suffix={
        <IconButton
          icon={visible ? EyeOff : Eye}
          variant="plain"
          tone="muted"
          selected={visible}
          accessibilityLabel={
            visible ? t('auth.fields.hidePassword') : t('auth.fields.showPassword')
          }
          onPress={() => {
            setVisible((current) => !current);
          }}
        />
      }
    />
  );
}

/** Reglas de la contraseña con su check en vivo (GLB-04). */
export function PasswordRulesList({ rules }: { rules: PasswordRules }) {
  const { t } = useTranslation();
  const items = [
    { key: 'length', met: rules.length },
    { key: 'number', met: rules.number },
    { key: 'symbol', met: rules.symbol },
  ] as const;
  return (
    <View accessibilityLabel={t('auth.rules.title')} style={styles.rules}>
      {items.map(({ key, met }) => (
        <View
          key={key}
          accessible
          accessibilityLabel={`${t(`auth.rules.${key}`)}: ${met ? t('auth.rules.met') : t('auth.rules.missing')}`}
          style={styles.rule}
        >
          <Icon icon={met ? CircleCheck : Circle} size="inline" tone={met ? 'gain' : 'muted'} />
          <Text variant="caption" tone={met ? 'gain' : 'muted'}>
            {t(`auth.rules.${key}`)}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Error de todo el formulario (credenciales, almacenamiento, términos), arriba de los botones. */
export function FormErrorText({ error }: { error: FormError | null }) {
  const { t } = useTranslation();
  if (error?.field !== 'form') return null;
  return (
    <Text tone="loss" accessibilityRole="alert" accessibilityLiveRegion="polite">
      {t(error.key)}
    </Text>
  );
}

/** Mensaje de un campo, o `undefined` si el error es de otro campo. */
export function useFieldError(error: FormError | null, field: FormError['field']) {
  const { t } = useTranslation();
  return error?.field === field ? t(error.key) : undefined;
}

/**
 * La "G" de Google con sus cuatro colores oficiales (Lucide no tiene logos de marca). Recibe el
 * tamaño como cualquier ícono; el color no aplica.
 */
function GoogleGlyph({ size = 20 }: { size?: number | string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <Path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <Path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <Path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </Svg>
  );
}

/** "Continuar con Google": botón secundario de vidrio con la G a color (GLB-03/04). */
export function GoogleButton({ onPress, disabled }: { onPress: () => void; disabled: boolean }) {
  const { t } = useTranslation();
  return (
    <Button
      variant="secondary"
      // Button pinta íconos de Lucide; la G cumple su misma forma (recibe `size`).
      icon={GoogleGlyph as unknown as IconComponent}
      label={t('auth.google')}
      onPress={onPress}
      disabled={disabled}
      fullWidth
    />
  );
}

const styles = StyleSheet.create((theme) => ({
  rules: { gap: theme.space[1] },
  rule: { flexDirection: 'row', alignItems: 'center', gap: theme.space[2] },
}));
