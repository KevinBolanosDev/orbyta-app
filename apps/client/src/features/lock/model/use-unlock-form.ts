import { useCallback, useEffect, useState } from 'react';

import { useTranslation } from '@/shared/i18n';
import { triggerHaptic } from '@/shared/ui';

import { attemptsLeft, formatWait, remainingLockoutMs, type PinAttempts } from './lock-rules';
import { submitPin, usePinAttempts, type PinResult } from './lock-store';
import { appendPinDigit, PIN_LENGTH, removePinDigit, type PinDigit } from './pin-policy';

/**
 * Milisegundos que faltan de la espera tras fallar el PIN; baja cada segundo y llega a 0 sola.
 * La hora vive en el estado (leerla al pintar haría impuro el render): `refresh` la pone al día
 * justo después de un fallo.
 */
export function useLockoutRemaining(attempts: PinAttempts) {
  const [now, setNow] = useState(() => Date.now());
  const remaining = remainingLockoutMs(attempts, now);
  const waiting = remaining > 0;

  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      clearInterval(timer);
    };
  }, [waiting]);

  const refresh = useCallback(() => {
    setNow(Date.now());
  }, []);
  return { remaining, refresh };
}

/**
 * Estado del PIN en GLB-02: los dígitos escritos, la comprobación al llegar al cuarto, la sacudida
 * y el mensaje (intentos que quedan o la espera con su cuenta regresiva). Mientras hay que esperar,
 * el pad no escribe. "Cambiar PIN" (GLB-11) lo usa para el PIN actual: los fallos cuentan igual.
 */
export function useUnlockForm({ onUnlocked }: { onUnlocked?: () => void } = {}) {
  const { t } = useTranslation();
  const attempts = usePinAttempts();
  const lockout = useLockoutRemaining(attempts);
  const waitMs = lockout.remaining;
  const [pin, setPin] = useState('');
  const [result, setResult] = useState<PinResult | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [checking, setChecking] = useState(false);
  const waiting = waitMs > 0;

  const check = async (value: string) => {
    setChecking(true);
    const next = await submitPin(value);
    setChecking(false);
    if (next === 'ok') {
      onUnlocked?.();
      return;
    }
    lockout.refresh();
    triggerHaptic('error');
    setShakeKey((key) => key + 1);
    setResult(next);
    setPin('');
  };

  const pressDigit = (digit: PinDigit) => {
    if (checking || waiting) return;
    const next = appendPinDigit(pin, digit);
    if (next === pin) return;
    setPin(next);
    setResult(null);
    if (next.length === PIN_LENGTH) void check(next);
  };

  const backspace = () => {
    setPin(removePinDigit(pin));
  };

  let message: string | null = null;
  if (waiting) message = t('lock.wait', { time: formatWait(waitMs) });
  else if (result === 'error') message = t('lock.readError');
  else if (result === 'wrong') {
    const left = attemptsLeft(attempts);
    message = left > 0 ? t('lock.wrong', { count: left }) : t('lock.wrongWait');
  }

  return {
    pin,
    pressDigit,
    backspace,
    shakeKey,
    /** Puntos en rojo tras un fallo, hasta escribir otro dígito. */
    failed: result !== null && result !== 'ok' && pin.length === 0,
    waiting,
    checking,
    message,
  };
}
