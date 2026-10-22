import { createContext, use, type ReactNode } from 'react';

const OverlaysHiddenContext = createContext(false);

/**
 * Mientras `hidden`, las hojas (P24) y diálogos (P25) de adentro se esconden; siguen abiertos y
 * vuelven al quitarlo. La app lo usa para que nada se abra encima de su pantalla de bloqueo: un
 * `Modal` que se abre después queda encima de todos los anteriores.
 */
export function OverlaysHidden({ hidden, children }: { hidden: boolean; children: ReactNode }) {
  return <OverlaysHiddenContext value={hidden}>{children}</OverlaysHiddenContext>;
}

export function useOverlaysHidden(): boolean {
  return use(OverlaysHiddenContext);
}
