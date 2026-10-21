import { useLowPowerMode as useSystemLowPowerMode } from 'expo-battery';

import { useLowPowerMode } from './use-low-power-mode';
import { useLowPowerMode as useWebLowPowerMode } from './use-low-power-mode.web';

describe('useLowPowerMode', () => {
  it('follows the system battery saver on native', () => {
    jest.mocked(useSystemLowPowerMode).mockReturnValueOnce(true);
    expect(useLowPowerMode()).toBe(true);
  });

  it('never reports battery saver on web', () => {
    expect(useWebLowPowerMode()).toBe(false);
  });
});
