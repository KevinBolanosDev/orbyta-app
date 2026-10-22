// Corre antes de cada archivo de prueba del cliente.
// 1. Mocks oficiales de Unistyles (no existe el módulo nativo Nitro en Jest). Los temas reales se
//    registran solos al importar @repo/ui (src/theme/configure.ts).
// 2. Mock oficial de AsyncStorage, en memoria.
// 3. Reanimated en modo de pruebas (animaciones en JS con los temporizadores de Jest).
// 4. gesture-handler (sus mocks oficiales van en `setupFiles`): al cargar pide a worklets el
//    runtime de UI, que en Jest no existe y lanza "getUIRuntimeHolder is not supported". Se le
//    devuelve vacío (igual que en @repo/ui).
// 5. `useIsFocused` de expo-router: las páginas se prueban también sueltas, sin navegador (donde el
//    hook real lanza). En las pruebas la pantalla siempre está enfocada.
// 6. expo-localization: el dispositivo de las pruebas está en español de Colombia (es-CO, Bogotá),
//    así los textos y formatos son siempre los mismos. Cada prueba puede cambiarlo con `mock…Once`.
// 7. expo-network: el dispositivo de las pruebas tiene red; las pruebas del aviso sin conexión lo
//    cambian con `jest.mocked(useNetworkState).mockReturnValue(…)`.
// 8. expo-battery: sin ahorro de batería; las pruebas que lo necesitan cambian `useLowPowerMode`.
// 9. expo-secure-store: en memoria (no hay Keychain ni Keystore en Jest). Cada archivo de prueba
//    arranca vacío; `__resetSecureStore()` lo vacía entre pruebas.
// 10. expo-crypto: aleatorio y SHA-256 de Node (el módulo nativo no existe en Jest).
// 11. expo-local-authentication: el equipo de las pruebas no tiene biometría; las pruebas del
//     bloqueo la activan con `jest.mocked(…).mockResolvedValue(…)`.
// 12. expo-screen-capture: sin módulo nativo; la privacidad de pantalla no hace nada.
import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';
import { setUpTests } from 'react-native-reanimated';
import 'react-native-unistyles/mocks';

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);
jest.mock('react-native-worklets', () => ({
  ...jest.requireActual<Record<string, unknown>>('react-native-worklets'),
  getUIRuntimeHolder: () => undefined,
}));

jest.mock('expo-localization', () => {
  const locale = {
    languageTag: 'es-CO',
    languageCode: 'es',
    regionCode: 'CO',
    languageRegionCode: 'CO',
    currencyCode: 'COP',
    currencySymbol: '$',
    languageCurrencyCode: 'COP',
    languageCurrencySymbol: '$',
    decimalSeparator: ',',
    digitGroupingSeparator: '.',
    textDirection: 'ltr',
    measurementSystem: 'metric',
    temperatureUnit: 'celsius',
    languageScriptCode: null,
  };
  const calendar = {
    calendar: 'gregory',
    timeZone: 'America/Bogota',
    uses24hourClock: false,
    firstWeekday: 1,
  };
  return {
    getLocales: jest.fn(() => [locale]),
    getCalendars: jest.fn(() => [calendar]),
    useLocales: () => [locale],
    useCalendars: () => [calendar],
  };
});

jest.mock('expo-network', () => ({
  useNetworkState: jest.fn(() => ({ isConnected: true, isInternetReachable: true })),
}));

jest.mock('expo-secure-store', () => {
  const memory = new Map<string, string>();
  return {
    AFTER_FIRST_UNLOCK: 'AFTER_FIRST_UNLOCK',
    getItemAsync: jest.fn((key: string) => Promise.resolve(memory.get(key) ?? null)),
    setItemAsync: jest.fn((key: string, value: string) => {
      memory.set(key, value);
      return Promise.resolve();
    }),
    deleteItemAsync: jest.fn((key: string) => {
      memory.delete(key);
      return Promise.resolve();
    }),
    __resetSecureStore: () => {
      memory.clear();
    },
  };
});

jest.mock('expo-crypto', () => {
  // Tipos mínimos: el cliente no usa los tipos de Node.
  const nodeCrypto = jest.requireActual<{
    randomBytes: (count: number) => Uint8Array;
    getRandomValues: <T extends Uint8Array>(array: T) => T;
    createHash: (name: string) => {
      update: (data: string) => { digest: (encoding: 'hex') => string };
    };
  }>('crypto');
  return {
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    getRandomBytes: (count: number) => new Uint8Array(nodeCrypto.randomBytes(count)),
    getRandomValues: <T extends Uint8Array>(array: T) => nodeCrypto.getRandomValues(array),
    digestStringAsync: (_algorithm: string, data: string) =>
      Promise.resolve(nodeCrypto.createHash('sha256').update(data).digest('hex')),
  };
});

jest.mock('expo-battery', () => ({ useLowPowerMode: jest.fn(() => false) }));

jest.mock('expo-local-authentication', () => ({
  AuthenticationType: { FINGERPRINT: 1, FACIAL_RECOGNITION: 2, IRIS: 3 },
  hasHardwareAsync: jest.fn(() => Promise.resolve(false)),
  isEnrolledAsync: jest.fn(() => Promise.resolve(false)),
  supportedAuthenticationTypesAsync: jest.fn(() => Promise.resolve([])),
  authenticateAsync: jest.fn(() => Promise.resolve({ success: false, error: 'user_cancel' })),
}));

jest.mock('expo-screen-capture', () => ({
  preventScreenCaptureAsync: jest.fn(() => Promise.resolve()),
  enableAppSwitcherProtectionAsync: jest.fn(() => Promise.resolve()),
}));

jest.mock('expo-router', () => ({
  ...jest.requireActual<Record<string, unknown>>('expo-router'),
  useIsFocused: () => true,
}));

setUpTests();
