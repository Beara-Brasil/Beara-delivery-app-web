import type { Product, ProductVariation } from "@/services/api";
import { describe, expect, it } from "vitest";
import { buildSizeSuggestions, normalizeSizeName } from "./size-suggestions";

const product = (id: string, name: string, categoryId: string) =>
  ({ id, name, productCategories: [{ categoryId }] }) as unknown as Product;

const size = (productId: string, name: string, extra: Partial<ProductVariation> = {}) =>
  ({ id: `${productId}-${name}`, productId, name, priceModifier: 0, isAvailable: true, ...extra }) as ProductVariation;

const products = [
  product("calabresa", "Pizza Calabresa", "pizzas"),
  product("mussarela", "Pizza Mussarela", "pizzas"),
  product("burger", "Bear Classic", "burgers"),
  product("nova", "Pizza Nova", "pizzas"),
];

const variations = [
  size("calabresa", "Grande", { maxFlavors: 3, recipeFactor: 1, doughIngredientId: "massa-g", doughQuantity: 1 }),
  size("mussarela", "grande", { maxFlavors: 3, recipeFactor: 1, doughIngredientId: "massa-g", doughQuantity: 1 }),
  size("calabresa", "Broto", { maxFlavors: 1, recipeFactor: 0.5 }),
  size("burger", "Duplo"),
];

describe("buildSizeSuggestions", () => {
  it("sugere os tamanhos das outras pizzas da categoria, juntando o mesmo nome", () => {
    const suggestions = buildSizeSuggestions({
      products,
      variations,
      categoryId: "pizzas",
      currentProductId: "nova",
    });

    expect(suggestions.map((s) => s.name)).toEqual(["Grande", "Broto"]);
    expect(suggestions[0]).toMatchObject({
      productNames: ["Pizza Calabresa", "Pizza Mussarela"],
      maxFlavors: 3,
      recipeFactor: 1,
      doughIngredientId: "massa-g",
    });
  });

  it("ignora tamanhos de outra categoria e do próprio prato", () => {
    const suggestions = buildSizeSuggestions({
      products,
      variations,
      categoryId: "pizzas",
      currentProductId: "calabresa",
    });
    expect(suggestions.map((s) => s.name)).toEqual(["grande"]);
  });

  it("não sugere o que o prato já tem nem sem categoria", () => {
    expect(
      buildSizeSuggestions({ products, variations, categoryId: "pizzas", existingNames: ["GRANDE"] }).map(
        (s) => s.name,
      ),
    ).toEqual(["Broto"]);
    expect(buildSizeSuggestions({ products, variations, categoryId: "" })).toEqual([]);
  });
});

describe("normalizeSizeName", () => {
  it("compara sem acento, maiúscula e espaço extra, como o back", () => {
    expect(normalizeSizeName("  Média  Grande ")).toBe("media grande");
  });
});
