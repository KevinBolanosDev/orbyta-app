import { enableAppSwitcherProtectionAsync, preventScreenCaptureAsync } from 'expo-screen-capture';
import { Platform } from 'react-native';

import { isScreenPrivacyEnabled } from '../../config';

// Privacidad de pantalla (ADR 0024). Android: FLAG_SECURE (sin capturas ni grabaciones y la
// miniatura en blanco en recientes). iOS: sin capturas y la app difuminada en el selector de apps.
// En web no aplica (screen-privacy.web.ts).

const PRIVACY_KEY = 'gravyx-privacy';

/** Se llama una vez al arrancar. Si el sistema no lo permite, la app sigue igual. */
export async function protectScreen(): Promise<void> {
  if (!isScreenPrivacyEnabled()) return;
  try {
    await preventScreenCaptureAsync(PRIVACY_KEY);
    if (Platform.OS === 'ios') await enableAppSwitcherProtectionAsync();
  } catch {
    // Sin soporte en este equipo: no hay nada más que hacer.
  }
}
