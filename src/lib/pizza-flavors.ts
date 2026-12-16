import type { OrderItemFlavor, OrderItemFlavorRequest } from "@/services/api-types";

export type OrderItemFlavorLike = {
  productId?: string;
  productVariationId?: string;
  fraction?: number | string | null;
  priceSnapshot?: number | string | null;
  observations?: string | null;
  position?: number | null;
  name?: string | null;
  sizeName?: string | null;
  product?: { id?: string; name?: string | null } | null;
  productVariation?: { id?: string; name?: string | null } | null;
};

const UNICODE_FRACTIONS: Record<number, string> = {
  2: "½",
  3: "⅓",
  4: "¼",
};

/**
 * Formata a fração de um sabor: 0.5 -> "½", 1/3 -> "⅓", 0.25 -> "¼",
 * e "1/N" para N de 5 a 8.
 */
export function formatFlavorFraction(
  fraction?: number | string | null,
  totalFlavors?: number,
): string {
  const numeric = Number(fraction);
  if (Number.isFinite(numeric) && numeric > 0 && numeric < 1) {
    const denominator = Math.round(1 / numeric);
    if (denominator >= 2) {
      return UNICODE_FRACTIONS[denominator] ?? `1/${denominator}`;
    }
  }
  if (totalFlavors && totalFlavors >= 2) {
    return UNICODE_FRACTIONS[totalFlavors] ?? `1/${totalFlavors}`;
  }
  return "";
}

export function getFlavorDisplayName(flavor: OrderItemFlavorLike): string {
  return (
    flavor.product?.name?.trim() ||
    flavor.name?.trim() ||
    "Sabor"
  );
}

export function getFlavorSizeName(flavors: OrderItemFlavorLike[]): string | null {
  for (const flavor of flavors) {
    const size =
      flavor.productVariation?.name?.trim() || flavor.sizeName?.trim() || "";
    if (size) return size;
  }
  return null;
}

/**
 * Ordena os sabores por `position` (quando presente) e monta o rótulo
 * "½ Mussarela + ½ Camarão (Grande)" previsto em pizza-meio-a-meio.md.
 */
export function formatFlavorsSummary(
  flavors?: OrderItemFlavorLike[] | null,
  fallbackSize?: string | null,
): string | null {
  if (!Array.isArray(flavors) || flavors.length === 0) return null;

  const ordered = [...flavors].sort(
    (a, b) => Number(a.position ?? 0) - Number(b.position ?? 0),
  );
  const count = ordered.length;
  const parts = ordered.map((flavor) => {
    const frac = formatFlavorFraction(flavor.fraction, count);
    const name = getFlavorDisplayName(flavor);
    return frac ? `${frac} ${name}` : name;
  });

  const size = getFlavorSizeName(ordered) || fallbackSize?.trim() || null;
  const joined = parts.join(" + ");
  return size ? `${joined} (${size})` : joined;
}

/** Observações preenchidas por metade/sabor. */
export function getFlavorObservations(
  flavors?: OrderItemFlavorLike[] | null,
): { flavorName: string; observations: string }[] {
  if (!Array.isArray(flavors) || flavors.length === 0) return [];
  const ordered = [...flavors].sort(
    (a, b) => Number(a.position ?? 0) - Number(b.position ?? 0),
  );
  return ordered
    .filter((f) => Boolean(f.observations?.trim()))
    .map((f) => ({
      flavorName: getFlavorDisplayName(f),
      observations: f.observations!.trim(),
    }));
}

/**
 * Regra do backend: soma das frações do preço de cada sabor no tamanho,
 * arredondando uma única vez no total (pizza-meio-a-meio.md).
 */
export function calculateMultiFlavorUnitPrice(flavorPrices: number[]): number {
  if (flavorPrices.length === 0) return 0;
  const sum = flavorPrices.reduce((acc, price) => acc + (Number(price) || 0), 0);
  return Math.round((sum / flavorPrices.length) * 100) / 100;
}

/**
 * Chave determinística para agrupar no carrinho a mesma combinação de sabores
 * em qualquer ordem (como faz o backend).
 */
export function buildFlavorsLineKey(
  flavors?: OrderItemFlavorRequest[] | OrderItemFlavor[] | null,
): string {
  if (!Array.isArray(flavors) || flavors.length === 0) return "";
  return flavors
    .map((f) =>
      `${f.productId}:${f.productVariationId}:${(f.observations ?? "").trim()}`,
    )
    .sort()
    .join("|");
}
