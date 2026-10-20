import type { ConfigContext, ExpoConfig } from 'expo/config';

// Config de Expo (nativa y web). La leen: expo start, expo prebuild y los builds de Android/iOS.
// TODO(F0): confirmar el id de la app cuando el dominio esté verificado (plan §17, revisión de marca).
const APP_ID = 'com.gravyx.app';

// Texto base (inglés) del permiso de Face ID; la traducción va en locales/*.json (ADR 0025).
const FACE_ID_USAGE =
  'Gravyx Ascenda uses Face ID to unlock the app and keep your finances private.';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Gravyx Ascenda',
  slug: 'gravyx-ascenda',
  scheme: 'gravyx',
  version: '0.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  // TODO(F9): reemplazar los íconos provisionales por los assets de marca Gravyx Ascenda (design-system.md §11).
  icon: './assets/images/icon.png',
  // Textos del sistema traducidos (InfoPlist.strings en iOS): nombre y permisos (ADR 0025).
  locales: {
    es: './locales/es.json',
    en: './locales/en.json',
  },
  ios: {
    // TODO(ios): verificar bundle id, equipo de firma y membresía de Apple antes de F2.10 (ADR 0026).
    bundleIdentifier: APP_ID,
    supportsTablet: true,
    infoPlist: {
      // NSFaceIDUsageDescription lo ponen los plugins de expo-local-authentication y
      // expo-secure-store (abajo) y se traduce en locales/*.json.
      // TODO(ios): NSCameraUsageDescription y NSPhotoLibraryUsageDescription en F4 (facturas).
      // TODO(ios): universal links (associatedDomains, requiere dominio) y entitlements de APNs (B7).
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: APP_ID,
    adaptiveIcon: {
      backgroundColor: '#0B0B1A',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    // Cada fase agrega los permisos que necesita; los plugins suman los suyos (biometría en F2).
    permissions: [],
    predictiveBackGestureEnabled: false,
  },
  web: {
    // Export estático de una sola página (index.html + JS) para alojar la PWA gratis (plan §11).
    // `single` y no `static`: Expo Router no deja inyectar el CSS de Unistyles tras pre-renderizar
    // (ADR 0012). La plantilla vive en public/index.html (sin parpadeo de tema).
    output: 'single',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        backgroundColor: '#0B0B1A',
        image: './assets/images/splash-icon.png',
        imageWidth: 76,
      },
    ],
    // Biometría del bloqueo (ADR 0024): USE_BIOMETRIC en Android y NSFaceIDUsageDescription en iOS.
    ['expo-local-authentication', { faceIDPermission: FACE_ID_USAGE }],
    // Mismo texto: este plugin también escribe NSFaceIDUsageDescription y no debe pisarlo.
    ['expo-secure-store', { faceIDPermission: FACE_ID_USAGE }],
    // Idiomas que la app soporta: CFBundleLocalizations en iOS e idioma por app en Android 13+.
    ['expo-localization', { supportedLocales: ['es', 'en'] }],
    // CMake 3.31.6 para las rutas largas de Windows (se conserva tras `prebuild --clean`).
    './plugins/with-android-cmake.js',
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
});
