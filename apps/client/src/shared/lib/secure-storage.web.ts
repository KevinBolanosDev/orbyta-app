// Web: expo-secure-store no existe en el navegador. Se usa `localStorage`, que NO es seguro: la
// cuenta local de la PWA protege el acceso en este navegador, no los datos (ADR 0023). Con el
// adaptador de Supabase (B1) aquí solo quedará la sesión, como hace el SDK.

function storage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    // Modo privado estricto o almacenamiento bloqueado.
    return undefined;
  }
}

export const secureStorage = {
  get(key: string): Promise<string | null> {
    return Promise.resolve(storage()?.getItem(key) ?? null);
  },
  set(key: string, value: string): Promise<void> {
    storage()?.setItem(key, value);
    return Promise.resolve();
  },
  remove(key: string): Promise<void> {
    storage()?.removeItem(key);
    return Promise.resolve();
  },
};
