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

const METHOD_ICONS: Record<BiometricKind, IconComponent> = {
  faceId: ScanFace,
  touchId: FingerprintPattern,
  face: ScanFace,
  fingerprint: FingerprintPattern,
  iris: ScanEye,
};

/** Nombre del método para los textos ("Face ID", "tu huella") y su ícono. */
export function useBiometricMethod(kind: BiometricKind | null) {
  const { t } = useTranslation();
  const method = kind ?? 'fingerprint';
  return { name: t(METHOD_KEYS[method]), icon: METHOD_ICONS[method] };
}
