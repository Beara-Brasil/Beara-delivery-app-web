import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  showAuthModal: vi.fn(),
  logout: vi.fn(),
}));
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
const nav = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("@/contexts/auth-provider", () => ({ useAuth: () => auth }));
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => nav.pathname,
}));
vi.mock("@/hooks/use-synced-user-location", () => ({
  useSyncedUserLocation: () => undefined,
}));
vi.mock("@/components/notifications/notification-bell", () => ({
  NotificationBell: () => null,
}));
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  default: (props: Record<string, unknown>) => <img {...(props as object)} />,
}));

import { useAuthStore } from "@/stores";

import { MainHeader } from "./index";

describe("MainHeader - menu superior enxuto (LDMF-499)", () => {
  beforeEach(() => {
    document.cookie = "userLocation=; max-age=0; path=/";
  });

  it("mostra 'Entregar em:' com o endereço em duas linhas", () => {
    render(<MainHeader showSearch showLocation />);
    const trigger = screen.getByRole("button", {
      name: /Entregar em: Escolha seu endereço/,
    });
    expect(trigger).toHaveTextContent("Entregar em:");
    expect(trigger).toHaveTextContent("Escolha seu endereço");
  });

  it("no celular, com o endereço à mostra, o logo sai do topo", () => {
    render(<MainHeader showSearch showLocation />);
    expect(
      screen.getByRole("link", { name: "Beara Delivery - início" }),
    ).toHaveClass("max-sm:hidden");
  });

  it("sem o endereço, o logo continua no celular", () => {
    render(<MainHeader showSearch showLocation={false} />);
    expect(
      screen.getByRole("link", { name: "Beara Delivery - início" }),
    ).not.toHaveClass("max-sm:hidden");
  });

  it("deslogado: botão de busca e 'Entrar' que abre o login", async () => {
    render(<MainHeader showSearch showLocation />);
    expect(screen.getByRole("button", { name: "Buscar" })).toBeInTheDocument();
    const entrar = await screen.findByRole("button", { name: "Entrar" });
    entrar.click();
    expect(auth.showAuthModal).toHaveBeenCalledWith("login");
  });
});

describe("MainHeader - sem repetir o menu lateral no PC (ML-03)", () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: { id: "u1", role: "client" } as never,
      isAuthenticated: true,
    });
  });

  afterEach(() => {
    nav.pathname = "/";
    useAuthStore.setState({ user: null, isAuthenticated: false });
  });

  it("tela com menu lateral: hambúrguer só no celular, sem atalhos de carrinho e pedidos", async () => {
    nav.pathname = "/orders";
    render(<MainHeader showCart showOrders />);

    expect(await screen.findByRole("button", { name: "Menu" })).toHaveClass("md:hidden");
    expect(screen.getByRole("button", { name: "Carrinho" })).not.toHaveClass("md:flex");
    expect(screen.getByRole("button", { name: "Meus pedidos" })).not.toHaveClass("md:flex");
    // O logo está no topo do menu lateral, e o cabeçalho começa ao lado dele.
    expect(screen.getByRole("link", { name: "Beara Delivery - início" })).toHaveClass("md:hidden");
    expect(screen.getByRole("banner")).toHaveClass("md:left-(--app-rail)");
  });

  it("tela sem menu lateral: tudo continua no cabeçalho do PC", async () => {
    nav.pathname = "/payment/success";
    render(<MainHeader showCart showOrders />);

    expect(await screen.findByRole("button", { name: "Menu" })).not.toHaveClass("md:hidden");
    expect(screen.getByRole("button", { name: "Carrinho" })).toHaveClass("md:flex");
    expect(screen.getByRole("button", { name: "Meus pedidos" })).toHaveClass("md:flex");
    expect(screen.getByRole("link", { name: "Beara Delivery - início" })).not.toHaveClass("md:hidden");
    expect(screen.getByRole("banner")).not.toHaveClass("md:left-(--app-rail)");
  });
});
