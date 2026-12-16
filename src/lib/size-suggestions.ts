import type { Product, ProductVariation } from "@/services/api";

/**
 * Sugestões de tamanho para um prato: os tamanhos que os outros pratos da
 * mesma categoria já usam. No meio a meio as pizzas só combinam quando o
 * tamanho tem o mesmo nome (o back compara sem acento e sem maiúscula), então
 * reaproveitar o nome evita a pizza ficar sem par (LDMF-602).
 */
export interface SizeSuggestion {
  name: string;
  /** Pratos da categoria que já têm este tamanho. */
  productNames: string[];
  maxFlavors: number;
  recipeFactor: number;
  doughIngredientId: string | null;
  doughQuantity?: number;
}

/** Mesmo critério do back (normalizeSizeName): sem acento, minúsculo, espaços únicos. */
export const normalizeSizeName = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

const productInCategory = (product: Product, categoryId: string) =>
  product.productCategories?.some(
    (pc) => pc.categoryId === categoryId || pc.category?.id === categoryId,
  ) ?? false;

/** Valor mais frequente; empate fica com o primeiro que apareceu. */
function mostCommon<T>(values: T[]): T {
  const counts = new Map<string, { value: T; count: number }>();
  for (const value of values) {
    const key = JSON.stringify(value ?? null);
    const entry = counts.get(key);
    if (entry) entry.count += 1;
    else counts.set(key, { value, count: 1 });
  }
  let best = { value: values[0], count: 0 };
  for (const entry of counts.values()) {
    if (entry.count > best.count) best = entry;
  }
  return best.value;
}

export function buildSizeSuggestions(params: {
  products: Product[];
  variations: ProductVariation[];
  categoryId: string | null | undefined;
  currentProductId?: string | null;
  /** Tamanhos que o prato já tem: não aparecem como sugestão. */
  existingNames?: string[];
}): SizeSuggestion[] {
  const { products, variations, categoryId, currentProductId } = params;
  if (!categoryId) return [];

  const siblings = new Map(
    products
      .filter((product) => product.id !== currentProductId)
      .filter((product) => productInCategory(product, categoryId))
      .map((product) => [product.id, product.name] as const),
  );
  if (siblings.size === 0) return [];

  const taken = new Set((params.existingNames ?? []).map(normalizeSizeName));
  const groups = new Map<string, ProductVariation[]>();
  for (const variation of variations) {
    if (!siblings.has(variation.productId)) continue;
    const key = normalizeSizeName(variation.name);
    if (!key || taken.has(key)) continue;
    groups.set(key, [...(groups.get(key) ?? []), variation]);
  }

  return [...groups.values()]
    .map((group) => ({
      name: mostCommon(group.map((v) => v.name.trim())),
      productNames: [...new Set(group.map((v) => siblings.get(v.productId)!))],
      maxFlavors: mostCommon(group.map((v) => v.maxFlavors ?? 1)),
      recipeFactor: mostCommon(group.map((v) => v.recipeFactor ?? 1)),
      doughIngredientId: mostCommon(group.map((v) => v.doughIngredientId ?? null)),
      doughQuantity: mostCommon(group.map((v) => v.doughQuantity)),
    }))
    .sort(
      (a, b) =>
        b.productNames.length - a.productNames.length ||
        a.recipeFactor - b.recipeFactor ||
        a.name.localeCompare(b.name),
    );
}
