// Feature auth (GL01) — API pública. Formularios de acceso: entrar, crear cuenta, recuperar y
// elegir una contraseña nueva; y los de la cuenta (cambiar el nombre y la contraseña, GLB-15). Los hooks de `model/` validan y llaman a entities/session; las piezas
// de `ui/` son el campo de contraseña con ojo, las reglas en vivo, el botón de Google y el error.
// Lo consumen: pages/sign-in, sign-up, recover-password, reset-password, profile y
// account-security.
export { toFormError, type AuthErrorField, type FormError } from './model/auth-errors';
export {
  formatCountdown,
  RESEND_COOLDOWN_SECONDS,
  useChangePasswordForm,
  useEditNameForm,
  useRecoverForm,
  useResetForm,
  useSignInForm,
  useSignUpForm,
} from './model/use-auth-forms';
export { EditNameSheet } from './ui/edit-name-sheet';
export {
  FormErrorText,
  GoogleButton,
  PasswordField,
  PasswordRulesList,
  useFieldError,
} from './ui/auth-fields';
