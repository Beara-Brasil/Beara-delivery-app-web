import { create } from "zustand";
import type { StoreSetupStep } from "@/lib/store-setup";

/** Depois disso a tela não abriu ou não carregou: não aparece mais do nada. */
const GIVE_UP_MS = 30 * 1000;

export interface SetupLocatorRequest {
  id: StoreSetupStep["id"];
  /** Tela em que o elemento está. */
  href: string;
  /** `data-guide` do elemento. */
  target: string;
  until: number;
}

interface SetupLocatorState {
  request: SetupLocatorRequest | null;
  locate: (step: Pick<StoreSetupStep, "id" | "href" | "target">) => void;
  clear: () => void;
}

/**
 * "Mostrar onde" dos passos do cadastro: o aviso pede e a tela que abre
 * atende (`SetupStepLocator`). Fica na memória, e não no endereço da página:
 * recarregar, voltar ou compartilhar o link não acende a tela de novo.
 */
export const useSetupLocatorStore = create<SetupLocatorState>((set) => ({
  request: null,
  locate: ({ id, href, target }) =>
    set({ request: { id, href, target, until: Date.now() + GIVE_UP_MS } }),
  clear: () => set({ request: null }),
}));
