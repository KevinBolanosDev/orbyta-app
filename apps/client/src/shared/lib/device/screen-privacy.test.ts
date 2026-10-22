import { enableAppSwitcherProtectionAsync, preventScreenCaptureAsync } from 'expo-screen-capture';
import { Platform } from 'react-native';

import { isScreenPrivacyEnabled } from '../../config';

import { protectScreen } from './screen-privacy';

// Si está encendida o no lo decide `isScreenPrivacyEnabled` (probada en env.test.ts).
jest.mock('../../config', () => ({ isScreenPrivacyEnabled: jest.fn(() => false) }));

describe('protectScreen', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('does nothing when it is off (development by default)', async () => {
    await protectScreen();
    expect(preventScreenCaptureAsync).not.toHaveBeenCalled();
  });

  it('blocks captures and blurs the app switcher on iOS', async () => {
    jest.mocked(isScreenPrivacyEnabled).mockReturnValueOnce(true);
    const os = jest.replaceProperty(Platform, 'OS', 'ios');
    await protectScreen();
    os.restore();
    expect(preventScreenCaptureAsync).toHaveBeenCalledWith('gravyx-privacy');
    expect(enableAppSwitcherProtectionAsync).toHaveBeenCalled();
  });

  it('only blocks captures on Android and swallows failures', async () => {
    jest.mocked(isScreenPrivacyEnabled).mockReturnValueOnce(true);
    jest.mocked(preventScreenCaptureAsync).mockRejectedValueOnce(new Error('no flag'));
    const os = jest.replaceProperty(Platform, 'OS', 'android');
    await expect(protectScreen()).resolves.toBeUndefined();
    os.restore();
    expect(enableAppSwitcherProtectionAsync).not.toHaveBeenCalled();
  });
});
