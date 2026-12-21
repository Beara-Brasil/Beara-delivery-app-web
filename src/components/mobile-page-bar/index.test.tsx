import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MobilePageBar, MobilePageBarButton } from "./index";

// Referência estável: mock com identidade nova a cada render causa laço.
const router = { back: vi.fn(), push: vi.fn() };

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

describe("MobilePageBar", () => {
  beforeEach(() => {
    router.back.mockClear();
  });

  it("mostra o título da tela como cabeçalho", () => {
    render(<MobilePageBar title="Meus pedidos" />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Meus pedidos" }),
    ).toBeInTheDocument();
  });

  it("volta para a tela anterior ao tocar em Voltar", () => {
    render(<MobilePageBar title="Seu carrinho" />);

    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));

    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it("só aparece no celular e fica fixa no topo", () => {
    render(<MobilePageBar title="Meu Perfil" />);

    const bar = screen.getByRole("heading", { name: "Meu Perfil" }).parentElement;
    expect(bar).toHaveClass("md:hidden", "fixed", "top-0");
  });

  it("sem ações, mostra só o Voltar", () => {
    render(<MobilePageBar title="Meu Perfil" />);

    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("mostra as ações à direita, como o atualizar de Meus pedidos", () => {
    const onRefresh = vi.fn();
    render(
      <MobilePageBar
        title="Meus pedidos"
        actions={
          <MobilePageBarButton label="Atualizar pedidos" onClick={onRefresh}>
            ↻
          </MobilePageBarButton>
        }
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Atualizar pedidos" }));

    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(router.back).not.toHaveBeenCalled();
  });
});
