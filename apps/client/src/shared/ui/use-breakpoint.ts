import { useUnistyles } from 'react-native-unistyles';

export type Breakpoint = 'compact' | 'medium' | 'expanded';

/**
 * Breakpoint actual (plan §2.8): `compact` < 600, `medium` 600–1023 y `expanded` ≥ 1024. Si Unistyles
 * aún no lo informa (el mock de Jest, o un instante al arrancar) se asume `compact`, el diseño
 * mobile-first.
 */
export function useBreakpoint(): Breakpoint {
  const { rt } = useUnistyles();
  // El tipo de Unistyles no incluye `undefined`, pero el mock de pruebas sí lo devuelve.
  const breakpoint = rt.breakpoint as Breakpoint | undefined;
  return breakpoint ?? 'compact';
}
