import { useEffect, useRef, useState } from 'react';
import { AppState, ScrollView, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { usePreferences } from '@/entities/preference';
import { firstName, useCurrentUser } from '@/entities/session';
import {
  forgotPin,
  MessageLine,
  PIN_LENGTH,
  PinDots,
  PinPad,
  useBiometricMethod,
  useBiometricUnlock,
  useUnlockForm,
} from '@/features/lock';
import { useTranslation } from '@/shared/i18n';
import { Button, CoverScreen, Dialog, LevelBadge, RingedAvatar, Text } from '@/shared/ui';

export interface LockPageProps {
  /**
   * La pantalla ya se ve (terminó el arranque) y la app está al frente: aquí se lanza la biometría.
   * Mientras el logo de arranque la tapa, no.
   */
  active: boolean;
}

/**
 * GLB-02 · Bloqueo. Avatar con su nivel, "Hola, <nombre>", los puntos del PIN y el pad. Si la
 * persona activó la biometría y el equipo la tiene, se lanza sola al aparecer y al volver de
 * segundo plano; si falla o se cancela, queda el PIN. Tras 5 fallos hay que esperar (la cuenta
 * regresiva sigue aunque se cierre la app). "¿Olvidaste tu PIN?" cierra la sesión.
 */
export function LockPage({ active }: LockPageProps) {
  const { t } = useTranslation();
  const user = useCurrentUser();
  const showGamification = usePreferences((preferences) => preferences.showGamification);
  const form = useUnlockForm();
  const biometric = useBiometricUnlock();
  const method = useBiometricMethod(biometric.kind);
  const [forgotOpen, setForgotOpen] = useState(false);
  const resumeKey = useResumeKey();

  // La biometría se pide una vez al aparecer y otra cada vez que la app vuelve al frente.
  const { usable, unlock } = biometric;
  useEffect(() => {
    if (active && usable) void unlock();
  }, [active, usable, unlock, resumeKey]);

  const name = user?.name ?? user?.email ?? '';
  // TODO(F9): nivel real del módulo de gamificación (§5.1), como en el Hub.
  const level = 1;

  return (
    <CoverScreen intensity="dimmed">
      <ScrollView contentContainerStyle={styles.content} bounces={false}>
        <View style={styles.header}>
          <RingedAvatar
            name={name}
            size={88}
            badge={
              showGamification ? (
                <LevelBadge
                  level={level}
                  size="s"
                  accessibilityLabel={t('lock.level', { level })}
                />
              ) : undefined
            }
          />
          <Text variant="titleL" accessibilityRole="header" numberOfLines={1}>
            {user?.name
              ? t('lock.greeting', { name: firstName(user.name) })
              : t('lock.greetingNoName')}
          </Text>
          <Text tone="muted">{t('lock.subtitle')}</Text>
        </View>

        <View style={styles.entry}>
          <PinDots
            filled={form.pin.length}
            shakeKey={form.shakeKey}
            error={form.failed}
            accessibilityLabel={t('lock.dots', { count: form.pin.length, total: PIN_LENGTH })}
          />
          <MessageLine text={form.message} />
          <PinPad
            accessibilityLabel={t('lock.pad')}
            backspaceLabel={t('lock.backspace')}
            // Mientras el arranque la tapa no se escribe (en web, el teclado físico llegaría igual).
            disabled={!active || form.waiting || form.checking}
            onDigit={form.pressDigit}
            onBackspace={form.backspace}
            biometric={
              usable
                ? {
                    icon: method.icon,
                    label: t('lock.biometric.unlockWith', { method: method.name }),
                    onPress: () => {
                      void unlock();
                    },
                  }
                : undefined
            }
          />
        </View>

        <Button
          variant="ghost"
          size="s"
          label={t('lock.forgot')}
          onPress={() => {
            setForgotOpen(true);
          }}
          style={styles.forgot}
        />
      </ScrollView>

      <Dialog
        visible={forgotOpen}
        title={t('lock.forgotTitle')}
        message={t('lock.forgotMessage')}
        confirmLabel={t('lock.forgotConfirm')}
        cancelLabel={t('lock.cancel')}
        onConfirm={() => {
          setForgotOpen(false);
          void forgotPin();
        }}
        onCancel={() => {
          setForgotOpen(false);
        }}
      />
    </CoverScreen>
  );
}

/**
 * Sube cada vez que la app vuelve de segundo plano. `inactive` no cuenta: en iOS el propio diálogo
 * de Face ID pasa la app a `inactive`, y contarlo volvería a lanzarlo sin fin al cancelarlo.
 */
function useResumeKey(): number {
  const [key, setKey] = useState(0);
  const wasBackgroundRef = useRef(false);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') wasBackgroundRef.current = true;
      else if (state === 'active' && wasBackgroundRef.current) {
        wasBackgroundRef.current = false;
        setKey((value) => value + 1);
      }
    });
    return () => {
      subscription.remove();
    };
  }, []);
  return key;
}

const styles = StyleSheet.create((theme) => ({
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.space[6],
    paddingVertical: theme.space[8],
  },
  header: {
    alignItems: 'center',
    gap: theme.space[3],
  },
  entry: {
    alignItems: 'center',
    gap: theme.space[2],
  },
  forgot: {
    alignSelf: 'center',
  },
}));
