import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSetupLocatorStore } from "@/stores/setup-locator-store";
import { StoreSetupNotice } from "./index";

// Referências estáveis: criadas uma vez e só limpas entre os testes.
const getRestaurant = vi.hoisted(() => vi.fn());
const getCompanyProducts = vi.hoisted(() => vi.fn());
const getOpeningHoursByCompany = vi.hoisted(() => vi.fn());
const auth = vi.hoisted(() => ({
  state: { user: null as { id: string; role: string; companyId?: string } | null },
}));

vi.mock("@/services/restaurant", () => ({ getRestaurant }));
vi.mock("@/services/products", () => ({ getCompanyProducts }));
vi.mock("@/services/api", () => ({
  apiService: { openingHours: { getByCompany: getOpeningHoursByCompany } },
}));
vi.mock("@/stores/auth-store", () => ({ useAuthStore: () => auth.state }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const STORE_ID = "loja-teste-1";
const storeAddress = { id: "end-1", street: "Rua de Teste", isActive: true };
const mondayHours = {
  isOpen: true,
  linkedToCashRegister: false,
  days: [{ day: 1, openTime: "10:00", closeTime: "22:00" }],
};
const noHours = { isOpen: false, linkedToCashRegister: false, days: [] };

function mockStore({
  products = 1,
  address = true,
  hours = true,
  mercadoPago = true,
}: {
  products?: number;
  address?: boolean;
  hours?: boolean;
  mercadoPago?: boolean;
}) {
  getRestaurant.mockResolvedValue({
    id: STORE_ID,
    Address: address ? [storeAddress] : [],
    onlinePaymentEnabled: mercadoPago,
  });
  getCompanyProducts.mockResolvedValue(
    Array.from({ length: products }, (_, i) => ({ id: `prato-${i}` })),
  );
  getOpeningHoursByCompany.mockResolvedValue({
    success: true,
    data: hours ? mondayHours : noHours,
  });
}

function renderNotice(props: Parameters<typeof StoreSetupNotice>[0] = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <StoreSetupNotice {...props} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  getRestaurant.mockReset();
  getCompanyProducts.mockReset();
  getOpeningHoursByCompany.mockReset();
  auth.state = { user: { id: STORE_ID, role: "owner" } };
  useSetupLocatorStore.getState().clear();
});

describe("Aviso de cadastro incompleto", () => {
  it("mostra o selo e o que falta, sem dizer que a loja está oculta", async () => {
    mockStore({ hours: false, mercadoPago: false });
    renderNotice();

    expect(await screen.findByText("Cadastro incompleto")).toBeInTheDocument();
    expect(
      screen.getByText(/falta conta Mercado Pago e horário de funcionamento/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/oculta/i)).not.toBeInTheDocument();
  });

  it("a janela mostra o progresso e leva à tela de cada passo pendente", async () => {
    mockStore({ hours: false, mercadoPago: false });
    renderNotice();

    fireEvent.click(
      await screen.findByRole("button", { name: /Cadastro incompleto/ }),
    );

    expect(await screen.findByText("2 de 4 concluídos")).toBeInTheDocument();
    expect(screen.getAllByText("Concluído")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Definir" })).toHaveAttribute(
      "href",
      "/company-profile",
    );
    // Salvar o horário faz a loja aceitar pedidos: o passo avisa antes do toque.
    expect(
      screen.getByText(/Depois de salvar, a loja passa a aceitar pedidos/),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Conectar" })).toHaveAttribute(
      "href",
      "/financial-management/settings",
    );
  });

  it("tocar no passo pede para a tela dele mostrar onde", async () => {
    mockStore({ hours: false, mercadoPago: false });
    renderNotice();
    fireEvent.click(
      await screen.findByRole("button", { name: /Cadastro incompleto/ }),
    );

    // Em outra aba do navegador, esta tela não tem o que mostrar.
    fireEvent.click(await screen.findByRole("link", { name: "Definir" }), {
      ctrlKey: true,
    });
    expect(useSetupLocatorStore.getState().request).toBeNull();

    fireEvent.click(
      await screen.findByRole("button", { name: /Cadastro incompleto/ }),
    );
    fireEvent.click(await screen.findByRole("link", { name: "Definir" }));
    expect(useSetupLocatorStore.getState().request).toMatchObject({
      id: "hours",
      href: "/company-profile",
      target: "passo-horario",
    });
  });

  it("com tudo feito, não mostra nada", async () => {
    mockStore({});
    renderNotice();

    await waitFor(() => expect(getOpeningHoursByCompany).toHaveBeenCalled());
    await waitFor(() => expect(getRestaurant).toHaveBeenCalled());
    expect(screen.queryByText("Cadastro incompleto")).not.toBeInTheDocument();
  });

  it("cliente não vê o aviso e nada é buscado", () => {
    auth.state = { user: { id: "cliente-1", role: "client" } };
    mockStore({ products: 0 });
    renderNotice();

    expect(screen.queryByText("Cadastro incompleto")).not.toBeInTheDocument();
    expect(getRestaurant).not.toHaveBeenCalled();
    expect(getCompanyProducts).not.toHaveBeenCalled();
  });

  it("cozinha não vê o aviso", () => {
    auth.state = { user: { id: "cozinha-1", role: "cook", companyId: STORE_ID } };
    mockStore({ products: 0 });
    renderNotice();

    expect(getRestaurant).not.toHaveBeenCalled();
  });

  it("gerente vê o aviso da loja dele, mas endereço e horário ficam com o dono", async () => {
    auth.state = {
      user: { id: "gerente-1", role: "manager", companyId: STORE_ID },
    };
    mockStore({ address: false, hours: false });
    renderNotice();

    fireEvent.click(
      await screen.findByRole("button", { name: /Cadastro incompleto/ }),
    );

    expect(getRestaurant).toHaveBeenCalledWith(STORE_ID);
    expect(
      await screen.findAllByText("Só o dono ou o admin pode fazer este passo."),
    ).toHaveLength(2);
    expect(screen.queryByRole("link", { name: "Cadastrar" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Definir" })).not.toBeInTheDocument();
  });

  it("na página de outra loja, não aparece", async () => {
    mockStore({ products: 0 });
    renderNotice({ storeId: "outra-loja", variant: "card" });

    await waitFor(() => expect(getRestaurant).toHaveBeenCalled());
    await waitFor(() => expect(getOpeningHoursByCompany).toHaveBeenCalled());
    expect(screen.queryByText("Cadastro incompleto")).not.toBeInTheDocument();
  });

  it("na página da própria loja, aparece", async () => {
    mockStore({ products: 0 });
    renderNotice({ storeId: STORE_ID, variant: "card" });

    expect(await screen.findByText("Cadastro incompleto")).toBeInTheDocument();
    expect(screen.getByText(/falta cardápio$/)).toBeInTheDocument();
  });

  it("se a busca da loja falhar, não cobra passo nenhum", async () => {
    mockStore({ products: 0 });
    getRestaurant.mockRejectedValue(new Error("falhou"));
    renderNotice();

    await waitFor(() => expect(getRestaurant).toHaveBeenCalled());
    expect(screen.queryByText("Cadastro incompleto")).not.toBeInTheDocument();
  });
});
