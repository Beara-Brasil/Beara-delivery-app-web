/**
 * Acha na tela o elemento de um item. Fica fora do `index.tsx` porque o aviso
 * "Cadastro incompleto" procura o elemento antes de baixar o Bili.
 */

const isVisible = (element: Element) => element.getClientRects().length > 0;

/**
 * O elemento do item. As telas têm versão de celular e de computador do mesmo
 * botão, e uma das duas está sempre escondida: vale a que aparece.
 */
export function findTarget(name: string): HTMLElement | null {
  const matches = document.querySelectorAll<HTMLElement>(
    `[data-guide="${name}"]`,
  );
  return Array.from(matches).find(isVisible) ?? null;
}

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

/** A parte da página que a pessoa vê, em px da página. */
export interface VisibleArea {
  left: number;
  top: number;
  width: number;
  height: number;
  /** Zoom de pinça. 1 = sem zoom. */
  zoom: number;
}

/**
 * Com zoom de pinça, a janela do navegador continua do mesmo tamanho para a
 * página, mas só um pedaço dela aparece. O zoom do menu do navegador e a letra
 * maior do aparelho não passam por aqui: eles já mudam o tamanho dos elementos.
 */
export function visibleArea(): VisibleArea {
  const viewport = window.visualViewport;
  if (viewport && viewport.scale > 1.01) {
    return {
      left: viewport.offsetLeft,
      top: viewport.offsetTop,
      width: viewport.width,
      height: viewport.height,
      zoom: viewport.scale,
    };
  }
  return {
    left: 0,
    top: 0,
    width: document.documentElement.clientWidth,
    height: window.innerHeight,
    zoom: 1,
  };
}

/** Inteiro à vista, sem ficar atrás do cabeçalho grudado no topo. */
export function isInView(element: HTMLElement, headerHeight = 0) {
  const rect = element.getBoundingClientRect();
  const area = visibleArea();
  return (
    rect.top >= Math.max(area.top, headerHeight) &&
    rect.bottom <= area.top + area.height &&
    rect.left >= area.left &&
    rect.right <= area.left + area.width
  );
}
