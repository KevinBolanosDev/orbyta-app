import { useState } from 'react';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { useTranslation } from '@/shared/i18n';
import { Text } from '@/shared/ui';

import { PIN_LENGTH } from '../model/pin-policy';
import { useUnlockForm } from '../model/use-unlock-form';

import { PinDots } from './pin-dots';
import { PinPad } from './pin-pad';
import { MessageLine, PinSetup } from './pin-setup';

/**
 * "Cambiar PIN" (GLB-11, GL02): primero el PIN actual, con los mismos intentos y la misma espera
 * que el bloqueo; después el nuevo, escrito dos veces. La biometría queda como estaba.
 */
export function ChangePin({ onDone }: { onDone: () => void }) {
  const [confirmed, setConfirmed] = useState(false);
  if (confirmed) return <PinSetup mode="change" onDone={onDone} />;
  return (
    <CurrentPin
      onConfirmed={() => {
        setConfirmed(true);
      }}
    />
  );
}

function CurrentPin({ onConfirmed }: { onConfirmed: () => void }) {
  const { t } = useTranslation();
  const form = useUnlockForm({ onUnlocked: onConfirmed });

  return (
    <View style={styles.column}>
      <View style={styles.heading}>
        <Text variant="titleL" accessibilityRole="header" style={styles.center}>
          {t('lock.change.currentTitle')}
        </Text>
        <Text tone="muted" style={styles.center}>
          {t('lock.change.currentMessage')}
        </Text>
      </View>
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
        disabled={form.waiting || form.checking}
        onDigit={form.pressDigit}
        onBackspace={form.backspace}
      />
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
}));
