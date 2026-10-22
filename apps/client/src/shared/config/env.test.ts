import { env, isDevCatalogEnabled, isScreenPrivacyEnabled } from './env';

describe('isDevCatalogEnabled', () => {
  it('is enabled in development', () => {
    expect(isDevCatalogEnabled(true)).toBe(true);
  });

  it('follows EXPO_PUBLIC_DEV_CATALOG outside development', () => {
    expect(isDevCatalogEnabled(false)).toBe(env.devCatalog);
  });
});

describe('isScreenPrivacyEnabled', () => {
  it('is on in release and off in development by default', () => {
    expect(isScreenPrivacyEnabled(false, undefined)).toBe(true);
    expect(isScreenPrivacyEnabled(true, undefined)).toBe(false);
  });

  it('follows EXPO_PUBLIC_SCREEN_PRIVACY when it is set', () => {
    expect(isScreenPrivacyEnabled(true, '1')).toBe(true);
    expect(isScreenPrivacyEnabled(false, '0')).toBe(false);
  });
});
