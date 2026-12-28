"use client";

import { useEffect, useState, type RefObject } from "react";

import { BiliGuide, loadBiliGuide } from "@/components/bili-guide/lazy";
import {
  findTarget,
  isInView,
  prefersReducedMotion,
} from "@/components/bili-guide/target";
import type { PageGuide } from "@/components/bili-guide/types";
import { useSetupLocatorStore } from "@/stores/setup-locator-store";

const CHECK_MS = 100;
/** Checagens seguidas com o elemento parado: a tela terminou de se arrumar. */
const STEADY_CHECKS = 3;
/** Elemento que não cabe inteiro na tela não fica rolando para sempre. */
const MAX_SCROLLS = 3;

const MODAL = '[role="dialog"], [role="alertdialog"]';

const isTyping = () =>
  !!document.activeElement?.matches("input, textarea, [contenteditable]");

interface SetupStepLocatorProps {
  /** Aviso e cabeçalho grudados no topo: o elemento precisa ficar abaixo. */
  headerRef: RefObject<HTMLElement | null>;
  /** Quem recebe o foco se o elemento sumir antes de a ajuda fechar. */
  returnFocusRef: RefObject<HTMLElement | null>;
}

/**
 * Depois do toque num passo do "Cadastro incompleto", rola a tela até o lugar
 * do passo e escurece o resto, com o Bili apontando. Espera a tela carregar.
 * Se a pessoa já abriu outra janela ou começou a digitar, não interrompe.
 */
export function SetupStepLocator({
  headerRef,
  returnFocusRef,
}: SetupStepLocatorProps) {
  const request = useSetupLocatorStore((state) => state.request);
  const clear = useSetupLocatorStore((state) => state.clear);
  const [guide, setGuide] = useState<PageGuide | null>(null);

  useEffect(() => {
    if (!request) return;
    let content: PageGuide | null = null;
    let active = true;
    let steady = 0;
    let scrolls = 0;
    let lastTop = Number.NaN;

    Promise.all([import("./step-guides"), loadBiliGuide()])
      .then(([{ stepGuides }]) => {
        const item = { ...stepGuides[request.id], target: request.target };
        content = { intro: { title: item.title, what: item.what }, items: [item] };
      })
      // Sem internet para baixar o Bili: fica só a tela aberta, como era.
      .catch(() => active && clear());

    const timer = setInterval(() => {
      if (Date.now() > request.until) return clear();
      // O toque foi numa tela e esta ainda é a antiga: espera a outra abrir.
      if (window.location.pathname !== request.href) return;

      const modals = Array.from(document.querySelectorAll(MODAL));
      const isOpen = (modal: Element) =>
        modal.getAttribute("data-state") !== "closed";
      if (modals.some(isOpen) || isTyping()) return clear();
      // A própria janela do aviso, ainda saindo da tela.
      if (modals.length > 0) return;

      const element = findTarget(request.target);
      // Botão travado é dado que ainda está chegando.
      if (!content || !element || element.matches(":disabled")) {
        steady = 0;
        return;
      }
      const { top } = element.getBoundingClientRect();
      steady = top === lastTop ? steady + 1 : 0;
      lastTop = top;
      if (steady < STEADY_CHECKS) return;

      const headerHeight = headerRef.current?.offsetHeight ?? 0;
      if (scrolls < MAX_SCROLLS && !isInView(element, headerHeight)) {
        scrolls += 1;
        steady = 0;
        element.scrollIntoView?.({
          behavior: prefersReducedMotion() ? "auto" : "smooth",
          block: "center",
          inline: "nearest",
        });
        return;
      }
      setGuide(content);
      clear();
    }, CHECK_MS);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [request, clear, headerRef]);

  if (!guide) return null;
  return (
    <BiliGuide
      single
      guide={guide}
      onClose={() => setGuide(null)}
      headerRef={headerRef}
      returnFocusRef={returnFocusRef}
    />
  );
}
