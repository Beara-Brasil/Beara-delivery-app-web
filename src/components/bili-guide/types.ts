/** Um item que o Bili explica. Texto fixo, escrito por nós. */
export interface PageGuideItem {
  /**
   * Valor do `data-guide` do elemento na tela. Se ele não estiver visível
   * quando a ajuda abre, o item sai da lista.
   */
  target: string;
  /** Nome do item, igual ao da tela. */
  title: string;
  /** O que é. */
  what: string;
  /**
   * Por que existe ou o que a pessoa ganha. Precisa responder "por quê?".
   * Dica, regra ou passo a seguir é informação: vai no `what`, sem rótulo.
   */
  why?: string;
  /** O que dá errado se a pessoa não souber. */
  warning?: string;
}

/** A ajuda de uma tela. Fica num arquivo ao lado da tela e só baixa no toque. */
export interface PageGuide {
  intro: { title: string; what: string };
  items: PageGuideItem[];
}

export type PageGuideLoader = () => Promise<PageGuide>;
