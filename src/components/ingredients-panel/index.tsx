"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useConfirm } from "@/contexts/confirm-provider";
import {
  useCreateIngredient,
  useDeleteIngredient,
  useIngredients,
  useUpdateIngredient,
} from "@/hooks/use-ingredients";
import type {
  Ingredient,
  IngredientAllergic,
  IngredientCategory,
  IngredientUnit,
} from "@/services/api";
import { formatCurrency } from "@/utils";
import { Edit, Loader2, Package, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

const CATEGORY_OPTIONS: { value: IngredientCategory; label: string }[] = [
  { value: "DAIRY", label: "Laticínios" },
  { value: "MEATS", label: "Carnes" },
  { value: "CURED_MEATS", label: "Embutidos" },
  { value: "VEGETABLES", label: "Vegetais" },
  { value: "SAUCES", label: "Molhos" },
  { value: "GRAINS_AND_CEREALS", label: "Grãos e cereais" },
  { value: "PASTA", label: "Massas" },
  { value: "FRUITS", label: "Frutas" },
  { value: "SEASONINGS", label: "Temperos" },
  { value: "SEAFOOD", label: "Frutos do mar" },
  { value: "EGGS", label: "Ovos" },
  { value: "SWEETS", label: "Doces" },
  { value: "OTHERS", label: "Outros" },
];

const ALLERGIC_OPTIONS: { value: IngredientAllergic; label: string }[] = [
  { value: "NONE", label: "Nenhum" },
  { value: "GLUTEN", label: "Glúten" },
  { value: "LACTOSE", label: "Lactose" },
  { value: "SOY", label: "Soja" },
  { value: "PEANUT", label: "Amendoim" },
  { value: "NUTS", label: "Oleaginosas" },
  { value: "EGG", label: "Ovo" },
  { value: "SEAFOOD", label: "Frutos do mar" },
  { value: "OTHERS", label: "Outros" },
];

const UNIT_OPTIONS: { value: IngredientUnit; label: string }[] = [
  { value: "g", label: "g (gramas)" },
  { value: "ml", label: "ml (mililitros)" },
  { value: "un", label: "un (unidades)" },
];

const CATEGORY_LABELS = new Map(CATEGORY_OPTIONS.map((c) => [c.value, c.label]));

interface IngredientFormState {
  description: string;
  category: IngredientCategory;
  supplier: string;
  batch: string;
  expiration: string;
  allergic: IngredientAllergic;
  costPrice: string;
  salePrice: string;
  stockQuantity: string;
  unit: IngredientUnit;
  isAvailable: boolean;
}

const emptyForm = (): IngredientFormState => ({
  description: "",
  category: "OTHERS",
  supplier: "",
  batch: "",
  expiration: "",
  allergic: "NONE",
  costPrice: "",
  salePrice: "0",
  stockQuantity: "",
  unit: "g",
  isAvailable: true,
});

function toDateInputValue(value?: string | null): string {
  if (!value) return "";
  return String(value).slice(0, 10);
}

const selectClass =
  "h-9 w-full rounded-[10px] border border-border bg-card px-2.5 text-xs font-medium text-foreground outline-none focus:ring-1 focus:ring-brand-500";

export function IngredientsPanel() {
  const { data: ingredients = [], isLoading, isError, refetch } = useIngredients();
  const createIngredient = useCreateIngredient();
  const updateIngredient = useUpdateIngredient();
  const deleteIngredient = useDeleteIngredient();
  const { confirm } = useConfirm();

  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Ingredient | null>(null);
  const [form, setForm] = useState<IngredientFormState>(emptyForm);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ingredients;
    return ingredients.filter(
      (i) =>
        i.description.toLowerCase().includes(q) ||
        (i.supplier ?? "").toLowerCase().includes(q) ||
        (i.batch ?? "").toLowerCase().includes(q),
    );
  }, [ingredients, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setModalOpen(true);
  };

  const openEdit = (ingredient: Ingredient) => {
    setEditing(ingredient);
    setForm({
      description: ingredient.description ?? "",
      category: (ingredient.category as IngredientCategory) || "OTHERS",
      supplier: ingredient.supplier ?? "",
      batch: ingredient.batch ?? "",
      expiration: toDateInputValue(ingredient.expiration ?? ingredient.expirationDate),
      allergic: (ingredient.allergic as IngredientAllergic) || "NONE",
      costPrice: String(ingredient.costPrice ?? ""),
      salePrice: String(ingredient.salePrice ?? 0),
      stockQuantity: String(ingredient.stockQuantity ?? ""),
      unit: ingredient.unit || "un",
      isAvailable: ingredient.isAvailable !== false,
    });
    setModalOpen(true);
  };

  const isSaving = createIngredient.isPending || updateIngredient.isPending;

  const canSubmit =
    form.description.trim().length >= 2 &&
    form.supplier.trim().length > 0 &&
    form.batch.trim().length > 0 &&
    form.expiration.length > 0 &&
    form.costPrice.trim() !== "" &&
    form.stockQuantity.trim() !== "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || isSaving) return;

    const payload = {
      description: form.description.trim(),
      category: form.category,
      supplier: form.supplier.trim(),
      batch: form.batch.trim(),
      expiration: form.expiration,
      allergic: form.allergic,
      costPrice: Number(form.costPrice.replace(",", ".")),
      salePrice: Number((form.salePrice || "0").replace(",", ".")),
      stockQuantity: Number(form.stockQuantity.replace(",", ".")),
      unit: form.unit,
      isAvailable: form.isAvailable,
    };

    try {
      if (editing) {
        await updateIngredient.mutateAsync({ id: editing.id, data: payload });
      } else {
        await createIngredient.mutateAsync(payload);
      }
      setModalOpen(false);
      setEditing(null);
    } catch {
      // Erro já tratado no toast da mutation.
    }
  };

  const handleDelete = async (ingredient: Ingredient) => {
    const ok = await confirm({
      title: "Remover ingrediente?",
      description: `"${ingredient.description}" será removido. Ingredientes usados em receitas ou massas não podem ser excluídos.`,
      confirmText: "Remover",
      variant: "danger",
    });
    if (!ok) return;
    await deleteIngredient.mutateAsync(ingredient.id).catch(() => {});
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar ingrediente, fornecedor ou lote..."
            className="h-9 rounded-[9px] pl-9 text-xs"
          />
        </div>

        <Button
          type="button"
          data-guide="adicionar-ingrediente"
          onClick={openCreate}
          className="h-[34px] cursor-pointer rounded-[9px] bg-brand-500 px-4 text-[12.5px] font-extrabold text-white hover:bg-brand-600"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Adicionar Ingrediente
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-border bg-card p-6 text-center">
          <p className="text-sm font-semibold text-foreground">
            Não foi possível carregar os ingredientes.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => refetch()}
          >
            Tentar novamente
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
          <Package className="mx-auto h-10 w-10 text-muted-foreground/50" />
          <p className="mt-2 text-sm font-bold text-foreground">
            Nenhum ingrediente cadastrado
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Cadastre ingredientes com unidade (g, ml ou un) e saldo para ligar às
            receitas dos pratos e massas de pizza.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const unit = item.unit || "un";
            const catLabel =
              CATEGORY_LABELS.get(item.category as IngredientCategory) ??
              item.category;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-border bg-card p-3.5 shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-foreground">
                        {item.description}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {catLabel}
                        {item.supplier ? ` · ${item.supplier}` : ""}
                      </p>
                    </div>
                    <Badge
                      variant="secondary"
                      data-guide="saldo-do-ingrediente"
                      className="shrink-0 text-[10px] font-bold"
                    >
                      {item.stockQuantity} {unit}
                    </Badge>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                    <span>Custo: {formatCurrency(item.costPrice ?? 0)}</span>
                    {item.batch && <span>Lote: {item.batch}</span>}
                    {(item.expiration || item.expirationDate) && (
                      <span>
                        Val:{" "}
                        {toDateInputValue(item.expiration ?? item.expirationDate)
                          .split("-")
                          .reverse()
                          .join("/")}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-border pt-2.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 gap-1 px-2.5 text-xs"
                    onClick={() => openEdit(item)}
                  >
                    <Edit className="h-3 w-3" />
                    Editar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40"
                    onClick={() => handleDelete(item)}
                    aria-label={`Remover ${item.description}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-h-[88dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Editar ingrediente" : "Novo ingrediente"}
            </DialogTitle>
            <DialogDescription>
              O saldo e as receitas dos pratos usam a mesma unidade (ex.: 5000 g
              = 5 kg).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="ing-desc" className="text-xs font-bold">
                Descrição *
              </Label>
              <Input
                id="ing-desc"
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
                placeholder="Ex.: Queijo Mussarela, Massa Grande"
                className="h-9 text-xs"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="ing-unit" className="text-xs font-bold">
                  Unidade *
                </Label>
                <select
                  id="ing-unit"
                  value={form.unit}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      unit: e.target.value as IngredientUnit,
                    }))
                  }
                  className={selectClass}
                >
                  {UNIT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="ing-stock" className="text-xs font-bold">
                  Saldo em estoque ({form.unit}) *
                </Label>
                <Input
                  id="ing-stock"
                  type="number"
                  step="any"
                  min="0"
                  value={form.stockQuantity}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, stockQuantity: e.target.value }))
                  }
                  placeholder="Ex.: 5000"
                  className="h-9 text-xs"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="ing-cat" className="text-xs font-bold">
                  Categoria *
                </Label>
                <select
                  id="ing-cat"
                  value={form.category}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      category: e.target.value as IngredientCategory,
                    }))
                  }
                  className={selectClass}
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="ing-allergic" className="text-xs font-bold">
                  Alergênico
                </Label>
                <select
                  id="ing-allergic"
                  value={form.allergic}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      allergic: e.target.value as IngredientAllergic,
                    }))
                  }
                  className={selectClass}
                >
                  {ALLERGIC_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="ing-supplier" className="text-xs font-bold">
                  Fornecedor *
                </Label>
                <Input
                  id="ing-supplier"
                  value={form.supplier}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, supplier: e.target.value }))
                  }
                  placeholder="Ex.: Hortifruti Central"
                  className="h-9 text-xs"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ing-batch" className="text-xs font-bold">
                  Lote *
                </Label>
                <Input
                  id="ing-batch"
                  value={form.batch}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, batch: e.target.value }))
                  }
                  placeholder="Ex.: LOTE-2026-12"
                  className="h-9 text-xs"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="ing-exp" className="text-xs font-bold">
                  Validade *
                </Label>
                <Input
                  id="ing-exp"
                  type="date"
                  value={form.expiration}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, expiration: e.target.value }))
                  }
                  className="h-9 text-xs"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ing-cost" className="text-xs font-bold">
                  Custo (R$) *
                </Label>
                <Input
                  id="ing-cost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.costPrice}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, costPrice: e.target.value }))
                  }
                  placeholder="0.00"
                  className="h-9 text-xs"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ing-sale" className="text-xs font-bold">
                  Venda (R$)
                </Label>
                <Input
                  id="ing-sale"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.salePrice}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, salePrice: e.target.value }))
                  }
                  placeholder="0.00"
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                disabled={isSaving}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={!canSubmit || isSaving}>
                {isSaving && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                {editing ? "Salvar alterações" : "Criar ingrediente"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
