import { fireEvent, screen, within } from "@testing-library/react";
import { expect, vi } from "vitest";

import { buildStoreSetupSteps, type StoreSetupStepId } from "@/lib/store-setup";

import type { PageGuide } from "./types";

/**
 * Peças dos testes de Ajuda das telas (`guide.test.tsx` ao lado de cada
 * `page.tsx`). Eles ligam o texto à tela de verdade: se alguém tirar ou
 * renomear um item, o teste avisa que a explicação ficou solta.
 */

/** O jsdom não calcula layout: sem isto, todo item pareceria escondido. */
export function stubLayout() {
  vi.stubGlobal("scrollTo", vi.fn());
  vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([
    {},
  ] as unknown as DOMRectList);
}

/**
 * Os `data-guide` que estão na tela agora, sem repetir. Os `passo-*` ficam de
 * fora: são do aviso "Cadastro incompleto", com texto próprio
 * (`store-setup-notice/step-guides.ts`) e teste por `expectStepTarget`.
 */
export function targetsOnPage(): string[] {
  const names = Array.from(
    document.querySelectorAll<HTMLElement>("[data-guide]"),
  )
    .map((element) => element.dataset.guide ?? "")
    .filter((name) => !name.startsWith("passo-"));
  return [...new Set(names)].sort();
}

/**
 * O lugar do passo do "Cadastro incompleto" existe na tela, uma vez só. Sem
 * ele, o botão do aviso só abriria a página.
 */
export function expectStepTarget(id: StoreSetupStepId): HTMLElement {
  const step = buildStoreSetupSteps({
    productCount: 0,
    restaurant: {},
    openingHours: null,
  }).find((entry) => entry.id === id);
  const elements = document.querySelectorAll<HTMLElement>(
    `[data-guide="${step?.target}"]`,
  );
  expect(elements).toHaveLength(1);
  return elements[0];
}

/** Os `data-guide` que o texto explica, sem repetir. */
export const targetsOf = (guide: PageGuide) =>
  [...new Set(guide.items.map((item) => item.target))].sort();

/** Abre a Ajuda pelo botão do header e devolve os nomes da lista. */
export async function openGuideList() {
  fireEvent.click(
    screen.getByRole("button", { name: "Ajuda sobre esta página" }),
  );
  const dialog = await screen.findByRole("dialog", {
    name: "Oi, eu sou o Bili!",
  });
  fireEvent.click(within(dialog).getByRole("button", { name: "Ver lista" }));
  return within(screen.getByRole("dialog"))
    .getAllByRole("listitem")
    .map((item) => item.textContent);
}

/** Regras dos textos: curtos, um nome por item e sem promessa. */
export function expectGuideRules(guide: PageGuide) {
  const titles = guide.items.map((item) => item.title);
  expect(new Set(titles).size, "nome repetido").toBe(titles.length);
  expect(guide.intro.what.length).toBeLessThanOrEqual(170);

  for (const { title, what, why = "", warning = "" } of guide.items) {
    expect(`${what} ${why} ${warning}`.length, title).toBeLessThanOrEqual(230);
    expect(`${what} ${why} ${warning}`, title).not.toMatch(
      /grátis|cupom|em breve/i,
    );
    // "Por quê:" e "Cuidado:" vêm antes, na mesma linha.
    for (const text of [why, warning].filter(Boolean)) {
      expect(text, title).toMatch(/^(\p{Ll}|Mín\.)/u);
    }
    for (const text of [what, why, warning].filter(Boolean)) {
      expect(text, title).toMatch(/\.$/);
    }
  }
}
