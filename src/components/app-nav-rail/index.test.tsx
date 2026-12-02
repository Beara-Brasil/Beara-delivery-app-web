import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
const showAuthModal = vi.fn();
const logout = vi.fn();
let storeState: { user: { role: string } | null; isAuthenticated: boolean };
let totalItems = 0;

vi.mock("next/navigation", () => ({
  usePathname: () => "/orders",
  useRouter: () => ({ push }),
}));
vi.mock("@/contexts/auth-provider", () => ({
  useAuth: () => ({ user: null, showAuthModal, logout }),
}));
vi.mock("@/stores", () => ({ useAuthStore: () => storeState }));
vi.mock("@/hooks/use-cart-actions", () => ({
  useCartActions: () => ({ totalItems }),
}));

const { AppNavRail } = await import("./index");

beforeEach(() => {
  storeState = { user: { role: "client" }, isAuthenticated: true };
  totalItems = 0;
  push.mockClear();
  showAuthModal.mockClear();
  logout.mockClear();
});

afterEach(() => {
  document.documentElement.removeAttribute("data-nav-collapsed");
  localStorage.clear();
});

const labels = () =>
  within(screen.getByRole("navigation"))
    .getAllByRole("listitem")
    .map((item) => item.textContent?.replace(/\d+$/, "").trim());

describe("AppNavRail", () => {
  it("cliente: os destinos da barra de baixo, com a tela atual marcada", () => {
    render(<AppNavRail />);

    expect(labels()).toEqual(["Início", "Carrinho", "Pedidos", "Perfil"]);
    expect(screen.getByRole("button", { name: "Pedidos" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    fireEvent.click(screen.getByRole("button", { name: "Carrinho" }));
    expect(push).toHaveBeenCalledWith("/cart");
  });

  it("logo no topo: o nome some recolhido e entre md e lg", () => {
    render(<AppNavRail />);
    const logo = screen.getByRole("link", { name: "Beara Delivery - início" });
    expect(logo).toHaveTextContent("BEARA");
    expect(logo.innerHTML).toContain("nav-collapsed:hidden");
    expect(logo.innerHTML).toContain("max-lg:hidden");
  });

  it("mostra quantos itens tem no carrinho", () => {
    totalItems = 3;
    render(<AppNavRail />);
    expect(screen.getByLabelText("3 itens")).toBeInTheDocument();
  });

  it("visitante: sem Pedidos e sem rodapé; o Entrar fica só no cabeçalho", () => {
    storeState = { user: null, isAuthenticated: false };
    render(<AppNavRail />);

    expect(labels()).toEqual(["Início", "Carrinho"]);
    expect(screen.queryByRole("button", { name: "Entrar" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Sair da conta" })).toBeNull();
  });

  it("cliente: o que só existia no hambúrguer fica no rodapé", () => {
    render(<AppNavRail />);

    fireEvent.click(screen.getByRole("button", { name: "Cadastrar meu restaurante" }));
    expect(push).toHaveBeenCalledWith("/restaurant-register");

    fireEvent.click(screen.getByRole("button", { name: "Termos e privacidade" }));
    expect(push).toHaveBeenCalledWith("/legal");

    fireEvent.click(screen.getByRole("button", { name: "Sair da conta" }));
    expect(logout).toHaveBeenCalled();
    expect(push).toHaveBeenLastCalledWith("/");
  });

  it("quem administra vê todas as áreas, e não só a principal", () => {
    storeState = { user: { role: "owner" }, isAuthenticated: true };
    render(<AppNavRail />);

    expect(labels()).toEqual(["Início", "Gestão", "Cozinha", "Financeiro", "Perfil"]);
    // Cadastrar restaurante é para cliente; quem já tem restaurante não vê.
    expect(screen.queryByRole("button", { name: "Cadastrar meu restaurante" })).toBeNull();
    expect(screen.getByRole("button", { name: "Sair da conta" })).toBeInTheDocument();
  });

  it("o botão recolhe e abre o menu", () => {
    render(<AppNavRail />);

    fireEvent.click(screen.getByRole("button", { name: "Recolher menu" }));
    expect(document.documentElement.hasAttribute("data-nav-collapsed")).toBe(true);

    const expand = screen.getByRole("button", { name: "Expandir menu" });
    expect(expand).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(expand);
    expect(document.documentElement.hasAttribute("data-nav-collapsed")).toBe(false);
  });
});
