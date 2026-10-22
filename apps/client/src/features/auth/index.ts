// Feature auth (GL01) — API pública. Formularios de acceso: entrar, crear cuenta, recuperar y
// elegir una contraseña nueva. Los hooks de `model/` validan y llaman a entities/session; las piezas
// de `ui/` son el campo de contraseña con ojo, las reglas en vivo, el botón de Google y el error.
// Lo consumen: pages/sign-in, sign-up, recover-password y reset-password.
export { toFormError, type AuthErrorField, type FormError } from './model/auth-errors';
export {
  formatCountdown,
  RESEND_COOLDOWN_SECONDS,
  useRecoverForm,
  useResetForm,
  useSignInForm,
  useSignUpForm,
} from './model/use-auth-forms';
export {
  FormErrorText,
  GoogleButton,
  PasswordField,
  PasswordRulesList,
  useFieldError,
} from './ui/auth-fields';
