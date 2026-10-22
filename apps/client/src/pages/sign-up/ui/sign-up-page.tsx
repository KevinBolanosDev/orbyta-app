import { router } from 'expo-router';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import {
  FormErrorText,
  GoogleButton,
  PasswordField,
  PasswordRulesList,
  useFieldError,
  useSignUpForm,
} from '@/features/auth';
import { useTranslation } from '@/shared/i18n';
import {
  Button,
  Checkbox,
  FormBrand,
  FormCard,
  FormScreen,
  FormTitle,
  Text,
  TextField,
} from '@/shared/ui';

/**
 * GLB-04 · Crear cuenta: nombre, correo y contraseña con sus reglas en vivo, aceptación de
 * términos y, abajo, "Crear cuenta" y "Continuar con Google". Al crearla se entra directo (las
 * cuentas son locales: no hay correo de confirmación hasta B1).
 */
export function SignUpPage() {
  const { t } = useTranslation();
  const form = useSignUpForm();
  const nameError = useFieldError(form.error, 'name');
  const emailError = useFieldError(form.error, 'email');
  const passwordError = useFieldError(form.error, 'password');

  return (
    <FormScreen
      backLabel={t('nav.back')}
      onBack={() => {
        router.replace('/sign-in');
      }}
      footer={
        <>
          <FormErrorText error={form.error} />
          <Button
            label={t('auth.signUp.submit')}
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
            <Text tone="muted">{t('auth.signUp.haveAccount')}</Text>
            <Button
              variant="ghost"
              size="s"
              label={t('auth.signUp.signIn')}
              onPress={() => {
                router.replace('/sign-in');
              }}
            />
          </View>
        </>
      }
    >
      <FormBrand />
      <FormTitle title={t('auth.signUp.title')} />
      <FormCard>
        <TextField
          label={t('auth.fields.name')}
          value={form.name}
          onChangeText={form.setName}
          autoCapitalize="words"
          textContentType="name"
          autoComplete="name"
          returnKeyType="next"
          {...(nameError ? { error: nameError } : {})}
        />
        <TextField
          label={t('auth.fields.email')}
          value={form.email}
          onChangeText={form.setEmail}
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
          onChangeText={form.setPassword}
          purpose="new"
          error={passwordError}
        />
        <PasswordRulesList rules={form.rules} />
      </FormCard>
      <Checkbox
        checked={form.acceptedTerms}
        onChange={form.setAcceptedTerms}
        label={t('auth.signUp.terms')}
      />
      <View style={styles.links}>
        <Button
          variant="ghost"
          size="s"
          label={t('auth.signUp.readTerms')}
          onPress={() => {
            router.push('/legal/terms');
          }}
        />
        <Button
          variant="ghost"
          size="s"
          label={t('auth.signUp.readPrivacy')}
          onPress={() => {
            router.push('/legal/privacy');
          }}
        />
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create((theme) => ({
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: theme.space[1],
  },
}));
