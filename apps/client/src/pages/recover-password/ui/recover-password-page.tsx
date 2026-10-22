import { router, type Href } from 'expo-router';
import MailCheck from 'lucide-react-native/icons/mail-check';
import RotateCcwKey from 'lucide-react-native/icons/rotate-ccw-key';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { formatCountdown, FormErrorText, useFieldError, useRecoverForm } from '@/features/auth';
import { useTranslation } from '@/shared/i18n';
import { Button, FormScreen, FormTitle, IconTile, Text, TextField } from '@/shared/ui';

/**
 * GLB-05 · Recuperar contraseña. Primero el formulario con el correo; al enviarlo, "Revisa tu
 * correo" con el correo, el vencimiento y el reenvío con cuenta regresiva. Con cuentas locales no
 * hay correo real: en desarrollo aparece el botón para abrir el enlace (ADR 0023).
 */
export function RecoverPasswordPage() {
  const { t } = useTranslation();
  const form = useRecoverForm();
  const emailError = useFieldError(form.error, 'email');
  const back = () => {
    router.replace('/sign-in');
  };

  if (form.sentTo !== null) {
    const devLink = form.devLink;
    return (
      <FormScreen
        footer={
          <>
            <Button label={t('auth.recover.backToSignIn')} onPress={back} fullWidth />
            <Button
              variant="ghost"
              label={
                form.resendIn > 0
                  ? t('auth.recover.resendIn', { time: formatCountdown(form.resendIn) })
                  : t('auth.recover.resend')
              }
              disabled={form.resendIn > 0 || form.submitting}
              onPress={() => {
                void form.resend();
              }}
              fullWidth
            />
          </>
        }
      >
        <View style={styles.sent}>
          <IconTile icon={MailCheck} size={72} />
          <Text variant="titleL" accessibilityRole="header" style={styles.center}>
            {t('auth.recover.sentTitle')}
          </Text>
          <Text tone="muted" style={styles.center}>
            {t('auth.recover.sentMessage', { email: form.sentTo })}
          </Text>
          <Text variant="caption" tone="subtle" style={styles.center}>
            {t('auth.recover.localNote')}
          </Text>
          {__DEV__ && devLink ? (
            <Button
              variant="secondary"
              size="s"
              label={t('auth.recover.devLink')}
              onPress={() => {
                router.push(devLink as Href);
              }}
            />
          ) : null}
        </View>
      </FormScreen>
    );
  }

  return (
    <FormScreen
      backLabel={t('nav.back')}
      onBack={back}
      footer={
        <>
          <FormErrorText error={form.error} />
          <Button
            label={t('auth.recover.submit')}
            onPress={() => {
              void form.submit();
            }}
            loading={form.submitting}
            fullWidth
          />
        </>
      }
    >
      <IconTile icon={RotateCcwKey} />
      <FormTitle title={t('auth.recover.title')} subtitle={t('auth.recover.subtitle')} />
      <TextField
        label={t('auth.fields.recoveryEmail')}
        value={form.email}
        onChangeText={form.setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="emailAddress"
        autoComplete="email"
        returnKeyType="send"
        onSubmitEditing={() => {
          void form.submit();
        }}
        {...(emailError ? { error: emailError } : {})}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create((theme) => ({
  sent: { alignItems: 'center', gap: theme.space[3], paddingTop: theme.space[16] },
  center: { textAlign: 'center' },
}));
