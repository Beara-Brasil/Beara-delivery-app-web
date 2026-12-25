import type { ProductVariation } from "@/services/api";

/**
 * Tamanho que o cliente consegue pedir de fato: disponível e com estoque.
 * Mesmo critério do "A partir de" do cardápio - `stockQuantity` ausente
 * conta como zero.
 */
export const isSellableVariation = (variation: ProductVariation) =>
  variation.isAvailable && (variation.stockQuantity ?? 0) > 0;

/**
 * Menor acréscimo (priceModifier) entre os tamanhos vendáveis de cada prato.
 * É o que vira o "A partir de": o menor total do prato é o preço base mais
 * esse acréscimo. Prato sem tamanho vendável não entra no mapa.
 */
export function minSellableModifierByProduct(
  variations: ProductVariation[],
): Map<string, number> {
  const byProduct = new Map<string, number>();

  variations.forEach((variation) => {
    if (!isSellableVariation(variation)) return;

    const current = byProduct.get(variation.productId);
    if (current === undefined || variation.priceModifier < current) {
      byProduct.set(variation.productId, variation.priceModifier);
    }
  });

  return byProduct;
}

/**
 * Tamanho base: variação com priceModifier 0, ou seja, o próprio preço
 * base do prato como opção de tamanho. Sem ele o cliente não consegue
 * pedir o prato pelo preço base quando existem tamanhos (LDMF-271).
 */
export const isBaseSizeVariation = (variation: ProductVariation) =>
  variation.priceModifier === 0;
