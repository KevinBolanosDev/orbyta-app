import { router, useLocalSearchParams } from 'expo-router';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import {
  FormErrorText,
  PasswordField,
  PasswordRulesList,
  useFieldError,
  useResetForm,
} from '@/features/auth';
import { useTranslation } from '@/shared/i18n';
import { Button, FormCard, FormScreen, FormTitle, IconTile, Text } from '@/shared/ui';

/**
 * Elegir una contraseña nueva (no está en los wireframes: se arma con las piezas de GLB-04). Se
 * abre desde el enlace de recuperación `gravyx://reset-password?token=…`. Si el enlace venció o ya
 * se usó, ofrece pedir otro.
 */
export function ResetPasswordPage() {
  const { t } = useTranslation();
  const { token } = useLocalSearchParams<{ token?: string }>();
  const form = useResetForm(typeof token === 'string' ? token : '');
  const passwordError = useFieldError(form.error, 'password');
  const linkProblem =
    form.error?.key === 'auth.errors.AUTH_RESET_INVALID' ||
    form.error?.key === 'auth.errors.AUTH_RESET_EXPIRED';
  const toSignIn = () => {
    router.replace('/sign-in');
  };

  if (form.done) {
    return (
      <FormScreen
        footer={<Button label={t('auth.recover.backToSignIn')} onPress={toSignIn} fullWidth />}
      >
        <View style={styles.done}>
          <IconTile icon={ShieldCheck} size={72} />
          <Text variant="titleM" accessibilityRole="header" style={styles.center}>
            {t('auth.reset.done')}
          </Text>
        </View>
      </FormScreen>
    );
  }

  return (
    <FormScreen
      backLabel={t('nav.back')}
      onBack={toSignIn}
      footer={
        <>
          <FormErrorText error={form.error} />
          {linkProblem ? (
            <Button
              variant="secondary"
              label={t('auth.reset.requestAgain')}
              onPress={() => {
                router.replace('/recover-password');
              }}
              fullWidth
            />
          ) : (
            <Button
              label={t('auth.reset.submit')}
              onPress={() => {
                void form.submit();
              }}
              loading={form.submitting}
              fullWidth
            />
          )}
        </>
      }
    >
      <FormTitle title={t('auth.reset.title')} subtitle={t('auth.reset.subtitle')} />
      <FormCard>
        <PasswordField
          label={t('auth.fields.newPassword')}
          value={form.password}
          onChangeText={form.setPassword}
          purpose="new"
          error={passwordError}
        />
        <PasswordRulesList rules={form.rules} />
      </FormCard>
    </FormScreen>
  );
}

const styles = StyleSheet.create((theme) => ({
  done: { alignItems: 'center', gap: theme.space[4], paddingTop: theme.space[16] },
  center: { textAlign: 'center' },
}));
