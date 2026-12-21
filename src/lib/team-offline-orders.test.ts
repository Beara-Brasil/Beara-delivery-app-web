import { afterEach, describe, expect, it } from "vitest";

import {
  reportBackendResponse,
  resetBackendStatusForTests,
} from "@/lib/backend-status";

import {
  TEAM_ORDERS_MAX_AGE_MS,
  readTeamOrders,
  saveTeamOrders,
  summarizeTeamPayments,
  toTeamOrder,
  type TeamSourceOrder,
} from "./team-offline-orders";

const KEY = "team-open-orders";
const NOW = Date.parse("2026-12-20T18:00:00.000Z");
const STAFF = { role: "cook", companyId: "comp-1" };

// Dados inventados, no formato de /order/company/status/:status.
function makeOrder(overrides: Partial<TeamSourceOrder> = {}): TeamSourceOrder & {
  customer: { id: string; name: string; phone: string };
  delivery: unknown;
} {
  return {
    id: "order-1",
    orderNumber: 6,
    status: "ORDERED",
    created_at: "2026-12-20T17:30:00.000Z",
    fulfillmentType: "DELIVERY",
    totalValue: 47.5,
    changeFor: "100",
    observations: "Capricha no molho",
    customer: { id: "cust-1", name: "Fulano de Teste", phone: "(28) 90000-0000" },
    delivery: {
      id: "del-1",
      status: "PENDING",
      observations: "Portão azul",
      deliveryAddress: { street: "Rua Inventada", number: "123" },
    },
    orderedItems: [
      {
        productId: "prod-1",
        quantity: 2,
        unitPrice: 20,
        product: { name: "xTudo" },
        observations: "sem cebola",
        variations: [{ priceSnapshot: 0, productVariation: { name: "Grande" } }],
        addOns: [{ quantity: 1, priceSnapshot: 2.5, productAddOns: { name: "Bacon extra" } }],
      },
    ],
    payments: [{ status: "PENDING", paymentMethod: "CASH" }],
    ...overrides,
  };
}

afterEach(() => {
  localStorage.clear();
  resetBackendStatusForTests();
});

describe("cópia dos pedidos da loja no aparelho", () => {
  it("guarda o pedido sem nome, telefone nem endereço do cliente", () => {
    saveTeamOrders({ companyId: "comp-1", source: "kitchen", orders: [makeOrder()] }, NOW);

    const raw = localStorage.getItem(KEY) ?? "";
    expect(raw).not.toContain("Fulano");
    expect(raw).not.toContain("90000");
    expect(raw).not.toContain("Rua Inventada");
    expect(raw).not.toContain("Portão azul");

    const snapshot = readTeamOrders(STAFF, NOW);
    expect(snapshot?.orders).toHaveLength(1);
    const [order] = snapshot!.orders;
    expect(order).toMatchObject({
      orderNumber: "6",
      status: "ORDERED",
      fulfillmentType: "DELIVERY",
      note: "Capricha no molho",
      total: 47.5,
    });
    expect(order.lines[0]).toMatchObject({
      productId: "prod-1",
      name: "xTudo",
      quantity: 2,
      note: "sem cebola",
    });
    expect(order.lines[0].extras.map((extra) => extra.label)).toEqual([
      "Grande",
      "Bacon extra",
    ]);
    expect(order.payment.title).toBe("Pagar na entrega");
    expect(order.payment.detail).toContain("troco para");
    expect(order.payment.group).toBe("Pagar na entrega · Dinheiro");
  });

  it("guarda só os pedidos em aberto", () => {
    saveTeamOrders(
      {
        companyId: "comp-1",
        source: "financial",
        orders: [
          makeOrder({ id: "a", status: "IN_PRODUCTION" }),
          makeOrder({ id: "b", status: "COMPLETED" }),
          makeOrder({ id: "c", status: "CANCELED" }),
          makeOrder({ id: "d", status: "AWAITING_PAYMENT" }),
          makeOrder({ id: "e", status: "READY_FOR_PICKUP" }),
        ],
      },
      NOW,
    );

    expect(readTeamOrders(STAFF, NOW)?.orders.map((order) => order.id)).toEqual(["a", "e"]);
  });

  it("com o back fora do ar não grava por cima da cópia boa", () => {
    saveTeamOrders({ companyId: "comp-1", source: "kitchen", orders: [makeOrder()] }, NOW);
    reportBackendResponse(502);

    saveTeamOrders({ companyId: "comp-1", source: "financial", orders: [] }, NOW + 1000);

    expect(readTeamOrders(STAFF, NOW + 1000)?.orders).toHaveLength(1);
  });

  it("mostra sem conta logada: com o back fora, o boot desloga a equipe no front", () => {
    saveTeamOrders({ companyId: "comp-1", source: "kitchen", orders: [makeOrder()] }, NOW);

    expect(readTeamOrders(null, NOW)).not.toBeNull();
  });

  it("apaga quando entra conta de cliente ou de outra loja", () => {
    saveTeamOrders({ companyId: "comp-1", source: "kitchen", orders: [makeOrder()] }, NOW);
    expect(readTeamOrders({ role: "client", companyId: null }, NOW)).toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();

    saveTeamOrders({ companyId: "comp-1", source: "kitchen", orders: [makeOrder()] }, NOW);
    expect(readTeamOrders({ role: "manager", companyId: "comp-2" }, NOW)).toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("vence em 12 horas", () => {
    saveTeamOrders({ companyId: "comp-1", source: "kitchen", orders: [makeOrder()] }, NOW);

    expect(readTeamOrders(STAFF, NOW + TEAM_ORDERS_MAX_AGE_MS + 1)).toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("soma o caixa por forma de pagamento", () => {
    const orders = [
      makeOrder({ id: "a", totalValue: 30 }),
      makeOrder({ id: "b", totalValue: 20.1 }),
      makeOrder({
        id: "c",
        totalValue: 50,
        payments: [{ status: "PENDING", paymentMethod: "PIX" }],
      }),
      makeOrder({
        id: "d",
        totalValue: 40,
        mercadoPagoOrderId: "mp-1",
        payments: [{ status: "COMPLETED", paymentMethod: "PIX" }],
      }),
    ]
      .map(toTeamOrder)
      .filter((order) => order !== null);

    expect(summarizeTeamPayments(orders)).toEqual([
      { group: "Pagar na entrega · Dinheiro", count: 2, total: 50.1 },
      { group: "Pagar na entrega · PIX", count: 1, total: 50 },
      { group: "Pago online", count: 1, total: 40 },
    ]);
  });
});
