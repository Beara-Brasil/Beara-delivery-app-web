import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BiliGuide } from "./index";
import type { PageGuide } from "./types";

const guide: PageGuide = {
  intro: { title: "Oi, eu sou o Bili!", what: "Esta é a tela de teste." },
  items: [
    { target: "um", title: "Primeiro", what: "O que é um.", why: "motivo um." },
    { target: "dois", title: "Segundo", what: "O que é dois." },
    { target: "dois", title: "Terceiro", what: "O três.", warning: "atenção." },
    { target: "some", title: "Escondido", what: "Não aparece." },
  ],
};

/** O jsdom não calcula layout: sem isto, todo item pareceria escondido. */
function mockVisibility() {
  vi.spyOn(Element.prototype, "getClientRects").mockImplementation(function (
    this: Element,
  ) {
    const hidden = this.closest("[data-escondido]");
    return (hidden ? [] : [{}]) as unknown as DOMRectList;
  });
}

function mockReducedMotion(matches: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches })),
  );
}

function setup(onClose = vi.fn()) {
  const headerRef = createRef<HTMLDivElement>();
  const buttonRef = createRef<HTMLButtonElement>();
  const ui = (open: boolean) => (
    <div>
      <div ref={headerRef}>
        <button ref={buttonRef}>Ajuda</button>
      </div>
      <p data-guide="um">um</p>
      <button data-guide="dois" data-escondido="">
        dois do celular
      </button>
      <button data-guide="dois">dois do computador</button>
      <p data-guide="some" data-escondido="">
        some
      </p>
      {open && (
        <BiliGuide
          guide={guide}
          onClose={onClose}
          headerRef={headerRef}
          returnFocusRef={buttonRef}
        />
      )}
    </div>
  );
  const view = render(ui(true));
  return { onClose, close: () => view.rerender(ui(false)) };
}

const dialog = () => screen.getByRole("dialog");
const button = (name: string) => within(dialog()).getByRole("button", { name });
const bili = () => screen.getByTestId("bili");

