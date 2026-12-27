"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  describeSizeConsumption,
  doughWarning,
  isPresetRecipeFactor,
  MAX_FLAVORS_CHOICES,
  parsePositiveDecimal,
  RECIPE_FACTOR_CHOICES,
} from "@/lib/pizza-size";
import { cn } from "@/lib/utils";
import type { Ingredient } from "@/services/api";
import { AlertTriangle, Check } from "lucide-react";
import { useState } from "react";
import { PizzaPortionIcon, PizzaSlicesIcon } from "./pizza-icons";

export interface PizzaSizeValues {
  maxFlavors: string;
  recipeFactor: string;
  doughIngredientId: string;
  doughQuantity: string;
}

interface PizzaSizeOptionsProps {
  sizeName: string;
  values: PizzaSizeValues;
  ingredients: Ingredient[];
  onChange: (patch: Partial<PizzaSizeValues>) => void;
}

const fieldClassName =
  "h-9 rounded-[10px] border-border bg-card text-xs shadow-none focus-visible:ring-1 focus-visible:ring-brand-500";

const selectedClass =
  "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300";
const idleClass = "border-border bg-card text-foreground hover:bg-muted";

/**
 * Cadastro de pizza dentro de um tamanho (LDMF-602): quantos sabores, quanto
 * da receita e qual massa. Perguntas em vez de "fator" e "máx. de sabores".
 */
export function PizzaSizeOptions({
  sizeName,
  values,
  ingredients,
  onChange,
}: PizzaSizeOptionsProps) {
  const maxFlavors = Number(values.maxFlavors) || 1;
  const recipeFactor = parsePositiveDecimal(values.recipeFactor) ?? 1;
  const [customFactor, setCustomFactor] = useState(
    !isPresetRecipeFactor(recipeFactor),
  );

  // Massa em unidades primeiro: é o que costuma ser escolhido.
  const sortedIngredients = [...ingredients].sort((a, b) => {
    const aUn = (a.unit || "un") === "un" ? 0 : 1;
    const bUn = (b.unit || "un") === "un" ? 0 : 1;
    return aUn - bUn || a.description.localeCompare(b.description);
  });
  const dough = ingredients.find((ing) => ing.id === values.doughIngredientId);
  const warning = doughWarning(dough);
  // Quantidade só aparece quando foge do padrão (1 massa por pizza).
  const doughQty = values.doughQuantity.trim();
  const showDoughQty = Boolean(values.doughIngredientId) && doughQty !== "" && doughQty !== "1";

  return (
    <div className="grid gap-4 p-3">
      <div data-guide="tamanho-sabores" className="grid gap-2">
        <Label className="text-[11.5px] font-bold text-foreground">
          Quantos sabores o cliente pode escolher neste tamanho?
        </Label>
        <div
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
          role="group"
          aria-label="Sabores por pizza"
        >
          {MAX_FLAVORS_CHOICES.map((choice) => {
            const selected = maxFlavors === choice.value;
            return (
              <button
                key={choice.value}
                type="button"
                aria-pressed={selected}
                onClick={() => onChange({ maxFlavors: String(choice.value) })}
                className={cn(
                  "relative flex flex-col items-center gap-1.5 rounded-[10px] border px-2 py-2.5 text-[11px] font-bold transition-colors",
                  selected ? selectedClass : idleClass,
                )}
              >
                {selected && (
                  <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand-500 text-white">
                    <Check className="h-2.5 w-2.5" />
                  </span>
                )}
                <PizzaSlicesIcon slices={choice.value} />
                {choice.label}
              </button>
            );
          })}
        </div>
        {maxFlavors > 1 && (
          <p className="text-[10.5px] text-muted-foreground">
            Combina com as pizzas da mesma categoria que também tenham um
            tamanho chamado &quot;{sizeName.trim() || "este nome"}&quot;.
          </p>
        )}
      </div>

      <div data-guide="tamanho-receita" className="grid gap-2">
        <Label className="text-[11.5px] font-bold text-foreground">
          Proporção da receita para este tamanho
        </Label>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Proporção da receita">
          {RECIPE_FACTOR_CHOICES.map((choice) => {
            const selected = !customFactor && recipeFactor === choice.value;
            return (
              <button
                key={choice.value}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setCustomFactor(false);
                  onChange({ recipeFactor: String(choice.value) });
                }}
                className={cn(
                  "flex h-9 items-center gap-1 rounded-[10px] border px-2 text-[11px] font-bold transition-colors",
                  selected ? selectedClass : idleClass,
                )}
              >
                <PizzaPortionIcon fraction={choice.value} />
                {choice.label}
                <span className="font-semibold opacity-70">({choice.hint})</span>
              </button>
            );
          })}
          <button
            type="button"
            aria-pressed={customFactor}
            onClick={() => setCustomFactor(true)}
            className={cn(
              "h-9 rounded-[10px] border px-2.5 text-[11px] font-bold transition-colors",
              customFactor ? selectedClass : idleClass,
            )}
          >
            Outro
          </button>
        </div>
        {customFactor && (
          <div className="flex items-center gap-2">
            <Input
              aria-label="Proporção da receita"
              type="number"
              step="0.05"
              min="0.05"
              max="10"
              value={values.recipeFactor}
              onChange={(e) => onChange({ recipeFactor: e.target.value })}
              placeholder="1"
              className={cn(fieldClassName, "w-24")}
            />
            <span className="text-[10.5px] text-muted-foreground">
              × a receita (ex.: 0,6 = 60%)
            </span>
          </div>
        )}
      </div>

      <div className="grid gap-2">
        <Label
          htmlFor="var-dough-ingredient"
          className="text-[11.5px] font-bold text-foreground"
        >
          Baixar massa do estoque?
        </Label>
        <div data-guide="tamanho-massa" className="flex gap-2">
          <select
            id="var-dough-ingredient"
            value={values.doughIngredientId}
            onChange={(e) => onChange({ doughIngredientId: e.target.value })}
            className="h-9 min-w-0 flex-1 rounded-[10px] border border-border bg-card px-2.5 text-xs text-foreground outline-none focus:ring-1 focus:ring-brand-500"
          >
            <option value="">Não baixar massa</option>
            {sortedIngredients.map((ing) => (
              <option key={ing.id} value={ing.id}>
                Baixar 1 {ing.description} por pizza ({ing.stockQuantity}{" "}
                {ing.unit || "un"} em estoque)
              </option>
            ))}
          </select>
          {showDoughQty && (
            <Input
              aria-label="Quantidade da massa por pizza"
              type="number"
              step="any"
              min="0.01"
              value={values.doughQuantity}
              onChange={(e) => onChange({ doughQuantity: e.target.value })}
              className={cn(fieldClassName, "w-16")}
            />
          )}
        </div>
        {warning && (
          <p className="flex items-start gap-1.5 text-[10.5px] font-semibold text-amber-700 dark:text-amber-300">
            <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />
            <span>{warning}</span>
          </p>
        )}
        <p className="text-[10.5px] text-muted-foreground">
          {describeSizeConsumption({
            sizeName,
            maxFlavors,
            recipeFactor,
            hasDough: Boolean(values.doughIngredientId),
          })}
        </p>
      </div>
    </div>
  );
}
