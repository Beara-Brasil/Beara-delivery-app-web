import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
const showAuthModal = vi.fn();
const logout = vi.fn();
let storeState: { user: { role: string } | null; isAuthenticated: boolean };
let totalItems = 0;
let myOrders: Array<{ status: string }> = [];
const ordersQuery = vi.fn();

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
vi.mock("@/hooks/use-orders", () => ({
  useUserOrders: (options: { enabled?: boolean }) => {
    ordersQuery(options);
    return { data: options?.enabled === false ? undefined : myOrders };
  },
}));

const { AppNavRail } = await import("./index");

beforeEach(() => {
  storeState = { user: { role: "client" }, isAuthenticated: true };
  totalItems = 0;
  myOrders = [];
  ordersQuery.mockClear();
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

  it("mostra quantos pedidos estão em andamento no ícone de Pedidos", () => {
    myOrders = [
      { status: "IN_PRODUCTION" },
      { status: "AWAITING_PAYMENT" },
      { status: "COMPLETED" },
      { status: "CANCELED" },
    ];
    render(<AppNavRail />);

    expect(screen.getByLabelText("2 pedidos em andamento")).toBeInTheDocument();
  });

  it("sem pedido em andamento, o ícone de Pedidos fica sem número", () => {
    myOrders = [{ status: "COMPLETED" }];
    render(<AppNavRail />);

    expect(screen.queryByLabelText(/em andamento/)).toBeNull();
  });

  it("quem administra não consulta os pedidos de cliente", () => {
    storeState = { user: { role: "owner" }, isAuthenticated: true };
    render(<AppNavRail />);

    expect(ordersQuery).toHaveBeenCalledWith({ enabled: false });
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

describe("AppNavRail - botão de recolher", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("data-nav-collapsed");
  });

  it("é redondo, preso na borda, só no lg+, e a seta gira quando recolhe", () => {
    render(<AppNavRail />);
    const toggle = screen.getByRole("button", { name: "Recolher menu" });

    expect(toggle).toHaveClass("rounded-full", "-right-3", "hidden", "lg:flex");
    expect(toggle.querySelector("svg")).toHaveClass("nav-collapsed:rotate-180");
  });
});
