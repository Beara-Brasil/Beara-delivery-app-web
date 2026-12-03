import { describe, expect, it } from "vitest";

import { summarizeOrder, toOrderLine } from "./order-breakdown";

describe("toOrderLine", () => {
  it("soma adicionais, variações e ingredientes como o back", () => {
    const line = toOrderLine({
      quantity: 2,
      unitPrice: 30,
      product: { name: "Bear Bacon" },
      variations: [{ priceSnapshot: 5, productVariation: { name: "Duplo" } }],
      addOns: [{ quantity: 2, priceSnapshot: 3, productAddOns: { name: "Cheddar" } }],
      addIngredient: [{ quantity: 1, unitPrice: 4, ingredient: { name: "Bacon" } }],
    });

    expect(line.extras).toEqual([
      { label: "Duplo", amount: 10 },
      { label: "2x Cheddar", amount: 12 },
      { label: "Bacon", amount: 4 },
    ]);
    // 2 × 30 + 10 + 12 + 4
    expect(line.lineTotal).toBe(86);
  });

  it("sem extras, a linha é quantidade × preço; sem preço, usa o de venda", () => {
    expect(toOrderLine({ quantity: 3, unitPrice: 9.9, product: { name: "Suco" } }).lineTotal).toBe(29.7);
    expect(toOrderLine({ quantity: 0, product: { salePrice: 9 } })).toMatchObject({
      name: "Item",
      quantity: 1,
      lineTotal: 9,
    });
  });

  it("ingrediente sem nome (a rota não inclui o cadastro) ainda aparece", () => {
    const line = toOrderLine({
      quantity: 1,
      unitPrice: 10,
      addIngredient: [{ quantity: 1, unitPrice: 2 }],
    });
    expect(line.extras).toEqual([{ label: "Ingrediente extra", amount: 2 }]);
  });
});

describe("summarizeOrder", () => {
  it("fecha a conta: subtotal + entrega − desconto = total", () => {
    const lines = [toOrderLine({ quantity: 1, unitPrice: 50 })];
    expect(summarizeOrder({ lines, totalShipping: 5, discount: 10, total: 45 })).toEqual({
      subtotal: 50,
      deliveryFee: 5,
      discount: 10,
      other: 0,
      total: 45,
    });
  });

  it("o que o total tem a mais que a soma vira 'outros valores', sem esconder dinheiro", () => {
    // Pedido nº 4 do teste local: itens 75,70, frete 5, total 104,70.
    const lines = [9.9, 32.9, 32.9].map((unitPrice) => toOrderLine({ quantity: 1, unitPrice }));
    expect(summarizeOrder({ lines, totalShipping: 5, discount: 0, total: 104.7 })).toMatchObject({
      subtotal: 75.7,
      deliveryFee: 5,
      other: 24,
    });
  });

  it("meio centavo de arredondamento não vira linha", () => {
    const lines = [toOrderLine({ quantity: 3, unitPrice: 3.333 })];
    expect(summarizeOrder({ lines, total: 10 }).other).toBe(0);
  });
});
