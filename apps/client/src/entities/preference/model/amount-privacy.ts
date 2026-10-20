import { create } from 'zustand';

// Modo privado de esta sesión (el ojo del AppHeader): no se guarda. Al abrir la app arranca según la
// preferencia "Modo privado al abrir" (hydratePreferences). Lo lee application/ para el
// AmountPrivacyProvider de @repo/ui, que oculta todos los montos de la pantalla.

interface AmountsHiddenState {
  hidden: boolean;
}

export const useAmountsHiddenStore = create<AmountsHiddenState>()(() => ({ hidden: false }));

export function useAmountsHidden(): boolean {
  return useAmountsHiddenStore((state) => state.hidden);
}

export function setAmountsHidden(hidden: boolean): void {
  useAmountsHiddenStore.setState({ hidden });
}

export function toggleAmountsHidden(): void {
  useAmountsHiddenStore.setState((state) => ({ hidden: !state.hidden }));
}
