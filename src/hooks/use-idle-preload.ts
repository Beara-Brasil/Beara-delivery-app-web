import { useEffect } from "react";

/**
 * Baixa um pedaco carregado sob demanda depois que a pagina terminou de
 * carregar e o navegador ficou livre, para o primeiro toque nao esperar a
 * rede. Antes do `load` ele disputaria banda com a propria tela. Falha aqui e
 * ignorada: o `next/dynamic` tenta de novo na hora de abrir.
 *
 * `load` precisa ter identidade estavel (funcao no topo do arquivo).
 */
export function useIdlePreload(load: () => Promise<unknown>, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    let idle: number | undefined;
    let timer: number | undefined;

    const run = () => void load().catch(() => {});
    const schedule = () => {
      // Safari nao tem requestIdleCallback.
      if (typeof window.requestIdleCallback === "function") {
        idle = window.requestIdleCallback(run, { timeout: 5000 });
      } else {
        timer = window.setTimeout(run, 1000);
      }
    };

    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });

    return () => {
      window.removeEventListener("load", schedule);
      if (idle !== undefined) window.cancelIdleCallback(idle);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [load, enabled]);
}
