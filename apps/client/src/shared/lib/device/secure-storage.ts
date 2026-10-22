import * as SecureStore from 'expo-secure-store';

// Almacenamiento de secretos del dispositivo (ADR 0023/0024): cuentas locales, sesión y PIN.
// Android: Keystore; iOS: Keychain con AFTER_FIRST_UNLOCK (disponible después del primer
// desbloqueo del teléfono, también en segundo plano). Web: ver secure-storage.web.ts.
// No guarda valores grandes: secure-store avisa por encima de ~2 KB por clave.

const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
};

export const secureStorage = {
  get(key: string): Promise<string | null> {
    return SecureStore.getItemAsync(key, OPTIONS);
  },
  set(key: string, value: string): Promise<void> {
    return SecureStore.setItemAsync(key, value, OPTIONS);
  },
  remove(key: string): Promise<void> {
    return SecureStore.deleteItemAsync(key, OPTIONS);
  },
};
