import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

import { DialogHelpButton } from "./dialog-help-button";
import { stubLayout } from "./guide-test-utils";
import type { PageGuide } from "./types";

const h = vi.hoisted(() => ({ error: vi.fn() }));
vi.mock("sonner", () => ({ toast: { error: h.error } }));

const guide: PageGuide = {
  intro: { title: "Oi, eu sou o Bili!", what: "Texto." },
  items: [{ target: "campo", title: "Campo", what: "O que é." }],
};

function Window({
  load,
  onOpenChange,
  second = false,
}: {
  load: () => Promise<PageGuide>;
  onOpenChange: (open: boolean) => void;
  second?: boolean;
}) {
  const [text, setText] = useState("");
  return (
    <>
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogTitle>Prato</DialogTitle>
          <DialogDescription>Janela de teste</DialogDescription>
          <input
            aria-label="Nome"
            data-guide="campo"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <DialogHelpButton guide={load} label="Ajuda sobre o prato" />
        </DialogContent>
      </Dialog>
      {second && <div role="alertdialog">Apagar?</div>}
    </>
  );
}

const helpButton = () =>
  screen.getByRole("button", { name: "Ajuda sobre o prato", hidden: true });
const field = () => screen.getByLabelText<HTMLInputElement>("Nome");
const bili = () => screen.queryByRole("dialog", { name: /Bili/ });

beforeEach(() => {
  stubLayout();
  h.error.mockClear();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("DialogHelpButton", () => {
  it("abre o Bili por cima, sem fechar a janela nem perder o que foi digitado", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const onOpenChange = vi.fn();
    render(<Window load={async () => guide} onOpenChange={onOpenChange} />);
    await user.type(field(), "Pizza");
    await user.click(helpButton());

    const help = await screen.findByRole("dialog", { name: /Bili/ });
    // Tocar no texto do Bili ou fora dele não fecha a janela de baixo.
    await user.click(within(help).getByText("Texto."));
    await user.click(document.body);
    fireEvent.click(within(help).getByRole("button", { name: "Começar" }));
    expect(screen.getByRole("dialog", { name: "Campo" })).toBeInTheDocument();

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(field().value).toBe("Pizza");
  });

  it("Esc fecha só o Bili, e o foco volta para o botão", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const onOpenChange = vi.fn();
    render(<Window load={async () => guide} onOpenChange={onOpenChange} />);
    await user.click(helpButton());
    await screen.findByRole("dialog", { name: /Bili/ });

    await user.keyboard("{Escape}");
    await waitFor(() => expect(bili()).not.toBeInTheDocument());
    expect(onOpenChange).not.toHaveBeenCalled();
    await waitFor(() => expect(helpButton()).toHaveFocus());

    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("não recebe o primeiro foco da janela", () => {
    render(<Window load={async () => guide} onOpenChange={vi.fn()} />);
    expect(field()).toHaveFocus();
  });

  it("tira o foco do campo já no toque, para o teclado fechar", () => {
    render(
      <Window load={() => new Promise(() => {})} onOpenChange={vi.fn()} />,
    );
    field().focus();
    fireEvent.click(helpButton());
    expect(helpButton()).toHaveFocus();
    expect(helpButton()).toHaveAttribute("aria-busy", "true");
  });

  it("se outra janela abriu enquanto baixava, não entra por cima", async () => {
    render(<Window second load={async () => guide} onOpenChange={vi.fn()} />);
    fireEvent.click(helpButton());
    await waitFor(() => expect(helpButton()).not.toHaveAttribute("aria-busy"));
    expect(bili()).not.toBeInTheDocument();
  });

  it("sem internet, avisa e a janela continua aberta", async () => {
    render(
      <Window
        load={() => Promise.reject(new Error("rede"))}
        onOpenChange={vi.fn()}
      />,
    );
    fireEvent.click(helpButton());
    await waitFor(() => expect(h.error).toHaveBeenCalledTimes(1));
    expect(screen.getByRole("dialog", { name: "Prato" })).toBeInTheDocument();
  });
});
