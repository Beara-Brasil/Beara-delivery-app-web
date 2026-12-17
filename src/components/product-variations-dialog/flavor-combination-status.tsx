"use client";

import { useProductFlavorOptions } from "@/hooks/use-product-flavor-options";
import { summarizeFlavorNames } from "@/lib/pizza-size";
import type { ProductVariation } from "@/services/api";
import { Check, Lightbulb } from "lucide-react";

interface FlavorCombinationStatusProps {
  productId: string;
  variation: ProductVariation;
  categoryName?: string | null;
}

/**
 * Com quem este tamanho combina no meio a meio. Usa a mesma rota do modal do
 * cliente (GET /product/:id/flavor-options), então mostra exatamente o que o
 * cliente vai ver.
 */
export function FlavorCombinationStatus({
  productId,
  variation,
  categoryName,
}: FlavorCombinationStatusProps) {
  const { data, isLoading } = useProductFlavorOptions(
    productId,
    variation.id,
    variation.maxFlavors,
  );

  if ((variation.maxFlavors ?? 1) <= 1 || isLoading || data === undefined) {
    return null;
  }

  const others = (data?.flavors ?? []).filter(
    (flavor) => flavor.productId !== productId,
  );

  if (others.length === 0) {
    const where = categoryName ? `na categoria "${categoryName}"` : "nesta categoria";
    return (
      <p className="mt-0.5 flex items-start gap-1 text-[10.5px] font-semibold text-brand-700 dark:text-brand-300">
        <Lightbulb className="mt-px h-3.5 w-3.5 shrink-0 text-amber-500" />
        <span>
          <strong>Dica:</strong> para o cliente poder dividir sabores, cadastre
          outra pizza com o tamanho &quot;{variation.name}&quot; {where}.
        </span>
      </p>
    );
  }

  return (
    <p className="mt-0.5 flex items-start gap-1 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-400">
      <Check className="mt-px h-3 w-3 shrink-0" />
      <span>
        Combina com {summarizeFlavorNames(others.map((flavor) => flavor.name))}
      </span>
    </p>
  );
}
