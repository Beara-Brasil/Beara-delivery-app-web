import { describe, expect, it } from "vitest";
import {
  buildFlavorsLineKey,
  calculateMultiFlavorUnitPrice,
  formatFlavorFraction,
  formatFlavorsSummary,
  getFlavorObservations,
} from "./pizza-flavors";
import { toOrderLine } from "./order-breakdown";

describe("pizza-flavors (LDMF-602)", () => {
  it("formata frações corretamente (½, ⅓, ¼ e 1/N)", () => {
    expect(formatFlavorFraction(0.5)).toBe("½");
    expect(formatFlavorFraction(1 / 3)).toBe("⅓");
    expect(formatFlavorFraction(0.25)).toBe("¼");
    expect(formatFlavorFraction(0.2)).toBe("1/5");
    expect(formatFlavorFraction(null, 2)).toBe("½");
  });

  it("monta resumo '½ Mussarela + ½ Camarão (Grande)' respeitando position", () => {
    const summary = formatFlavorsSummary([
      {
        productId: "p2",
        productVariationId: "v2",
        fraction: 0.5,
        position: 1,
        product: { id: "p2", name: "Camarão" },
        productVariation: { id: "v2", name: "Grande" },
      },
      {
        productId: "p1",
        productVariationId: "v1",
        fraction: 0.5,
        position: 0,
        product: { id: "p1", name: "Mussarela" },
        productVariation: { id: "v1", name: "Grande" },
      },
    ]);

    expect(summary).toBe("½ Mussarela + ½ Camarão (Grande)");
  });

  it("extrai apenas observações não vazias por sabor", () => {
    const obs = getFlavorObservations([
      {
        position: 0,
        observations: "   ",
        product: { name: "Mussarela" },
      },
      {
        position: 1,
        observations: "sem cebola",
        product: { name: "Camarão" },
      },
    ]);

    expect(obs).toEqual([
      { flavorName: "Camarão", observations: "sem cebola" },
    ]);
  });

  it("calcula preço unitário pela média das frações arredondando uma única vez", () => {
    expect(calculateMultiFlavorUnitPrice([40, 70])).toBe(55);
    expect(calculateMultiFlavorUnitPrice([40, 50, 55])).toBe(48.33);
    expect(calculateMultiFlavorUnitPrice([])).toBe(0);
  });

  it("gera mesma chave para a mesma combinação em qualquer ordem e separa observações diferentes", () => {
    const k1 = buildFlavorsLineKey([
      { productId: "a", productVariationId: "va" },
      { productId: "b", productVariationId: "vb", observations: "sem cebola" },
    ]);
    const k2 = buildFlavorsLineKey([
      { productId: "b", productVariationId: "vb", observations: "sem cebola" },
      { productId: "a", productVariationId: "va" },
    ]);
    const k3 = buildFlavorsLineKey([
      { productId: "a", productVariationId: "va" },
      { productId: "b", productVariationId: "vb" },
    ]);

    expect(k1).toBe(k2);
    expect(k1).not.toBe(k3);
  });

  it("toOrderLine usa resumo dos sabores e inclui observação por metade", () => {
    const line = toOrderLine({
      quantity: 1,
      unitPrice: 55,
      product: { name: "Mussarela" },
      flavors: [
        {
          position: 0,
          fraction: 0.5,
          product: { name: "Mussarela" },
          productVariation: { name: "Grande" },
        },
        {
          position: 1,
          fraction: 0.5,
          observations: "sem cebola",
          product: { name: "Camarão" },
          productVariation: { name: "Grande" },
        },
      ],
    });

    expect(line.name).toBe("½ Mussarela + ½ Camarão (Grande)");
    expect(line.lineTotal).toBe(55);
    expect(line.extras).toEqual([
      { label: "Camarão: sem cebola", amount: 0 },
    ]);
  });
});
