import { router } from 'expo-router';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import {
  FormErrorText,
  GoogleButton,
  PasswordField,
  useFieldError,
  useSignInForm,
} from '@/features/auth';
import { useTranslation } from '@/shared/i18n';
import { BrandMark, Button, FormCard, FormScreen, FormTitle, Text, TextField } from '@/shared/ui';

/**
 * GLB-03 · Iniciar sesión. Arriba la marca (BR01 `icons`, 96 px: la variante con íconos no se usa
 * más chica, §11.4), título y subtítulo; la tarjeta con correo y contraseña; abajo, fijos sobre el
 * teclado, "Iniciar sesión", "Continuar con Google" y el enlace a crear cuenta.
 */
export function SignInPage() {
  const { t } = useTranslation();
  const form = useSignInForm();
  const emailError = useFieldError(form.error, 'email');

  return (
    <FormScreen
      footer={
        <>
          <FormErrorText error={form.error} />
          <Button
            label={t('auth.signIn.submit')}
            onPress={() => {
              void form.submit();
            }}
            loading={form.submitting}
            fullWidth
          />
          <GoogleButton
            onPress={() => {
              void form.continueWithGoogle();
            }}
            disabled={form.submitting}
          />
          <View style={styles.switchRow}>
            <Text tone="muted">{t('auth.signIn.noAccount')}</Text>
            <Button
              variant="ghost"
              size="s"
              label={t('auth.signIn.createAccount')}
              onPress={() => {
                router.replace('/sign-up');
              }}
            />
          </View>
        </>
      }
    >
      <BrandMark size={96} variant="icons" entrance={false} />
      <FormTitle title={t('auth.signIn.title')} subtitle={t('auth.signIn.subtitle')} />
      <FormCard>
        <TextField
          label={t('auth.fields.email')}
          value={form.email}
          onChangeText={(value) => {
            form.setEmail(value);
            form.clearError();
          }}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="emailAddress"
          autoComplete="email"
          returnKeyType="next"
          {...(emailError ? { error: emailError } : {})}
        />
        <PasswordField
          label={t('auth.fields.password')}
          value={form.password}
          onChangeText={(value) => {
            form.setPassword(value);
            form.clearError();
          }}
          purpose="current"
          onSubmitEditing={() => {
            void form.submit();
          }}
        />
        <Button
          variant="ghost"
          size="s"
          label={t('auth.signIn.forgot')}
          onPress={() => {
            router.push('/recover-password');
          }}
          style={styles.end}
        />
      </FormCard>
    </FormScreen>
  );
}

const styles = StyleSheet.create((theme) => ({
  end: { alignSelf: 'flex-end' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: theme.space[1],
  },
}));
