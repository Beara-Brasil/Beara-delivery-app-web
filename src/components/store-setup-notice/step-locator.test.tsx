import { act, render, screen } from "@testing-library/react";
import { createRef, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { expectGuideRules } from "@/components/bili-guide/guide-test-utils";
import { buildStoreSetupSteps } from "@/lib/store-setup";
import { useSetupLocatorStore } from "@/stores/setup-locator-store";

import { stepGuides } from "./step-guides";
import { SetupStepLocator } from "./step-locator";

const STEP = {
  id: "address",
  href: "/company-profile",
  target: "passo-endereco",
} as const;

let top = 100;
const scrolled = vi.fn();
const originalScroll = Element.prototype.scrollIntoView;

const locate = () => act(() => useSetupLocatorStore.getState().locate(STEP));
const request = () => useSetupLocatorStore.getState().request;
const wait = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
const guide = () => screen.queryByRole("dialog", { name: "Adicionar Endereço" });

const headerRef = createRef<HTMLElement>();
const page = (content: ReactNode) => (
  <div>
    {content}
    <SetupStepLocator headerRef={headerRef} returnFocusRef={headerRef} />
  </div>
);
const button = <button data-guide="passo-endereco">Adicionar</button>;

beforeEach(async () => {
  // Baixa antes, com o relógio de verdade: os testes medem só a espera.
  await import("@/components/bili-guide/index");
  vi.useFakeTimers();
  vi.stubGlobal("scrollTo", vi.fn());
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
  window.history.replaceState(null, "", "/company-profile");
  top = 100;
  scrolled.mockReset();
  Element.prototype.scrollIntoView = scrolled;
  vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([
    {},
  ] as unknown as DOMRectList);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    () =>
      ({ left: 0, right: 0, top, bottom: top + 40, width: 0, height: 40 }) as DOMRect,
  );
  useSetupLocatorStore.getState().clear();
});

afterEach(() => {
  Element.prototype.scrollIntoView = originalScroll;
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Mostrar onde se faz o passo", () => {
  it("sem pedido, não aparece nada", async () => {
    render(page(button));
    await wait(2000);
    expect(guide()).not.toBeInTheDocument();
  });

  it("com o lugar à vista, mostra sem rolar e só uma vez", async () => {
    render(page(button));
    locate();
    await wait(1500);
    expect(guide()).toBeInTheDocument();
    expect(scrolled).not.toHaveBeenCalledWith(
      expect.objectContaining({ behavior: "smooth" }),
    );
    expect(request()).toBeNull();
  });

  it("espera o dado chegar e o botão destravar", async () => {
    const view = render(page(<p>carregando</p>));
    locate();
    await wait(5000);
    expect(guide()).not.toBeInTheDocument();

    view.rerender(page(<button data-guide="passo-endereco" disabled />));
    await wait(2000);
    expect(guide()).not.toBeInTheDocument();

    view.rerender(page(button));
    await wait(1500);
    expect(guide()).toBeInTheDocument();
  });

  it("fora da vista, rola até ele antes de escurecer", async () => {
    top = 3000;
    scrolled.mockImplementation(() => (top = 300));
    render(page(button));
    locate();
    await wait(500);
    expect(scrolled).toHaveBeenCalledWith(
      expect.objectContaining({ behavior: "smooth", block: "center" }),
    );
    await wait(1500);
    expect(guide()).toBeInTheDocument();
  });

  it("com animações desligadas no aparelho, vai direto", async () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
    top = 3000;
    scrolled.mockImplementation(() => (top = 300));
    render(page(button));
    locate();
    await wait(500);
    expect(scrolled).toHaveBeenCalledWith(
      expect.objectContaining({ behavior: "auto" }),
    );
  });

  it("lugar que não cabe na tela não fica rolando para sempre", async () => {
    top = 3000;
    render(page(button));
    locate();
    await wait(4000);
    expect(guide()).toBeInTheDocument();
  });

  it("na tela antiga, espera a do passo abrir", async () => {
    window.history.replaceState(null, "", "/menu-management");
    render(page(button));
    locate();
    await wait(2000);
    expect(guide()).not.toBeInTheDocument();
    expect(request()).not.toBeNull();

    window.history.replaceState(null, "", "/company-profile");
    await wait(1500);
    expect(guide()).toBeInTheDocument();
  });

  it("espera a janela do aviso sair, e não interrompe quem abriu outra", async () => {
    const withDialog = (state: "open" | "closed") =>
      page(
        <>
          {button}
          <div role="dialog" data-state={state} />
        </>,
      );
    const view = render(withDialog("closed"));
    locate();
    await wait(1000);
    expect(guide()).not.toBeInTheDocument();
    expect(request()).not.toBeNull();

    view.rerender(withDialog("open"));
    await wait(200);
    expect(request()).toBeNull();
    expect(guide()).not.toBeInTheDocument();
  });

  it("não interrompe quem começou a digitar", async () => {
    render(
      page(
        <>
          {button}
          <input aria-label="nome" />
        </>,
      ),
    );
    locate();
    act(() => screen.getByRole("textbox").focus());
    await wait(1500);
    expect(guide()).not.toBeInTheDocument();
    expect(request()).toBeNull();
  });

  it("desiste se o lugar não aparecer em 30 segundos", async () => {
    const view = render(page(<p>erro ao carregar</p>));
    locate();
    await wait(31_000);
    expect(request()).toBeNull();
    view.rerender(page(button));
    await wait(1500);
    expect(guide()).not.toBeInTheDocument();
  });
});

describe("Textos dos passos", () => {
  const items = buildStoreSetupSteps({
    productCount: 0,
    restaurant: {},
    openingHours: null,
  }).map((step) => ({ ...stepGuides[step.id], target: step.target }));

  it("seguem as regras dos textos do Bili", () =>
    expectGuideRules({ intro: { title: "", what: "" }, items }));

  it("o horário avisa que salvar abre a loja", () => {
    expect(stepGuides.hours.warning).toContain(
      "a loja passa a aceitar pedidos",
    );
  });
});
