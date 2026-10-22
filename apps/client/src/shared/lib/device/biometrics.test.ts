import * as LocalAuthentication from 'expo-local-authentication';

import { authenticateWithBiometrics, biometricKindOf, getBiometricSupport } from './biometrics';

const { AuthenticationType } = LocalAuthentication;
const auth = jest.mocked(LocalAuthentication);

describe('biometrics', () => {
  afterEach(() => {
    auth.hasHardwareAsync.mockResolvedValue(false);
    auth.isEnrolledAsync.mockResolvedValue(false);
    auth.supportedAuthenticationTypesAsync.mockResolvedValue([]);
  });

  it('names the method by platform', () => {
    const face = [AuthenticationType.FACIAL_RECOGNITION];
    const finger = [AuthenticationType.FINGERPRINT];
    expect(biometricKindOf(face, 'ios')).toBe('faceId');
    expect(biometricKindOf(finger, 'ios')).toBe('touchId');
    expect(biometricKindOf([], 'ios')).toBeNull();
    expect(biometricKindOf([...face, ...finger], 'android')).toBe('fingerprint');
    expect(biometricKindOf(face, 'android')).toBe('face');
    expect(biometricKindOf([AuthenticationType.IRIS], 'android')).toBe('iris');
    expect(biometricKindOf([], 'android')).toBeNull();
  });

  it('is available only with a sensor and something enrolled', async () => {
    expect(await getBiometricSupport()).toEqual({ available: false, kind: null });

    auth.hasHardwareAsync.mockResolvedValue(true);
    auth.supportedAuthenticationTypesAsync.mockResolvedValue([AuthenticationType.FINGERPRINT]);
    expect(await getBiometricSupport()).toEqual({ available: false, kind: 'touchId' });

    auth.isEnrolledAsync.mockResolvedValue(true);
    expect(await getBiometricSupport()).toEqual({ available: true, kind: 'touchId' });

    auth.hasHardwareAsync.mockRejectedValue(new Error('no module'));
    expect(await getBiometricSupport()).toEqual({ available: false, kind: null });
  });

  it('asks without the device passcode fallback and never throws', async () => {
    auth.authenticateAsync.mockResolvedValueOnce({ success: true });
    const texts = { promptMessage: 'Desbloquea Gravyx', cancelLabel: 'Usar PIN' };
    expect(await authenticateWithBiometrics(texts)).toBe(true);
    expect(auth.authenticateAsync).toHaveBeenCalledWith({
      ...texts,
      disableDeviceFallback: true,
      fallbackLabel: '',
    });

    auth.authenticateAsync.mockRejectedValueOnce(new Error('busy'));
    expect(await authenticateWithBiometrics(texts)).toBe(false);
  });
});
