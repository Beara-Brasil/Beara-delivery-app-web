"use client";

import { Input } from "@/components/ui/input";
import { formatFlavorFraction } from "@/lib/pizza-flavors";
import { cn } from "@/lib/utils";
import type { ProductFlavorOption } from "@/services/api";
import { formatCurrency } from "@/utils";
import { Check, Pizza } from "lucide-react";

interface FlavorSelectorProps {
  baseProductId: string;
  sizeName: string;
  maxFlavors: number;
  flavors: ProductFlavorOption[];
  selectedExtraIds: string[];
  observationsByProductId: Record<string, string>;
  onToggleExtraFlavor: (productId: string) => void;
  onObservationChange: (productId: string, value: string) => void;
}

/**
 * Seletor de sabores adicionais para pizza meio a meio (LDMF-602).
 * O sabor aberto entra sempre como 1ª fração; os demais sabores compatíveis
 * podem ser marcados até `effectiveMaxFlavors`, com observação opcional por
 * metade e itens `available: false` desabilitados.
 */
export function FlavorSelector({
  baseProductId,
  sizeName,
  maxFlavors,
  flavors,
  selectedExtraIds,
  observationsByProductId,
  onToggleExtraFlavor,
  onObservationChange,
}: FlavorSelectorProps) {
  if (maxFlavors <= 1 || flavors.length <= 1) return null;

  const baseFlavor = flavors.find((f) => f.productId === baseProductId);
  const selectedAll = [
    ...(baseFlavor ? [baseFlavor] : []),
    ...flavors.filter(
      (f) =>
        f.productId !== baseProductId &&
        selectedExtraIds.includes(f.productId),
    ),
  ];

  // Regra do back: vale o menor maxFlavors entre os sabores escolhidos (teto 8).
  const effectiveMaxFlavors = Math.min(
    8,
    maxFlavors,
    ...selectedAll.map((f) => f.maxFlavors || maxFlavors),
  );
  const totalSelected = selectedAll.length;
  const fractionLabel =
    totalSelected >= 2 ? formatFlavorFraction(1 / totalSelected, totalSelected) : "";

  return (
    <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Pizza className="h-3.5 w-3.5 text-brand-500" />
          <span className="text-xs font-extrabold text-foreground">
            Sabores ({sizeName})
          </span>
        </div>
        <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[10.5px] font-bold text-brand-700 dark:bg-brand-950/40 dark:text-brand-300">
          {totalSelected} de até {effectiveMaxFlavors}
        </span>
      </div>

      <p className="text-[11px] text-muted-foreground">
        Quer dividir em mais sabores? O preço é a média das frações escolhidas.
      </p>

      <div className="space-y-1.5">
        {flavors.map((flavor) => {
          const isBase = flavor.productId === baseProductId;
          const isSelected =
            isBase || selectedExtraIds.includes(flavor.productId);
          const reachedLimit =
            !isSelected && totalSelected >= effectiveMaxFlavors;
          const isDisabled = !isBase && (!flavor.available || reachedLimit);
          const partPrice =
            totalSelected >= 2 ? flavor.price / totalSelected : flavor.price;

          return (
            <div
              key={flavor.productId}
              className={cn(
                "rounded-lg border px-2.5 py-2 transition-colors",
                isSelected
                  ? "border-brand-500 bg-brand-50/40 dark:bg-brand-950/30"
                  : "border-border bg-card",
                !flavor.available && "opacity-55",
              )}
            >
              <button
                type="button"
                disabled={isBase || isDisabled}
                onClick={() => onToggleExtraFlavor(flavor.productId)}
                className="flex w-full items-center justify-between gap-2 text-left disabled:cursor-default"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={cn(
                      "flex h-4 w-4 shrink-0 items-center justify-center rounded border text-white",
                      isSelected
                        ? "border-brand-500 bg-brand-500"
                        : "border-border bg-card",
                    )}
                  >
                    {isSelected && <Check className="h-3 w-3" />}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-foreground">
                      {isSelected && fractionLabel ? `${fractionLabel} ` : ""}
                      {flavor.name}
                      {isBase && (
                        <span className="ml-1.5 text-[10px] font-semibold text-muted-foreground">
                          (selecionado)
                        </span>
                      )}
                    </p>
                    {!flavor.available && (
                      <p className="text-[10px] font-semibold text-red-500">
                        Indisponível no momento
                      </p>
                    )}
                  </div>
                </div>
                <span className="shrink-0 text-xs font-bold text-foreground">
                  {isSelected && totalSelected >= 2
                    ? `${formatCurrency(partPrice)} (${fractionLabel})`
                    : formatCurrency(flavor.price)}
                </span>
              </button>

              {isSelected && totalSelected >= 2 && (
                <div className="mt-2 pl-6">
                  <Input
                    value={observationsByProductId[flavor.productId] ?? ""}
                    onChange={(e) =>
                      onObservationChange(flavor.productId, e.target.value)
                    }
                    placeholder={`Obs. para ${flavor.name} (ex.: sem cebola)`}
                    maxLength={200}
                    className="h-7 rounded-md bg-card text-[11px]"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
