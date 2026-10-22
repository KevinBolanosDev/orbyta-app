import { useCallback, useEffect, useState } from 'react';

import {
  AuthError,
  changePassword,
  isStrongPassword,
  isValidEmail,
  passwordRules,
  requestPasswordReset,
  resetPassword,
  signIn,
  signInWithGoogle,
  signUp,
  updateName,
  useCurrentUser,
} from '@/entities/session';

import { toFormError, type FormError } from './auth-errors';

// Estado y envío de cada formulario de acceso (GL01). Las páginas pintan los campos y los botones;
// estos hooks validan, llaman a la sesión y traducen los errores a un campo. Al entrar o
// registrarse, el guard de rutas lleva solo al Hub (no hace falta navegar).

/** Segundos de espera entre reenvíos del enlace (el límite habitual de Supabase Auth, B1). */
export const RESEND_COOLDOWN_SECONDS = 60;

function useSubmit() {
  const [error, setError] = useState<FormError | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const run = useCallback(async (task: () => Promise<void>) => {
    setSubmitting(true);
    setError(null);
    try {
      await task();
    } catch (caught) {
      setError(toFormError(caught));
    } finally {
      setSubmitting(false);
    }
  }, []);

  return { error, setError, submitting, run };
}

/** GLB-03 · Iniciar sesión. */
export function useSignInForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { error, setError, submitting, run } = useSubmit();

  const submit = () =>
    run(async () => {
      if (!isValidEmail(email)) throw new AuthError('AUTH_INVALID_EMAIL');
      if (password === '') throw new AuthError('AUTH_INVALID_CREDENTIALS');
      await signIn(email, password);
    });

  const continueWithGoogle = () =>
    run(async () => {
      await signInWithGoogle();
    });

  return {
    email,
    setEmail,
    password,
    setPassword,
    error,
    clearError: () => {
      setError(null);
    },
    submitting,
    submit,
    continueWithGoogle,
  };
}

/** GLB-04 · Crear cuenta, con las reglas de la contraseña en vivo. */
export function useSignUpForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const { error, setError, submitting, run } = useSubmit();

  const submit = () =>
    run(async () => {
      if (name.trim() === '') throw new AuthError('AUTH_INVALID_NAME');
      if (!isValidEmail(email)) throw new AuthError('AUTH_INVALID_EMAIL');
      if (!isStrongPassword(password)) throw new AuthError('AUTH_WEAK_PASSWORD');
      if (!acceptedTerms) {
        setError({ field: 'form', key: 'auth.errors.termsRequired' });
        return;
      }
      await signUp({ name, email, password });
    });

  const continueWithGoogle = () =>
    run(async () => {
      await signInWithGoogle();
    });

  return {
    name,
    setName,
    email,
    setEmail,
    password,
    setPassword,
    rules: passwordRules(password),
    acceptedTerms,
    setAcceptedTerms,
    error,
    submitting,
    submit,
    continueWithGoogle,
  };
}

/** Cuenta regresiva en segundos (para "Reenviar en 0:45"). */
function useCountdown() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => {
      setSeconds((value) => value - 1);
    }, 1000);
    return () => {
      clearTimeout(timer);
    };
  }, [seconds]);
  return { seconds, start: setSeconds };
}

/** "0:45": minutos y segundos de la espera para reenviar. */
export function formatCountdown(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${String(minutes)}:${String(rest).padStart(2, '0')}`;
}

/** GLB-05 · Recuperar contraseña: formulario y luego "Revisa tu correo" con reenvío. */
export function useRecoverForm() {
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [devLink, setDevLink] = useState<string | null>(null);
  const countdown = useCountdown();
  const { error, submitting, run } = useSubmit();

  const send = (address: string) =>
    run(async () => {
      if (!isValidEmail(address)) throw new AuthError('AUTH_INVALID_EMAIL');
      const result = await requestPasswordReset(address);
      setSentTo(address.trim());
      setDevLink(result.devLink ?? null);
      countdown.start(RESEND_COOLDOWN_SECONDS);
    });

  return {
    email,
    setEmail,
    sentTo,
    devLink,
    resendIn: countdown.seconds,
    error,
    submitting,
    submit: () => send(email),
    resend: () => (sentTo ? send(sentTo) : Promise.resolve()),
  };
}

/** Elegir una contraseña nueva con el token del enlace. */
export function useResetForm(token: string) {
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);
  const { error, submitting, run } = useSubmit();

  const submit = () =>
    run(async () => {
      if (!isStrongPassword(password)) throw new AuthError('AUTH_WEAK_PASSWORD');
      await resetPassword(token, password);
      setDone(true);
    });

  return {
    password,
    setPassword,
    rules: passwordRules(password),
    done,
    error,
    submitting,
    submit,
  };
}

/** GLB-15 · Cambiar el nombre de la cuenta (hoja del perfil). `onSaved` cierra la hoja. */
export function useEditNameForm(onSaved: () => void) {
  const user = useCurrentUser();
  const [name, setName] = useState(user?.name ?? '');
  const { error, setError, submitting, run } = useSubmit();

  const submit = () =>
    run(async () => {
      if (name.trim() === '') throw new AuthError('AUTH_INVALID_NAME');
      await updateName(name);
      onSaved();
    });

  /** Al abrir la hoja otra vez, empieza con el nombre actual y sin error. */
  const savedName = user?.name ?? '';
  const reset = useCallback(() => {
    setName(savedName);
    setError(null);
  }, [savedName, setError]);

  return { name, setName, error, submitting, submit, reset };
}

/**
 * GLB-15 · "Correo y contraseña": cambiar la contraseña con la actual. Una cuenta que solo entra con
 * Google no tiene contraseña: crea la primera sin la actual.
 */
export function useChangePasswordForm() {
  const user = useCurrentUser();
  const hasPassword = user?.providers.includes('password') ?? false;
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [done, setDone] = useState(false);
  const { error, setError, submitting, run } = useSubmit();

  const submit = () =>
    run(async () => {
      if (hasPassword && current === '') {
        throw new AuthError('AUTH_INVALID_CREDENTIALS');
      }
      if (!isStrongPassword(next)) throw new AuthError('AUTH_WEAK_PASSWORD');
      setDone(false);
      await changePassword(hasPassword ? current : null, next);
      setCurrent('');
      setNext('');
      setDone(true);
    }).then(() => {
      // La actual equivocada se muestra en su campo, no arriba del botón.
      setError((value) =>
        value?.key === 'auth.errors.AUTH_INVALID_CREDENTIALS'
          ? { field: 'currentPassword', key: 'auth.errors.currentPasswordWrong' }
          : value,
      );
    });

  return {
    email: user?.email ?? '',
    hasPassword,
    current,
    setCurrent: (value: string) => {
      setCurrent(value);
      setDone(false);
    },
    next,
    setNext: (value: string) => {
      setNext(value);
      setDone(false);
    },
    rules: passwordRules(next),
    error,
    clearError: () => {
      setError(null);
    },
    submitting,
    done,
    submit,
  };
}
