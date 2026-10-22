import { useState } from 'react';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { setPreference } from '@/entities/preference';
import { useTranslation } from '@/shared/i18n';
import { Button, IconTile, Text, triggerHaptic } from '@/shared/ui';

import { createPin } from '../model/lock-store';
import { appendPinDigit, isWeakPin, PIN_LENGTH, removePinDigit } from '../model/pin-policy';
import { useBiometricPrompt, useBiometricSupport } from '../model/use-lock-hooks';

import { useBiometricMethod } from './biometric-method';
import { PinDots } from './pin-dots';
import { PinPad } from './pin-pad';

type Step = 'create' | 'confirm' | 'biometric';

type SetupMessage =
  'lock.setup.weak' | 'lock.setup.mismatch' | 'lock.setup.saveError' | 'lock.setup.biometricFailed';

export interface PinSetupProps {
  /** El PIN quedó guardado (y la biometría, activada o no). */
  onDone: () => void;
  /**
   * `create`: el primer PIN, y al final ofrece la biometría. `change`: el PIN nuevo de "Cambiar
   * PIN" (GLB-11); la biometría queda como estaba.
   */
  mode?: 'create' | 'change';
}

/**
 * Crear PIN (F2.5): se escribe, se confirma y, si el equipo tiene biometría, se ofrece usarla. Un
 * PIN obvio (0000, 1234) se rechaza. Lo usa la capa de bloqueo tras el primer inicio de sesión y
 * "Cambiar PIN" en Seguridad (GLB-11), después de pedir el actual.
 */
export function PinSetup({ onDone, mode = 'create' }: PinSetupProps) {
  const { t } = useTranslation();
  const support = useBiometricSupport();
  const [step, setStep] = useState<Step>('create');
  const [first, setFirst] = useState('');
  const [pin, setPin] = useState('');
  const [message, setMessage] = useState<SetupMessage | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [saving, setSaving] = useState(false);

  const fail = (key: SetupMessage) => {
    triggerHaptic('error');
    setShakeKey((value) => value + 1);
    setMessage(key);
    setPin('');
  };

  const complete = async (value: string) => {
    if (step === 'create') {
      if (isWeakPin(value)) {
        fail('lock.setup.weak');
        return;
      }
      setFirst(value);
      setPin('');
      setStep('confirm');
      return;
    }
    if (value !== first) {
      fail('lock.setup.mismatch');
      setFirst('');
      setStep('create');
      return;
    }
    setSaving(true);
    try {
      await createPin(value);
    } catch {
      setSaving(false);
      setFirst('');
      setStep('create');
      fail('lock.setup.saveError');
      return;
    }
    setSaving(false);
    triggerHaptic('success');
    if (mode === 'create' && support.available) setStep('biometric');
    else onDone();
  };

  if (step === 'biometric') {
    return <BiometricOffer kind={support.kind} onDone={onDone} />;
  }

  const creating = step === 'create';
  const title = creating
    ? t(mode === 'change' ? 'lock.change.newTitle' : 'lock.setup.createTitle')
    : t('lock.setup.confirmTitle');
  const subtitle = creating
    ? t(mode === 'change' ? 'lock.change.newMessage' : 'lock.setup.createMessage')
    : t('lock.setup.confirmMessage');

  return (
    <View style={styles.column}>
      <View style={styles.heading}>
        <Text variant="titleL" accessibilityRole="header" style={styles.center}>
          {title}
        </Text>
        <Text tone="muted" style={styles.center}>
          {subtitle}
        </Text>
      </View>
      <PinDots
        filled={pin.length}
        shakeKey={shakeKey}
        error={message !== null && pin.length === 0}
        accessibilityLabel={t('lock.dots', { count: pin.length, total: PIN_LENGTH })}
      />
      <MessageLine text={message ? t(message) : null} />
      <PinPad
        accessibilityLabel={t('lock.pad')}
        backspaceLabel={t('lock.backspace')}
        disabled={saving}
        onDigit={(digit) => {
          const next = appendPinDigit(pin, digit);
          if (next === pin) return;
          setPin(next);
          setMessage(null);
          if (next.length === PIN_LENGTH) void complete(next);
        }}
        onBackspace={() => {
          setPin(removePinDigit(pin));
        }}
      />
    </View>
  );
}

/** Paso final: ofrecer la biometría del equipo. Activarla pide identificarse una vez. */
function BiometricOffer({
  kind,
  onDone,
}: {
  kind: Parameters<typeof useBiometricMethod>[0];
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const method = useBiometricMethod(kind);
  const prompt = useBiometricPrompt();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <View style={styles.column}>
      <View style={styles.heading}>
        <IconTile icon={method.icon} />
        <Text variant="titleL" accessibilityRole="header" style={styles.center}>
          {t('lock.setup.biometricTitle', { method: method.name })}
        </Text>
        <Text tone="muted" style={styles.center}>
          {t('lock.setup.biometricMessage')}
        </Text>
      </View>
      <MessageLine text={failed ? t('lock.setup.biometricFailed') : null} />
      <View style={styles.actions}>
        <Button
          label={t('lock.setup.biometricEnable', { method: method.name })}
          loading={busy}
          fullWidth
          onPress={() => {
            setBusy(true);
            setFailed(false);
            void prompt().then((ok) => {
              setBusy(false);
              if (!ok) {
                setFailed(true);
                return;
              }
              setPreference('biometricUnlock', true);
              onDone();
            });
          }}
        />
        <Button
          variant="ghost"
          label={t('lock.setup.biometricSkip')}
          onPress={() => {
            // Con un PIN nuevo, "Ahora no" también apaga la biometría que pudo quedar activada.
            setPreference('biometricUnlock', false);
            onDone();
          }}
          style={styles.skip}
        />
      </View>
    </View>
  );
}

/** Línea de error con alto fijo, para que el pad no salte cuando aparece. */
export function MessageLine({ text }: { text: string | null }) {
  return (
    <View style={styles.message}>
      {text ? (
        <Text
          tone="loss"
          variant="label"
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={styles.center}
        >
          {text}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  column: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    alignItems: 'stretch',
    gap: theme.space[4],
  },
  heading: {
    alignItems: 'center',
    gap: theme.space[2],
  },
  center: {
    textAlign: 'center',
  },
  message: {
    minHeight: 36,
    justifyContent: 'center',
  },
  actions: {
    gap: theme.space[3],
  },
  skip: {
    alignSelf: 'center',
  },
}));
