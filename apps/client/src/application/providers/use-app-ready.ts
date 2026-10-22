import { useEffect, useState } from 'react';

import { hydratePreferences } from '@/entities/preference';
import { restoreSession } from '@/entities/session';
import { useAppFonts } from '@/shared/ui';

/**
 * `true` cuando la app puede pintarse sin saltos: fuentes cargadas, preferencias aplicadas (tema,
 * idioma, región, modo privado) y sesión restaurada (el guard ya sabe si mostrar el acceso o el
 * Hub). Mientras tanto la splash nativa sigue visible (en web, el fondo de public/index.html).
 */
export function useAppReady(): boolean {
  const fontsReady = useAppFonts();
  const [stateReady, setStateReady] = useState(false);

  useEffect(() => {
    let active = true;
    // Si algo falla al leer lo guardado, se sigue con los valores por defecto y sin sesión
    // (restoreSession nunca lanza).
    void Promise.all([hydratePreferences().catch(() => undefined), restoreSession()]).then(() => {
      if (active) setStateReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  return fontsReady && stateReady;
}
