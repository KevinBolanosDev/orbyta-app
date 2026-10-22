// Web: el navegador no da biometría con expo-local-authentication (su versión web no tiene
// `authenticateAsync`). Se desbloquea solo con el PIN; passkeys/WebAuthn se evalúan en F2.9.
// Misma API que biometrics.ts.

export type BiometricKind = 'faceId' | 'touchId' | 'face' | 'fingerprint' | 'iris';

export interface BiometricSupport {
  available: boolean;
  kind: BiometricKind | null;
}

export const NO_BIOMETRICS: BiometricSupport = { available: false, kind: null };

export interface BiometricPromptTexts {
  promptMessage: string;
  cancelLabel: string;
}

export function getBiometricSupport(): Promise<BiometricSupport> {
  return Promise.resolve(NO_BIOMETRICS);
}

export function authenticateWithBiometrics(_texts: BiometricPromptTexts): Promise<boolean> {
  return Promise.resolve(false);
}
