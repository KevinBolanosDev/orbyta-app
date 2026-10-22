import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { setPreference, usePreferences } from '@/entities/preference';
import { useCurrentUser } from '@/entities/session';
import { useTranslation } from '@/shared/i18n';
import {
  authenticateWithBiometrics,
  getBiometricSupport,
  NO_BIOMETRICS,
  type BiometricSupport,
} from '@/shared/lib';

import {
  loadLock,
  noteAppState,
  resetLock,
  unlockWithBiometrics,
  useLockStore,
  withAutoLockSuspended,
} from './lock-store';

/**
 * Sigue a la sesión: al entrar con la contraseña lee el PIN de esa cuenta (sin bloquear) y al salir
 * apaga el bloqueo. Empieza con `enabled`: al abrir la app, `useAppReady` lee el PIN junto con la
 * sesión restaurada y bloquea; si este hook también lo leyera, podría ganarle y dejarla abierta.
 */
export function useLockSession(enabled: boolean): void {
  const userId = useCurrentUser()?.id ?? null;
  useEffect(() => {
    if (!enabled) return;
    if (userId === null) {
      resetLock();
      return;
    }
    if (useLockStore.getState().userId !== userId) void loadLock(userId, { lockIfPin: false });
  }, [enabled, userId]);
}

/** Bloqueo automático: avisa al store cuando la app va a segundo plano y cuando vuelve. */
export function useAutoLock(): void {
  const minutes = usePreferences((preferences) => preferences.autoLockMinutes);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      noteAppState(state, minutes);
    });
    return () => {
      subscription.remove();
    };
  }, [minutes]);
}

/** Qué biometría tiene el equipo. Se lee una vez al montar (en web, nunca hay). */
export function useBiometricSupport(): BiometricSupport {
  const [support, setSupport] = useState<BiometricSupport>(NO_BIOMETRICS);
  useEffect(() => {
    let active = true;
    void getBiometricSupport().then((next) => {
      if (active) setSupport(next);
    });
    return () => {
      active = false;
    };
  }, []);
  return support;
}

/** Pide la biometría del sistema con los textos de la app, sin disparar el bloqueo automático. */
export function useBiometricPrompt(): () => Promise<boolean> {
  const { t } = useTranslation();
  return useCallback(
    () =>
      withAutoLockSuspended(() =>
        authenticateWithBiometrics({
          promptMessage: t('lock.biometric.prompt'),
          cancelLabel: t('lock.biometric.cancel'),
        }),
      ),
    [t],
  );
}

/**
 * Interruptor de biometría en GLB-11. Activarla pide identificarse una vez (así se sabe que el
 * equipo la reconoce); apagarla no pide nada. `setEnabled` devuelve si quedó como se pidió.
 */
export function useBiometricSetting() {
  const enabled = usePreferences((preferences) => preferences.biometricUnlock);
  const support = useBiometricSupport();
  const prompt = useBiometricPrompt();
  const setEnabled = useCallback(
    async (next: boolean) => {
      if (next && !(await prompt())) return false;
      setPreference('biometricUnlock', next);
      return true;
    },
    [prompt],
  );
  return {
    available: support.available,
    kind: support.kind,
    enabled: enabled && support.available,
    setEnabled,
  };
}

/**
 * Desbloqueo con biometría en GLB-02: se ofrece si la persona lo activó y el equipo la tiene.
 * `unlock` devuelve `true` si desbloqueó; si falla o se cancela, queda el PIN.
 */
export function useBiometricUnlock() {
  const enabled = usePreferences((preferences) => preferences.biometricUnlock);
  const support = useBiometricSupport();
  const prompt = useBiometricPrompt();
  const unlock = useCallback(async () => {
    const ok = await prompt();
    if (ok) await unlockWithBiometrics();
    return ok;
  }, [prompt]);
  return { usable: enabled && support.available, kind: support.kind, unlock };
}
