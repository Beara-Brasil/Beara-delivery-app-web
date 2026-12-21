import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  reportBackendResponse,
  resetBackendStatusForTests,
} from "@/lib/backend-status";
import { saveTeamOrders } from "@/lib/team-offline-orders";

vi.mock("@/stores/auth-store", () => ({
  useAuthStore: (
    selector: (state: { user: null; isAuthenticated: boolean }) => unknown,
  ) => selector({ user: null, isAuthenticated: false }),
}));

const { SavedOrdersView } = await import("./index");

// Dados inventados.
const ORDERS = [
  {
    id: "order-1",
    orderNumber: 6,
    status: "IN_PRODUCTION",
    created_at: "2026-12-20T17:30:00.000Z",
    fulfillmentType: "DELIVERY",
    totalValue: 45,
    changeFor: "50",
    orderedItems: [
      {
        productId: "prod-1",
        quantity: 1,
        unitPrice: 40,
        product: { name: "Pizza calabresa" },
        observations: "bem assada",
        variations: [{ priceSnapshot: 0, productVariation: { name: "Grande" } }],
      },
    ],
    payments: [{ status: "PENDING", paymentMethod: "CASH" }],
  },
  {
    id: "order-2",
    orderNumber: 7,
    status: "ORDERED",
    created_at: "2026-12-20T17:40:00.000Z",
    fulfillmentType: "PICKUP",
    totalValue: 20,
    mercadoPagoOrderId: "mp-1",
    orderedItems: [{ productId: "prod-2", quantity: 2, unitPrice: 10, product: { name: "Coxinha" } }],
    payments: [{ status: "COMPLETED", paymentMethod: "PIX" }],
  },
];

afterEach(() => {
  localStorage.clear();
  resetBackendStatusForTests();
});

describe("SavedOrdersView", () => {
  it("mostra os pedidos salvos para a cozinha e a soma para o caixa", () => {
    saveTeamOrders({ companyId: "comp-1", source: "kitchen", orders: ORDERS });
    render(<SavedOrdersView />);

    expect(screen.getByText("Pedido nº 6")).toBeTruthy();
    expect(screen.getByText("Pedido nº 7")).toBeTruthy();
    expect(screen.getByText("Grande")).toBeTruthy();
    expect(screen.getByText("Obs.: bem assada")).toBeTruthy();
    expect(screen.getByText("Retirada na loja")).toBeTruthy();
    expect(screen.getByText("Pagar na entrega · Dinheiro")).toBeTruthy();
    expect(screen.getAllByText("Pago online").length).toBeGreaterThan(0);
    expect(
      screen.getByText(/o endereço e o telefone do cliente não ficam salvos/),
    ).toBeTruthy();
  });

  it("com o back fora, o título diz que o servidor caiu", () => {
    saveTeamOrders({ companyId: "comp-1", source: "kitchen", orders: ORDERS });
    render(<SavedOrdersView />);

    act(() => reportBackendResponse(502));

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "O servidor do Beara caiu",
    );
  });

  it("sem cópia, diz que nada foi salvo", () => {
    render(<SavedOrdersView />);

    expect(screen.getByText(/Nenhuma cópia de pedidos da loja/)).toBeTruthy();
  });
});
