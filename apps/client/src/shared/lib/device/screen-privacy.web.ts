// Web: el navegador no deja bloquear capturas ni ocultar la pestaña. Misma API que screen-privacy.ts.
export function protectScreen(): Promise<void> {
  return Promise.resolve();
}
