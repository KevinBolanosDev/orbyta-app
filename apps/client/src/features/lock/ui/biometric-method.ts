import FingerprintPattern from 'lucide-react-native/icons/fingerprint-pattern';
import ScanEye from 'lucide-react-native/icons/scan-eye';
import ScanFace from 'lucide-react-native/icons/scan-face';

import { useTranslation } from '@/shared/i18n';
import type { BiometricKind } from '@/shared/lib';
import type { IconComponent } from '@/shared/ui';

const METHOD_KEYS = {
  faceId: 'lock.biometric.methods.faceId',
  touchId: 'lock.biometric.methods.touchId',
  face: 'lock.biometric.methods.face',
  fingerprint: 'lock.biometric.methods.fingerprint',
  iris: 'lock.biometric.methods.iris',
} as const satisfies Record<BiometricKind, string>;

/** Nombre del método como título de una opción (GLB-11): "Face ID", "Huella digital". */
const TITLE_KEYS = {
  faceId: 'lock.biometric.titles.faceId',
  touchId: 'lock.biometric.titles.touchId',
  face: 'lock.biometric.titles.face',
  fingerprint: 'lock.biometric.titles.fingerprint',
  iris: 'lock.biometric.titles.iris',
} as const satisfies Record<BiometricKind, string>;

const METHOD_ICONS: Record<BiometricKind, IconComponent> = {
  faceId: ScanFace,
  touchId: FingerprintPattern,
  face: ScanFace,
  fingerprint: FingerprintPattern,
  iris: ScanEye,
};

/** Nombre del método para los textos ("Face ID", "tu huella"), como título y su ícono. */
export function useBiometricMethod(kind: BiometricKind | null) {
  const { t } = useTranslation();
  const method = kind ?? 'fingerprint';
  return {
    name: t(METHOD_KEYS[method]),
    title: t(TITLE_KEYS[method]),
    icon: METHOD_ICONS[method],
  };
}
