import { useEffect, useState } from 'react';

import { hydratePreferences } from '@/entities/preference';
import { restoreSession } from '@/entities/session';
import { loadLock } from '@/features/lock';
import { useAppFonts } from '@/shared/ui';

export interface AppReadiness {
  /**
   * Fuentes cargadas y preferencias aplicadas (tema, idioma, región, modo privado): se puede quitar
   * la splash nativa y pintar el arranque (GLB-01) sin saltos. Antes, la splash sigue visible (en
   * web, el fondo de public/index.html).
   */
  shellReady: boolean;
  /**
   * Sesión restaurada y PIN leído: el guard ya sabe si mostrar el acceso o el Hub, y la capa de
   * bloqueo si pedir el PIN. Recién entonces se montan las pantallas.
   */
  stateReady: boolean;
}

/** Lo que espera el arranque antes de dejar ver la app. */
export function useAppReady(): AppReadiness {
  const fontsReady = useAppFonts();
  const [preferencesReady, setPreferencesReady] = useState(false);
  const [stateReady, setStateReady] = useState(false);

  useEffect(() => {
    let active = true;
    // Si algo falla al leer lo guardado, se sigue con los valores por defecto y sin sesión
    // (restoreSession y loadLock nunca lanzan).
    void hydratePreferences()
      .catch(() => undefined)
      .then(() => {
        if (active) setPreferencesReady(true);
      });
    void restoreSession()
      .then(async (user) => {
        // Al abrir la app con sesión, si ya hay PIN, se pide antes de mostrar nada.
        if (user) await loadLock(user.id, { lockIfPin: true });
      })
      .then(() => {
        if (active) setStateReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  return { shellReady: fontsReady && preferencesReady, stateReady };
}
