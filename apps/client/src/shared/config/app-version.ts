import Constants from 'expo-constants';

/** Versión que ve la persona en "Acerca de" (GLB-09): la de `app.config.ts`. */
export function appVersion(): string {
  return Constants.expoConfig?.version ?? '0.0.0';
}
