import { router } from 'expo-router';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { useTranslation } from '@/shared/i18n';
import { IconButton, Text } from '@/shared/ui';

interface ScreenHeaderProps {
  title: string;
  /** Qué hacer al volver; por defecto, atrás o, si no hay historial (deep link), el inicio. */
  onBack?: () => void;
  /** Acción a la derecha (GLB-15: el engranaje que abre la configuración). */
  action?: ReactNode;
}

/** Atrás: la pantalla anterior si existe y, si se abrió por un enlace directo, el inicio. */
export function goBackOrHome(): void {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/**
 * Encabezado de las pantallas que se abren encima de los módulos (perfil, configuración, búsqueda):
 * botón de atrás, título y, si hace falta, una acción a la derecha. Respeta el área segura de arriba.
 */
export function ScreenHeader({ title, onBack = goBackOrHome, action }: ScreenHeaderProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.header}>
      <IconButton icon={ArrowLeft} accessibilityLabel={t('nav.back')} onPress={onBack} />
      <Text variant="titleL" accessibilityRole="header" numberOfLines={1} style={styles.title}>
        {title}
      </Text>
      {action}
    </View>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[3],
    paddingTop: rt.insets.top + theme.space[2],
    paddingHorizontal: theme.layout.screenGutter,
    paddingBottom: theme.space[2],
  },
  title: { flex: 1 },
}));