beforeEach(() => {
  vi.stubGlobal("scrollTo", vi.fn());
  mockVisibility();
  mockReducedMotion(false);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("BiliGuide - conteúdo", () => {
  it("abre com a apresentação e passa pelos itens até Concluir", () => {
    const { onClose } = setup();

    expect(dialog()).toHaveAccessibleName("Oi, eu sou o Bili!");
    fireEvent.click(button("Começar"));
    expect(dialog()).toHaveAccessibleName("Primeiro");
    expect(within(dialog()).getByText("1 de 3")).toBeInTheDocument();
    expect(dialog()).toHaveTextContent("Por quê: motivo um.");

    fireEvent.click(button("Próximo"));
    fireEvent.click(button("Próximo"));
    expect(dialog()).toHaveAccessibleName("Terceiro");
    expect(dialog()).toHaveTextContent("Cuidado: atenção.");
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(button("Concluir"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("Voltar retorna ao item anterior e, no primeiro, à apresentação", () => {
    setup();
    fireEvent.click(button("Começar"));
    fireEvent.click(button("Próximo"));
    fireEvent.click(button("Voltar"));
    expect(dialog()).toHaveAccessibleName("Primeiro");
    fireEvent.click(button("Voltar"));
    expect(dialog()).toHaveAccessibleName("Oi, eu sou o Bili!");
  });

  it("a lista leva direto ao item escolhido", () => {
    setup();
    fireEvent.click(button("Ver lista"));
    const names = within(dialog())
      .getAllByRole("listitem")
      .map((entry) => entry.textContent);
    expect(names).toEqual(["Primeiro", "Segundo", "Terceiro"]);

    fireEvent.click(button("Terceiro"));
    expect(dialog()).toHaveAccessibleName("Terceiro");
    expect(within(dialog()).getByText("3 de 3")).toBeInTheDocument();
  });

  it("item escondido na tela sai da ajuda", () => {
    setup();
    fireEvent.click(button("Ver lista"));
    expect(
      within(dialog()).queryByRole("button", { name: "Escondido" }),
    ).not.toBeInTheDocument();
  });

  it("sem nenhum item na tela, só explica a tela e fecha", () => {
    vi.spyOn(Element.prototype, "getClientRects").mockReturnValue(
      [] as unknown as DOMRectList,
    );
    const { onClose } = setup();

    expect(
      within(dialog()).queryByRole("button", { name: "Ver lista" }),
    ).not.toBeInTheDocument();
    fireEvent.click(button("Entendi"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("BiliGuide - item na tela", () => {
  const rect = (left: number, top: number, width: number, height: number) =>
    ({ left, top, width, height }) as DOMRect;

  it("com versão de celular e de computador, contorna a que aparece", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function (this: Element) {
        if (this.textContent === "dois do celular") return rect(1, 1, 1, 1);
        if (this.textContent === "dois do computador")
          return rect(200, 300, 100, 40);
        return rect(0, 0, 0, 0);
      },
    );
    setup();
    fireEvent.click(button("Ver lista"));
    fireEvent.click(button("Segundo"));

    // 6 px de folga em volta do item.
    expect(screen.getByTestId("guide-ring")).toHaveStyle({
      transform: "translate(194px, 294px)",
      width: "112px",
      height: "52px",
    });
  });

  it("rola até o item, menos quando ele está numa barra fixa", () => {
    setup();
    const scrollTo = vi.mocked(window.scrollTo);
    fireEvent.click(button("Começar"));
    expect(scrollTo).toHaveBeenCalled();

    scrollTo.mockClear();
    screen.getByText("dois do computador").style.position = "fixed";
    fireEvent.click(button("Próximo"));
    expect(dialog()).toHaveAccessibleName("Segundo");
    expect(scrollTo).not.toHaveBeenCalled();
  });
});

describe("BiliGuide - lista que rola por dentro", () => {
  // O jsdom não tem scrollIntoView.
  const original = Element.prototype.scrollIntoView;
  afterEach(() => {
    Element.prototype.scrollIntoView = original;
  });

  it("traz o item para a vista antes de rolar a página", () => {
    const calls: string[] = [];
    Element.prototype.scrollIntoView = function (this: Element) {
      calls.push(this.textContent ?? "");
    };
    vi.mocked(window.scrollTo).mockImplementation(() => {
      calls.push("página");
    });
    setup();
    fireEvent.click(button("Começar"));
    expect(calls).toEqual(["um", "página"]);
  });
});

describe("BiliGuide - dentro de uma janela", () => {
  const rect = (top: number, height: number) =>
    ({ left: 20, top, width: 300, height }) as DOMRect;
  const inDialog: PageGuide = {
    intro: { title: "Oi, eu sou o Bili!", what: "A janela de teste." },
    items: [
      { target: "aba", title: "Abas", what: "Não rolam." },
      { target: "campo", title: "Campo", what: "Rola com a janela." },
    ],
  };

  function setupDialog() {
    // Janela com a área que rola começando em 160 px, e o campo lá embaixo.
    let scrollTop = 0;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function (this: Element) {
        if (this.id === "area") return rect(160, 300);
        if (this.textContent === "campo") return rect(900 - scrollTop, 60);
        return rect(100, 36);
      },
    );
    render(
      <div role="dialog" data-testid="janela">
        <p data-guide="aba">aba</p>
        <div id="area" style={{ overflowY: "auto" }}>
          <p data-guide="campo">campo</p>
        </div>
      </div>,
    );
    const area = document.getElementById("area") as HTMLElement;
    Object.defineProperties(area, {
      scrollHeight: { value: 1200 },
      clientHeight: { value: 300 },
      scrollTop: {
        get: () => scrollTop,
        set: (value: number) => {
          scrollTop = value;
        },
      },
    });
    const view = render(
      <BiliGuide
        guide={inDialog}
        onClose={vi.fn()}
        returnFocusRef={createRef()}
      />,
    );
    return { area, view, moveTo: (value: number) => (scrollTop = value) };
  }
  const guideBox = () =>
    screen.getByRole("dialog", { name: /Bili|Abas|Campo/ });
  const tap = (name: string) =>
    fireEvent.click(within(guideBox()).getByRole("button", { name }));

  it("rola o conteúdo da janela até o campo, e a página fica parada", () => {
    const { area } = setupDialog();
    tap("Começar");
    expect(area.scrollTop).toBe(0);

    tap("Próximo");
    const top = 900 - area.scrollTop;
    // Inteiro dentro da área que rola (160 a 460).
    expect(top).toBeGreaterThanOrEqual(160);
    expect(top + 60).toBeLessThanOrEqual(460);
    expect(screen.getByTestId("guide-ring").style.transform).toBe(
      `translate(14px, ${top - 6}px)`,
    );
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it("acompanha o campo quando a janela muda de lugar (teclado fechou)", () => {
    vi.useFakeTimers();
    const { area, moveTo } = setupDialog();
    tap("Começar");
    tap("Próximo");
    const before = 900 - area.scrollTop;

    moveTo(area.scrollTop - 50);
    fireEvent.transitionEnd(screen.getByTestId("janela"));
    act(() => vi.advanceTimersByTime(200));
    expect(screen.getByTestId("guide-ring").style.transform).toBe(
      `translate(14px, ${before + 50 - 6}px)`,
    );
  });
});

describe("BiliGuide - teclado e foco", () => {
  it("o foco vai para o título a cada passo, com o texto ligado a ele", () => {
    setup();
    expect(screen.getByRole("heading", { name: "Oi, eu sou o Bili!" })).toHaveFocus();
    fireEvent.click(button("Começar"));
    const title = screen.getByRole("heading", { name: "Primeiro" });
    expect(title).toHaveFocus();
    expect(title).toHaveAccessibleDescription("O que é um. Por quê: motivo um.");
  });

  it("Tab não sai da ajuda", async () => {
    const user = userEvent.setup();
    setup();
    for (let i = 0; i < 6; i += 1) {
      await user.tab();
      expect(dialog()).toContainElement(document.activeElement as HTMLElement);
    }
  });

  it("Esc e o X fecham; tocar fora não", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { onClose } = setup();
    await user.click(document.body);
    expect(onClose).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(button("Fechar a ajuda"));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("ao fechar, o foco volta para o botão Ajuda", async () => {
    const { close } = setup();
    close();
    await vi.waitFor(() =>
      expect(screen.getByRole("button", { name: "Ajuda" })).toHaveFocus(),
    );
  });
});

describe("BiliGuide - movimento", () => {
  it("anda até o item calado e só fala quando chega", () => {
    vi.useFakeTimers();
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function (this: Element) {
        const box = this.textContent === "um" ? [220, 500, 90, 40] : [0, 0, 0, 0];
        const [left, top, width, height] = box;
        return { left, top, width, height } as DOMRect;
      },
    );
    setup();
    act(() => vi.advanceTimersByTime(6000));
    fireEvent.click(button("Começar"));
    expect(bili()).toHaveAttribute("data-pose", "walk");
    expect(bili()).not.toHaveAttribute("data-talking");

    act(() => vi.advanceTimersByTime(4000));
    expect(bili().dataset.pose).toMatch(/^point/);
    expect(bili()).toHaveAttribute("data-talking", "true");
  });

  it("acena na apresentação e depois para", () => {
    vi.useFakeTimers();
    setup();
    act(() => vi.advanceTimersByTime(2700));
    expect(bili()).toHaveAttribute("data-pose", "wave");
    act(() => vi.advanceTimersByTime(4000));
    expect(bili()).toHaveAttribute("data-pose", "idle");
  });

  it("com animações desligadas no aparelho, já aparece apontando", () => {
    mockReducedMotion(true);
    setup();
    expect(bili()).toHaveAttribute("data-pose", "idle");
    fireEvent.click(button("Começar"));
    expect(bili().dataset.pose).toMatch(/^point/);
    expect(bili()).not.toHaveAttribute("data-talking");
  });
});
