import { afterEach, describe, expect, it } from "vitest";

import {
  LAST_ORDER_MAX_AGE_MS,
  RECENT_ORDERS_LIMIT,
  clearLastOrder,
  lastOrderPaymentLabel,
  readLastOrder,
  readRecentOrders,
  saveLastOrder,
  toLastOrderItems,
} from "./last-order";

const KEY = "last-order";
const NOW = Date.parse("2026-12-18T20:00:00.000Z");

const ORDER = {
  ownerId: "user-1",
  orderId: "order-1",
  orderNumber: 6,
  store: { id: "comp-1", name: "Lanchonete do Bear", phone: "(28) 99999-0000" },
  fulfillmentType: "DELIVERY" as const,
  paymentLabel: "Dinheiro na entrega",
  items: [{ name: "xTudo", quantity: 2, unitPrice: 20, details: [] }],
  total: 47.5,
};

afterEach(() => {
  localStorage.clear();
});

describe("último pedido salvo no aparelho", () => {
  it("guarda e devolve o pedido para a mesma conta", () => {
    saveLastOrder(ORDER, NOW);

    expect(readLastOrder("user-1", NOW + 1000)).toMatchObject({
      ...ORDER,
      version: 1,
      savedAt: "2026-12-18T20:00:00.000Z",
    });
  });

  it("mostra sem conta logada: com o back fora, o boot desloga o cliente no front", () => {
    saveLastOrder(ORDER, NOW);

    expect(readLastOrder(null, NOW)).not.toBeNull();
  });

  it("apaga quando outra conta entra no aparelho", () => {
    saveLastOrder(ORDER, NOW);

    expect(readLastOrder("user-2", NOW)).toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("apaga depois de 12 horas", () => {
    saveLastOrder(ORDER, NOW);

    expect(readLastOrder("user-1", NOW + LAST_ORDER_MAX_AGE_MS)).not.toBeNull();
    expect(readLastOrder("user-1", NOW + LAST_ORDER_MAX_AGE_MS + 1)).toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("descarta conteúdo ilegível ou de outro formato", () => {
    localStorage.setItem(KEY, "{quebrado");
    expect(readLastOrder("user-1", NOW)).toBeNull();

    localStorage.setItem(KEY, JSON.stringify({ version: 2, total: 1 }));
    expect(readLastOrder("user-1", NOW)).toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("clearLastOrder apaga", () => {
    saveLastOrder(ORDER, NOW);
    clearLastOrder();
    expect(readLastOrder("user-1", NOW)).toBeNull();
  });
});

describe("toLastOrderItems", () => {
  it("leva tamanho, sabores e complementos, e deixa de fora o que o cliente escreveu", () => {
    const items = toLastOrderItems([
      {
        name: "Pizza",
        quantity: 1,
        price: 60,
        variationLabel: "Grande",
        flavorSummary: "½ Calabresa · ½ Mussarela",
        addOnLabels: ["Borda de catupiry", " "],
        // Campo de texto livre do cliente: não pode ir para o aparelho.
        flavorObservations: [{ flavorName: "Calabresa", observations: "Rua X, 10" }],
      } as Parameters<typeof toLastOrderItems>[0][number],
    ]);

    expect(items).toEqual([
      {
        name: "Pizza",
        quantity: 1,
        unitPrice: 60,
        details: ["Grande", "½ Calabresa · ½ Mussarela", "Borda de catupiry"],
      },
    ]);
    expect(JSON.stringify(items)).not.toContain("Rua X");
  });
});

describe("lastOrderPaymentLabel", () => {
  it("diz se é na entrega ou na retirada", () => {
    expect(lastOrderPaymentLabel("pix_on_delivery", "DELIVERY")).toBe(
      "Pix na entrega",
    );
    expect(lastOrderPaymentLabel("cash", "PICKUP")).toBe("Dinheiro na retirada");
  });

  it("online diz só a forma, sem dizer que foi pago", () => {
    expect(lastOrderPaymentLabel("online_mercado_pago", "DELIVERY")).toBe(
      "Pix ou cartão online (Mercado Pago)",
    );
  });
});

describe("vários pedidos recentes", () => {
  const order = (orderId: string, orderNumber: number) => ({
    ...ORDER,
    orderId,
    orderNumber,
  });

  it("guarda todos, do mais novo para o mais antigo", () => {
    saveLastOrder(order("order-1", 1), NOW);
    saveLastOrder(order("order-2", 2), NOW + 60_000);
    saveLastOrder(order("order-3", 3), NOW + 120_000);

    expect(
      readRecentOrders("user-1", NOW + 180_000).map((o) => o.orderNumber),
    ).toEqual([3, 2, 1]);
    expect(readLastOrder("user-1", NOW + 180_000)?.orderNumber).toBe(3);
  });

  it("o mesmo pedido salvo de novo não duplica", () => {
    saveLastOrder(order("order-1", 1), NOW);
    saveLastOrder(order("order-1", 1), NOW + 1000);

    expect(readRecentOrders("user-1", NOW + 2000)).toHaveLength(1);
  });

  it("guarda no máximo 10", () => {
    for (let i = 1; i <= 12; i++) {
      saveLastOrder(order(`order-${i}`, i), NOW + i * 1000);
    }

    const orders = readRecentOrders("user-1", NOW + 20_000);
    expect(orders).toHaveLength(RECENT_ORDERS_LIMIT);
    expect(orders[0].orderNumber).toBe(12);
  });

  it("cada pedido vence nas suas 12 horas", () => {
    saveLastOrder(order("order-1", 1), NOW);
    saveLastOrder(order("order-2", 2), NOW + 60 * 60 * 1000);

    expect(
      readRecentOrders("user-1", NOW + LAST_ORDER_MAX_AGE_MS + 1).map(
        (o) => o.orderNumber,
      ),
    ).toEqual([2]);
  });

  it("lê o formato antigo, de um pedido só", () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        ...ORDER,
        version: 1,
        savedAt: new Date(NOW).toISOString(),
      }),
    );

    expect(readRecentOrders("user-1", NOW)).toHaveLength(1);
  });
});
