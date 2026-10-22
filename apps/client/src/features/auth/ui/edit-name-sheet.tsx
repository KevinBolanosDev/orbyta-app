import { useEffect } from 'react';

import { useTranslation } from '@/shared/i18n';
import { BottomSheet, Button, TextField } from '@/shared/ui';

import { useEditNameForm } from '../model/use-auth-forms';

import { FormErrorText, useFieldError } from './auth-fields';

interface EditNameSheetProps {
  visible: boolean;
  onClose: () => void;
}

/** GLB-15 · Cambiar el nombre en una hoja: el campo con el nombre actual y "Guardar". */
export function EditNameSheet({ visible, onClose }: EditNameSheetProps) {
  const { t } = useTranslation();
  const form = useEditNameForm(onClose);
  const nameError = useFieldError(form.error, 'name');
  const { reset } = form;

  // Cada vez que se abre, empieza con el nombre guardado.
  useEffect(() => {
    if (visible) reset();
  }, [visible, reset]);

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      closeLabel={t('common.close')}
      title={t('profile.editName.title')}
      footer={
        <>
          <FormErrorText error={form.error} />
          <Button
            label={t('profile.editName.save')}
            onPress={() => {
              void form.submit();
            }}
            loading={form.submitting}
            fullWidth
          />
        </>
      }
    >
      <TextField
        label={t('auth.fields.name')}
        value={form.name}
        onChangeText={form.setName}
        autoCapitalize="words"
        textContentType="name"
        autoComplete="name"
        returnKeyType="done"
        onSubmitEditing={() => {
          void form.submit();
        }}
        {...(nameError ? { error: nameError } : {})}
      />
    </BottomSheet>
  );
}
