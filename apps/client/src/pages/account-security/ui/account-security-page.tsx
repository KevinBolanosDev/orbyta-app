import Mail from 'lucide-react-native/icons/mail';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import {
  FormErrorText,
  PasswordField,
  PasswordRulesList,
  useChangePasswordForm,
  useFieldError,
} from '@/features/auth';
import { useTranslation } from '@/shared/i18n';
import { Button, FormCard, ScreenScroll, SettingsGroup, SettingsRow, Text } from '@/shared/ui';
import { ScreenHeader } from '@/widgets/screen-header';

/**
 * GLB-15 · "Correo y contraseña". El correo se ve pero no se cambia (llega en B1, con la cuenta en
 * la nube). La contraseña se cambia con la actual; una cuenta que solo entra con Google crea la
 * primera.
 */
export function AccountSecurityPage() {
  const { t } = useTranslation();
  const form = useChangePasswordForm();
  const currentError = useFieldError(form.error, 'currentPassword');
  const nextError = useFieldError(form.error, 'password');

  return (
    <View style={styles.page}>
      <ScreenHeader title={t('profile.security.title')} />
      <ScreenScroll narrow>
        <View style={styles.email}>
          <SettingsGroup>
            <SettingsRow icon={Mail} title={t('profile.security.email')} subtitle={form.email} />
          </SettingsGroup>
          <Text variant="caption" tone="muted" style={styles.note}>
            {t('profile.security.emailNote')}
          </Text>
        </View>

        <FormCard>
          <Text variant="titleS" accessibilityRole="header">
            {t('profile.security.password')}
          </Text>
          {form.hasPassword ? (
            <PasswordField
              label={t('profile.security.current')}
              value={form.current}
              onChangeText={(value) => {
                form.setCurrent(value);
                form.clearError();
              }}
              purpose="current"
              {...(currentError ? { error: currentError } : {})}
            />
          ) : (
            <Text tone="muted">{t('profile.security.createNote')}</Text>
          )}
          <PasswordField
            label={t('profile.security.next')}
            value={form.next}
            onChangeText={(value) => {
              form.setNext(value);
              form.clearError();
            }}
            purpose="new"
            onSubmitEditing={() => {
              void form.submit();
            }}
            {...(nextError ? { error: nextError } : {})}
          />
          <PasswordRulesList rules={form.rules} />
        </FormCard>

        <FormErrorText error={form.error} />
        {form.done ? (
          <Text tone="gain" accessibilityRole="alert" accessibilityLiveRegion="polite">
            {t('profile.security.done')}
          </Text>
        ) : null}
        <Button
          label={form.hasPassword ? t('profile.security.save') : t('profile.security.create')}
          onPress={() => {
            void form.submit();
          }}
          loading={form.submitting}
          fullWidth
        />
      </ScreenScroll>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  page: { flex: 1 },
  email: { gap: theme.space[2] },
  note: { paddingHorizontal: theme.space[1] },
}));
