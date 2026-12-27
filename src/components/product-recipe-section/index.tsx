"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useIngredients,
  useProductRecipe,
  useSaveProductRecipe,
} from "@/hooks/use-ingredients";
import { AlertTriangle, ChevronDown, ChevronUp, Info, Loader2, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

interface RecipeRow {
  ingredientId: string;
  quantity: string;
}

/**
 * Seção recolhível "Receita e baixa de ingredientes" dentro do formulário do
 * prato em /menu-management (LDMF-602). Só ativa para produtos já salvos.
 */
export function ProductRecipeSection({
  productId,
}: {
  productId: string | null;
}) {
  const [open, setOpen] = useState(false);
  const { data: ingredients = [] } = useIngredients(open && Boolean(productId));
  const { data: recipe, isLoading } = useProductRecipe(open ? productId : null);
  const saveRecipe = useSaveProductRecipe();

  const [rows, setRows] = useState<RecipeRow[]>([]);
  const [selectedIngredientId, setSelectedIngredientId] = useState("");
  const [newQuantity, setNewQuantity] = useState("");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!recipe) return;
    setRows(
      (recipe.items ?? []).map((item) => ({
        ingredientId: item.ingredientId,
        quantity: String(item.quantity),
      })),
    );
    setDirty(false);
  }, [recipe]);

  if (!productId) return null;

  const ingredientsById = new Map(ingredients.map((i) => [i.id, i]));
  const usedIds = new Set(rows.map((r) => r.ingredientId));
  const availableIngredients = ingredients.filter((i) => !usedIds.has(i.id));

  const handleAdd = () => {
    const qty = Number(newQuantity.replace(",", "."));
    if (!selectedIngredientId || !Number.isFinite(qty) || qty <= 0) return;
    setRows((prev) => [
      ...prev,
      { ingredientId: selectedIngredientId, quantity: String(qty) },
    ]);
    setSelectedIngredientId("");
    setNewQuantity("");
    setDirty(true);
  };

  const handleRemove = (ingredientId: string) => {
    setRows((prev) => prev.filter((r) => r.ingredientId !== ingredientId));
    setDirty(true);
  };

  const handleSave = async () => {
    const items = rows
      .map((r) => ({
        ingredientId: r.ingredientId,
        quantity: Number(r.quantity.replace(",", ".")),
      }))
      .filter((r) => Number.isFinite(r.quantity) && r.quantity > 0);

    await saveRecipe.mutateAsync({ productId, data: { items } });
    setDirty(false);
  };

  return (
    <div className="rounded-xl border border-border bg-muted/30">
      <button
        type="button"
        data-guide="prato-receita"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-3.5 py-2.5 text-left"
      >
        <div>
          <p className="text-xs font-bold text-foreground">
            Receita e baixa de ingredientes (opcional)
          </p>
          <p className="text-[11px] text-muted-foreground">
            Ingredientes que saem do estoque a cada venda deste prato.
          </p>
        </div>
        {open ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
        )}
      </button>

      {open && (
        <div className="space-y-3 border-t border-border px-3.5 py-3">
          <div className="flex items-start gap-2 rounded-lg bg-muted p-2.5 text-[11px] text-muted-foreground">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" />
            <span>
              <strong className="text-foreground">Pizza:</strong> cadastre a
              receita da pizza inteira no tamanho que usa a receita toda
              (normalmente a Grande) e <strong>sem a massa</strong>. Os outros
              tamanhos usam uma parte dela e a massa é escolhida em cada
              tamanho, na aba <strong>Tamanhos</strong>. Na meio a meio, cada
              sabor entra com a sua metade.
            </span>
          </div>

          <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-2.5 text-[11px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Ingrediente sem saldo em estoque bloqueia a finalização do pedido.
              Cadastre o saldo na aba <strong>Ingredientes</strong> antes de
              ligar a receita.
            </span>
          </div>

          {isLoading ? (
            <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Carregando receita...
            </div>
          ) : (
            <>
              {rows.length > 0 && (
                <ul className="space-y-1.5">
                  {rows.map((row) => {
                    const ing =
                      ingredientsById.get(row.ingredientId) ??
                      recipe?.items.find(
                        (i) => i.ingredientId === row.ingredientId,
                      )?.ingredient;
                    const unit = ing?.unit || "un";
                    return (
                      <li
                        key={row.ingredientId}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <span className="font-semibold text-foreground">
                            {ing?.description || row.ingredientId}
                          </span>
                          {ing?.stockQuantity !== undefined && (
                            <span className="ml-1.5 text-[11px] text-muted-foreground">
                              (saldo: {ing.stockQuantity} {unit})
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Input
                            type="number"
                            step="any"
                            min="0.01"
                            value={row.quantity}
                            onChange={(e) => {
                              const val = e.target.value;
                              setRows((prev) =>
                                prev.map((r) =>
                                  r.ingredientId === row.ingredientId
                                    ? { ...r, quantity: val }
                                    : r,
                                ),
                              );
                              setDirty(true);
                            }}
                            className="h-7 w-20 text-xs"
                          />
                          <span className="w-6 text-[11px] font-semibold text-muted-foreground">
                            {unit}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemove(row.ingredientId)}
                            className="rounded p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                            aria-label="Remover ingrediente da receita"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              <div className="flex flex-col gap-2 sm:flex-row">
                <select
                  value={selectedIngredientId}
                  onChange={(e) => setSelectedIngredientId(e.target.value)}
                  className="h-8 flex-1 rounded-lg border border-border bg-card px-2 text-xs text-foreground outline-none focus:ring-1 focus:ring-brand-500"
                  aria-label="Selecionar ingrediente"
                >
                  <option value="">Selecionar ingrediente...</option>
                  {availableIngredients.map((ing) => (
                    <option key={ing.id} value={ing.id}>
                      {ing.description} ({ing.stockQuantity} {ing.unit || "un"})
                    </option>
                  ))}
                </select>
                <Input
                  type="number"
                  step="any"
                  min="0.01"
                  value={newQuantity}
                  onChange={(e) => setNewQuantity(e.target.value)}
                  placeholder="Qtd"
                  className="h-8 w-full text-xs sm:w-24"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleAdd}
                  disabled={!selectedIngredientId || !newQuantity}
                  className="h-8 gap-1 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar
                </Button>
              </div>

              <div className="flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  onClick={handleSave}
                  disabled={!dirty || saveRecipe.isPending}
                  className="h-8 text-xs"
                >
                  {saveRecipe.isPending && (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  )}
                  Salvar receita
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
