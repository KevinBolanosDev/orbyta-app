import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { IconButton } from '@repo/ui';

interface FormScreenProps {
  /** Botón de atrás arriba a la izquierda (GLB-04, GLB-05). Sin él, no se muestra. */
  onBack?: () => void;
  backLabel?: string;
  children: ReactNode;
  /** Acciones fijas abajo, encima del teclado (§6.1: el botón de guardar no se esconde). */
  footer?: ReactNode;
}

/**
 * Pantalla de formulario fuera del shell (acceso: entrar, registrarse, recuperar): áreas seguras,
 * contenido con scroll y las acciones fijas abajo que suben con el teclado. El fondo lo pone el
 * navegador del grupo (aurora atenuada, §3.3).
 */
export function FormScreen({ onBack, backLabel, children, footer }: FormScreenProps) {
  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.column}>
          {onBack && backLabel ? (
            <IconButton icon={ArrowLeft} accessibilityLabel={backLabel} onPress={onBack} />
          ) : null}
          {children}
        </View>
      </ScrollView>
      {footer ? (
        <View style={styles.footer}>
          <View style={styles.column}>{footer}</View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  root: { flex: 1 },
  scroll: { flex: 1 },
  content: {
    paddingTop: rt.insets.top + theme.space[4],
    paddingBottom: theme.space[6],
    paddingHorizontal: theme.layout.screenGutter,
  },
  column: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    gap: theme.space[4],
  },
  footer: {
    paddingHorizontal: theme.layout.screenGutter,
    paddingTop: theme.space[3],
    paddingBottom: rt.insets.bottom + theme.space[4],
  },
}));
