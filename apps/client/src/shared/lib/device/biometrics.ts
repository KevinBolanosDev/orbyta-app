import {
  authenticateAsync,
  AuthenticationType,
  hasHardwareAsync,
  isEnrolledAsync,
  supportedAuthenticationTypesAsync,
} from 'expo-local-authentication';
import { Platform } from 'react-native';

// Biometría del sistema para desbloquear (ADR 0024). Es una puerta local: no reemplaza la sesión.
// En web no hay biometría (biometrics.web.ts): se desbloquea solo con el PIN.

/** Qué método ofrece el equipo; da la etiqueta ("Face ID", "tu huella") y el ícono. */
export type BiometricKind = 'faceId' | 'touchId' | 'face' | 'fingerprint' | 'iris';

export interface BiometricSupport {
  /** Hay sensor y la persona registró al menos una huella o un rostro. */
  available: boolean;
  kind: BiometricKind | null;
}

export const NO_BIOMETRICS: BiometricSupport = { available: false, kind: null };

/** En iOS se llaman Face ID y Touch ID; en Android la huella va primero (es lo más común). */
export function biometricKindOf(
  types: readonly AuthenticationType[],
  os: string = Platform.OS,
): BiometricKind | null {
  const face = types.includes(AuthenticationType.FACIAL_RECOGNITION);
  const finger = types.includes(AuthenticationType.FINGERPRINT);
  if (os === 'ios') return face ? 'faceId' : finger ? 'touchId' : null;
  if (finger) return 'fingerprint';
  if (face) return 'face';
  return types.includes(AuthenticationType.IRIS) ? 'iris' : null;
}

export async function getBiometricSupport(): Promise<BiometricSupport> {
  try {
    const [hardware, enrolled, types] = await Promise.all([
      hasHardwareAsync(),
      isEnrolledAsync(),
      supportedAuthenticationTypesAsync(),
    ]);
    const kind = biometricKindOf(types);
    return { available: hardware && enrolled && kind !== null, kind };
  } catch {
    return NO_BIOMETRICS;
  }
}

export interface BiometricPromptTexts {
  /** Título del diálogo del sistema ("Desbloquea Gravyx"). */
  promptMessage: string;
  /** Botón para salir del diálogo ("Usar PIN"). */
  cancelLabel: string;
}

/**
 * Pide la biometría. Si falla o se cancela, el respaldo es nuestro PIN, no el código del teléfono
 * (`disableDeviceFallback`). `true` solo si la persona se identificó.
 */
export async function authenticateWithBiometrics(texts: BiometricPromptTexts): Promise<boolean> {
  try {
    const result = await authenticateAsync({
      ...texts,
      disableDeviceFallback: true,
      fallbackLabel: '',
    });
    return result.success;
  } catch {
    return false;
  }
}
