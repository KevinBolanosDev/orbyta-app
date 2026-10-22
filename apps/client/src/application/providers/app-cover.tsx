import { useCallback, useState, type ReactNode } from 'react';
import { Modal, StyleSheet as NativeStyleSheet, View } from 'react-native';

import { useAutoLock, useLockSession, useLockStatus } from '@/features/lock';
import { LockPage, PinSetupPage } from '@/pages/lock';
import { StartupPage } from '@/pages/startup';
import { OverlaysHidden } from '@/shared/ui';

const ignoreBack = () => undefined;

/**
 * Capa que tapa la app: primero el arranque (GLB-01) y, si hace falta, el bloqueo (GLB-02) o crear
 * el PIN. Es un `Modal` para quedar encima de todo, también de una hoja o un diálogo que hayan
 * quedado abiertos al ir a segundo plano. Las pantallas de abajo siguen montadas: al desbloquear se
 * vuelve a donde se estaba. El arranque va encima del bloqueo, así al desvanecerse lo deja ver.
 * Atrás (Android) no la cierra. Mientras tapa, las hojas y diálogos de las pantallas se esconden: una
 * que se abriera ahora (un enlace a `/settings/language` al arrancar bloqueada) quedaría encima.
 * Vuelven al desbloquear.
 */
export function AppCover({ stateReady, children }: { stateReady: boolean; children: ReactNode }) {
  // Hasta restaurar la sesión, `useAppReady` es quien lee el PIN (y bloquea si lo hay).
  useLockSession(stateReady);
  useAutoLock();
  const status = useLockStatus();
  const [startupDone, setStartupDone] = useState(false);
  const onStartupDone = useCallback(() => {
    setStartupDone(true);
  }, []);

  const visible = !startupDone || status === 'locked' || status === 'setup';

  return (
    <>
      <OverlaysHidden hidden={visible}>{stateReady ? children : null}</OverlaysHidden>
      <Modal
        visible={visible}
        transparent
        animationType="none"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={ignoreBack}
      >
        <View style={NativeStyleSheet.absoluteFill}>
          {status === 'locked' ? <LockPage active={startupDone} /> : null}
          {status === 'setup' ? <PinSetupPage /> : null}
        </View>
        {startupDone ? null : <StartupPage ready={stateReady} onDone={onStartupDone} />}
      </Modal>
    </>
  );
}
