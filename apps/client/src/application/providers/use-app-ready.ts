import { useEffect, useState } from 'react';

import { hydratePreferences } from '@/entities/preference';
import { useAppFonts } from '@/shared/ui';

/**
 * `true` cuando la app puede pintarse sin saltos: fuentes cargadas y preferencias aplicadas (tema,
 * idioma, región, modo privado). Mientras tanto la splash nativa sigue visible (en web, el fondo de
 * public/index.html).
 */
export function useAppReady(): boolean {
  const fontsReady = useAppFonts();
  const [preferencesReady, setPreferencesReady] = useState(false);

  useEffect(() => {
    let active = true;
    // Si algo falla al leer lo guardado, se sigue con los valores por defecto.
    void hydratePreferences()
      .catch(() => undefined)
      .then(() => {
        if (active) setPreferencesReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  return fontsReady && preferencesReady;
}
