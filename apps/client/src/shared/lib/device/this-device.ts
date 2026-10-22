import * as Device from 'expo-device';
import { Platform } from 'react-native';

// Qué equipo es este, para la fila "Este equipo" de las sesiones (GLB-11). En nativo, el modelo
// ("Pixel 7", "iPhone 15"); en web, el navegador y el sistema ("Chrome en Windows").

export type DeviceKind = 'phone' | 'tablet' | 'desktop';

export interface ThisDevice {
  /** Modelo del teléfono o tableta; `null` en web o si el sistema no lo informa. */
  model: string | null;
  /** Navegador, solo en web. */
  browser: string | null;
  /** Sistema operativo ("Android", "iOS", "Windows"). */
  os: string | null;
  kind: DeviceKind;
}

// El orden importa: Edge y Opera también dicen "Chrome", y Chrome también dice "Safari".
const BROWSERS = [
  ['Edg/', 'Edge'],
  ['OPR/', 'Opera'],
  ['Firefox/', 'Firefox'],
  ['Chrome/', 'Chrome'],
  ['Safari/', 'Safari'],
] as const;

export function browserFromUserAgent(userAgent: string): string | null {
  return BROWSERS.find(([token]) => userAgent.includes(token))?.[1] ?? null;
}

function kindOf(type: Device.DeviceType | null): DeviceKind {
  if (type === Device.DeviceType.TABLET) return 'tablet';
  if (type === Device.DeviceType.DESKTOP) return 'desktop';
  return 'phone';
}

/** expo-device devuelve `''` en web cuando no sabe el sistema. */
const known = (value: string | null): string | null => (value === '' ? null : value);

export function thisDevice(): ThisDevice {
  const web = Platform.OS === 'web';
  const userAgent = (globalThis as { navigator?: { userAgent?: string } }).navigator?.userAgent;
  return {
    model: web ? null : known(Device.modelName),
    browser: web ? browserFromUserAgent(userAgent ?? '') : null,
    os: known(Device.osName),
    kind: kindOf(Device.deviceType),
  };
}
