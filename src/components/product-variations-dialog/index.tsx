"use client";

import { Button } from "@/components/ui/button";
import { CurrencyCentsInput } from "@/components/ui/currency-cents-input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { StockQuantityInput } from "@/components/ui/stock-quantity-input";
import { useConfirm } from "@/contexts/confirm-provider";
import {
  isBaseSizeVariation,
  isSellableVariation,
} from "@/lib/product-variation";
import { DEFAULT_PIZZA_MAX_FLAVORS, isPizzaCategoryName } from "@/lib/pizza-size";
import { normalizeSizeName, type SizeSuggestion } from "@/lib/size-suggestions";
import { isUnlimitedStock, UNLIMITED_STOCK } from "@/lib/unlimited-stock";
import { cn } from "@/lib/utils";
import { useCreateProductVariation, useDeleteProductVariation, useProductVariations, useUpdateProductVariation } from "@/hooks/use-product-variations";
import { useIngredients } from "@/hooks/use-ingredients";
import type { ProductVariation, SaveProductVariationRequest } from "@/services/api";
import { formatCurrency } from "@/utils";
import { ChevronDown, ChevronUp, Edit, Info, Loader2, Pizza, Plus, Ruler, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { FlavorCombinationStatus } from "./flavor-combination-status";
import { PizzaSizeOptions } from "./pizza-size-options";

export interface ProductVariationsPanelProps {
  productId?: string | null;
  productName?: string;
  salePrice: number;
  companyId?: string | null;
  /** Categoria do prato, para explicar com quem a pizza combina. */
  categoryName?: string | null;
  /** Tamanhos que os outros pratos da categoria já usam. */
  sizeSuggestions?: SizeSuggestion[];
  isDraftMode?: boolean;
  draftVariations?: ProductVariation[];
  onDraftVariationsChange?: (variations: ProductVariation[]) => void;
}

interface FormState {
  name: string;
  totalPrice: number | undefined;
  stockQuantity: number | undefined;
  isAvailable: boolean;
  maxFlavors: string;
  recipeFactor: string;
  doughIngredientId: string;
  doughQuantity: string;
}

const emptyForm: FormState = {
  name: "",
  totalPrice: undefined,
  stockQuantity: undefined,
  isAvailable: true,
  maxFlavors: "",
  recipeFactor: "",
  doughIngredientId: "",
  doughQuantity: "",
};

/**
 * Somar e subtrair o preço base a cada ida e volta acumula dízima binária
 * (30,10 - 20,00 = 10.099999999999998). Arredonda pra centavo antes de
 * mandar pro backend e antes de exibir.
 */
const roundToCents = (value: number) => Math.round(value * 100) / 100;

// Nome do tamanho base (ver isBaseSizeVariation) criado pelo app.
const BASE_SIZE_NAME = "Pequeno";
// Usado quando o restaurante já chamou de "Pequeno" um tamanho mais caro.
const BASE_SIZE_FALLBACK_NAME = "Pequeno (base)";

const fieldClassName =
  "h-9 rounded-[10px] border-border bg-card text-xs shadow-none focus-visible:ring-1 focus-visible:ring-brand-500";

export function ProductVariationsPanel({
  productId = null,
  productName: _productName,
  salePrice,
  companyId,
  categoryName,
  sizeSuggestions = [],
  isDraftMode: explicitDraftMode,
  draftVariations = [],
  onDraftVariationsChange,
}: ProductVariationsPanelProps) {
  const isDraft = explicitDraftMode ?? !productId;
  const { confirm } = useConfirm();
  const {
    data: queryVariations = [],
    isLoading: queryLoading,
    isSuccess,
    isFetching,
  } = useProductVariations(isDraft ? null : productId, companyId);
  const createVariation = useCreateProductVariation();
  const updateVariation = useUpdateProductVariation();
  const deleteVariation = useDeleteProductVariation();

  const variations = isDraft ? draftVariations : queryVariations;
  const isLoading = isDraft ? false : queryLoading;
  const isSaving = isDraft
    ? false
    : createVariation.isPending || updateVariation.isPending;
  const isListSettled = isDraft ? true : isSuccess && !isFetching;

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [pizzaOptionsOpen, setPizzaOptionsOpen] = useState(false);
  // Categoria de pizza: o bloco já vem aberto e o tamanho novo sugere 2 sabores.
  const isPizzaCategory = isPizzaCategoryName(categoryName);
  const showPizzaOptions = isPizzaCategory || pizzaOptionsOpen;
  const pizzaValues = {
    ...form,
    maxFlavors:
      form.maxFlavors ||
      (isPizzaCategory && !editingId ? String(DEFAULT_PIZZA_MAX_FLAVORS) : ""),
  };
  const { data: ingredients = [] } = useIngredients(showPizzaOptions);

  const trimmedName = form.name.trim();
  // Sugestões: só os tamanhos que este prato ainda não tem.
  const ownSizeNames = new Set(
    variations
      .filter((v) => v.id !== editingId)
      .map((v) => normalizeSizeName(v.name)),
  );
  const openSuggestions = sizeSuggestions.filter(
    (suggestion) => !ownSizeNames.has(normalizeSizeName(suggestion.name)),
  );
  const matchedSuggestion = trimmedName
    ? sizeSuggestions.find(
        (suggestion) =>
          normalizeSizeName(suggestion.name) === normalizeSizeName(trimmedName),
      )
    : undefined;

  const applySuggestion = (suggestion: SizeSuggestion) => {
    setForm((prev) => ({
      ...prev,
      name: suggestion.name,
      maxFlavors: String(suggestion.maxFlavors),
      recipeFactor: String(suggestion.recipeFactor),
      doughIngredientId: suggestion.doughIngredientId ?? "",
      doughQuantity:
        suggestion.doughQuantity !== undefined && suggestion.doughQuantity !== null
          ? String(suggestion.doughQuantity)
          : "",
    }));
    if (
      suggestion.maxFlavors > 1 ||
      suggestion.recipeFactor !== 1 ||
      suggestion.doughIngredientId
    ) {
      setPizzaOptionsOpen(true);
    }
  };
  const isBelowBasePrice =
    form.totalPrice !== undefined && form.totalPrice < salePrice;
  const isDuplicateName = variations.some(
    (v) =>
      v.id !== editingId &&
      v.name.trim().toLowerCase() === trimmedName.toLowerCase(),
  );

  const baseSize = variations.find(isBaseSizeVariation);
  const isMissingBaseSize =
    isListSettled && variations.length > 0 && !baseSize;
  const isBaseSizeUnsellable =
    isListSettled && !!baseSize && !isSellableVariation(baseSize);

  const isSalePriceMissing =
    isDraft && (salePrice === undefined || salePrice < 0.01);

  const handleCreateBaseSize = async () => {
    if (!isMissingBaseSize) return;

    const hasPequeno = variations.some(
      (v) => v.name.trim().toLowerCase() === BASE_SIZE_NAME.toLowerCase(),
    );
    const baseName = hasPequeno ? BASE_SIZE_FALLBACK_NAME : BASE_SIZE_NAME;

    const byPrice = [...variations].sort(
      (a, b) => a.priceModifier - b.priceModifier,
    );
    const stockSource = byPrice.find(isSellableVariation) ?? byPrice[0];
    const baseStock = stockSource?.stockQuantity ?? 0;

    if (isDraft) {
      const baseDraft: ProductVariation = {
        id: `draft-var-${Date.now()}-base`,
        name: baseName,
        priceModifier: 0,
        stockQuantity: baseStock,
        isAvailable: true,
        productId: "",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      onDraftVariationsChange?.([...variations, baseDraft]);
      toast.info(
        `O preço base virou o tamanho "${baseName}". Dá pra renomear na lista.`,
      );
      return;
    }

    if (!productId) return;

    try {
      await createVariation.mutateAsync({
        productId,
        data: {
          name: baseName,
          priceModifier: 0,
          stockQuantity: baseStock,
          isAvailable: true,
        },
      });
    } catch {
      return;
    }

    toast.info(
      `O preço base virou o tamanho "${baseName}". Dá pra renomear na lista.`,
    );
  };

  // Campo vazio é "ainda não preenchido", não "sem controle".
  const isFormStockUnlimited =
    form.stockQuantity !== undefined && isUnlimitedStock(form.stockQuantity);

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setPizzaOptionsOpen(false);
  };

  const handleEdit = (variation: ProductVariation) => {
    setEditingId(variation.id);
    const hasPizzaConfig =
      (variation.maxFlavors !== undefined && variation.maxFlavors > 1) ||
      (variation.recipeFactor !== undefined && variation.recipeFactor !== 1) ||
      Boolean(variation.doughIngredientId);
    setPizzaOptionsOpen(hasPizzaConfig);
    setForm({
      name: variation.name,
      totalPrice: roundToCents(salePrice + variation.priceModifier),
      stockQuantity: variation.stockQuantity,
      isAvailable: variation.isAvailable,
      maxFlavors:
        variation.maxFlavors !== undefined ? String(variation.maxFlavors) : "",
      recipeFactor:
        variation.recipeFactor !== undefined
          ? String(variation.recipeFactor)
          : "",
      doughIngredientId: variation.doughIngredientId ?? "",
      doughQuantity:
        variation.doughQuantity !== undefined
          ? String(variation.doughQuantity)
          : "",
    });
  };

  const handleSubmit = async () => {
    if (
      !form.name.trim() ||
      form.totalPrice === undefined ||
      form.stockQuantity === undefined
    ) {
      return;
    }
    if (isDuplicateName || isBelowBasePrice) return;

    const parsedMaxFlavors = pizzaValues.maxFlavors.trim()
      ? Math.min(8, Math.max(1, Math.round(Number(pizzaValues.maxFlavors))))
      : undefined;
    const parsedRecipeFactor = form.recipeFactor.trim()
      ? Number(form.recipeFactor.replace(",", "."))
      : undefined;
    const parsedDoughQty = form.doughQuantity.trim()
      ? Number(form.doughQuantity.replace(",", "."))
      : undefined;

    const data: SaveProductVariationRequest = {
      name: form.name.trim(),
      priceModifier: roundToCents(form.totalPrice - salePrice),
      stockQuantity: form.stockQuantity,
      isAvailable: form.isAvailable,
      ...(parsedMaxFlavors !== undefined && Number.isFinite(parsedMaxFlavors)
        ? { maxFlavors: parsedMaxFlavors }
        : {}),
      ...(parsedRecipeFactor !== undefined &&
      Number.isFinite(parsedRecipeFactor) &&
      parsedRecipeFactor > 0
        ? { recipeFactor: parsedRecipeFactor }
        : {}),
      ...(showPizzaOptions
        ? {
            doughIngredientId: form.doughIngredientId || null,
            ...(form.doughIngredientId &&
            parsedDoughQty !== undefined &&
            Number.isFinite(parsedDoughQty) &&
            parsedDoughQty > 0
              ? { doughQuantity: parsedDoughQty }
              : {}),
          }
        : {}),
    };

    if (isDraft) {
      if (editingId) {
        const updated = variations.map((v) =>
          v.id === editingId
            ? {
                ...v,
                name: data.name,
                priceModifier: data.priceModifier,
                stockQuantity: data.stockQuantity,
                isAvailable: data.isAvailable ?? true,
                maxFlavors: data.maxFlavors,
                recipeFactor: data.recipeFactor,
                doughIngredientId: data.doughIngredientId,
                doughQuantity: data.doughQuantity,
                updated_at: new Date().toISOString(),
              }
            : v,
        );
        onDraftVariationsChange?.(updated);
        resetForm();
        return;
      }

      const shouldCreateBaseSize =
        variations.length === 0 && data.priceModifier > 0;
      const nextVariations: ProductVariation[] = [...variations];

      if (shouldCreateBaseSize) {
        const baseName =
          data.name.toLowerCase() === BASE_SIZE_NAME.toLowerCase()
            ? BASE_SIZE_FALLBACK_NAME
            : BASE_SIZE_NAME;

        const baseDraft: ProductVariation = {
          id: `draft-var-${Date.now()}-base`,
          name: baseName,
          priceModifier: 0,
          stockQuantity: data.stockQuantity,
          isAvailable: true,
          productId: "",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        nextVariations.push(baseDraft);
        toast.info(
          `O preço base virou o tamanho "${baseName}". Dá pra renomear na lista.`,
        );
      }

      const newDraft: ProductVariation = {
        id: `draft-var-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        name: data.name,
        priceModifier: data.priceModifier,
        stockQuantity: data.stockQuantity,
        isAvailable: data.isAvailable ?? true,
        maxFlavors: data.maxFlavors,
        recipeFactor: data.recipeFactor,
        doughIngredientId: data.doughIngredientId,
        doughQuantity: data.doughQuantity,
        productId: "",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      nextVariations.push(newDraft);
      onDraftVariationsChange?.(nextVariations);
      resetForm();
      return;
    }

    if (!productId) return;

    if (editingId) {
      await updateVariation.mutateAsync({ id: editingId, productId, data });
      resetForm();
      return;
    }

    if (!isListSettled) return;

    const shouldCreateBaseSize =
      variations.length === 0 && data.priceModifier > 0;

    if (shouldCreateBaseSize) {
      const baseName =
        data.name.toLowerCase() === BASE_SIZE_NAME.toLowerCase()
          ? BASE_SIZE_FALLBACK_NAME
          : BASE_SIZE_NAME;

      try {
        await createVariation.mutateAsync({
          productId,
          data: {
            name: baseName,
            priceModifier: 0,
            stockQuantity: data.stockQuantity,
            isAvailable: true,
          },
        });
      } catch {
        return;
      }

      toast.info(
        `O preço base virou o tamanho "${baseName}". Dá pra renomear na lista.`,
      );
    }

    try {
      await createVariation.mutateAsync({ productId, data });
    } catch {
      if (shouldCreateBaseSize) {
        toast.error(
          `O tamanho base foi criado, mas "${data.name}" não. Tente adicionar de novo.`,
        );
      }
      return;
    }

    resetForm();
  };

  const handleDelete = async (variation: ProductVariation) => {
    const ok = await confirm({
      title: "Remover tamanho?",
      description: `"${variation.name}" vai deixar de aparecer pros clientes.`,
      confirmText: "Remover",
      cancelText: "Cancelar",
      variant: "danger",
    });
    if (!ok) return;

    if (isDraft) {
      onDraftVariationsChange?.(variations.filter((v) => v.id !== variation.id));
      return;
    }

    if (!productId) return;
    await deleteVariation.mutateAsync({ id: variation.id, productId });
  };

  return (
    <div className="space-y-3">
      {isSalePriceMissing && (
        <div className="flex items-center gap-2 rounded-[10px] border border-blue-200 bg-blue-50 p-2.5 text-[11.5px] font-semibold text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
          <Info className="h-4 w-4 shrink-0 text-brand-500" />
          <span>
            Para cadastrar tamanhos, preencha primeiro o preço de venda na aba{" "}
            <strong>Dados do Prato</strong>.
          </span>
        </div>
      )}

      <div className="grid gap-3 rounded-[12px] border border-border bg-muted/60 p-3 sm:p-4">
        <p className="text-sm font-extrabold text-foreground">
          {editingId ? "Editar tamanho" : "Configurar tamanho"}
        </p>

        {!editingId && openSuggestions.length > 0 && (
          <div data-guide="tamanho-sugestoes" className="grid gap-1.5">
            <p className="text-[11px] font-bold text-foreground">
              Usar um tamanho que já existe nesta categoria
            </p>
            <div className="flex flex-wrap gap-1.5">
              {openSuggestions.map((suggestion) => {
                const selected = matchedSuggestion === suggestion;
                return (
                  <button
                    key={suggestion.name}
                    type="button"
                    disabled={isSalePriceMissing}
                    aria-pressed={selected}
                    onClick={() => applySuggestion(suggestion)}
                    title={`Já usado em: ${suggestion.productNames.join(", ")}`}
                    className={cn(
                      "flex flex-col items-start rounded-[10px] border px-2.5 py-1.5 text-left transition-colors disabled:opacity-50",
                      selected
                        ? "border-brand-500 bg-brand-50 dark:bg-brand-950/40"
                        : "border-border bg-card hover:bg-muted",
                    )}
                  >
                    <span className="text-[11.5px] font-extrabold text-foreground">
                      {suggestion.name}
                    </span>
                    <span className="text-[10px] font-semibold text-muted-foreground">
                      {suggestion.maxFlavors > 1
                        ? `até ${suggestion.maxFlavors} sabores · `
                        : ""}
                      {suggestion.productNames.length}{" "}
                      {suggestion.productNames.length === 1 ? "prato" : "pratos"}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-[10.5px] text-muted-foreground">
              Preenche nome, sabores, receita e massa. Falta só o preço e o
              estoque. Para um tamanho novo, digite o nome abaixo.
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_104px_76px_auto] sm:items-start">
          <div
            data-guide="tamanho-nome"
            className="col-span-2 grid gap-1 sm:col-span-1"
          >
            <Label className="text-[11px] font-bold text-foreground">
              Nome do tamanho
            </Label>
            <Input
              value={form.name}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="Ex: Grande, Broto"
              maxLength={100}
              disabled={isSalePriceMissing}
              className={cn(
                fieldClassName,
                isDuplicateName &&
                  "border-red-400 focus-visible:ring-red-400",
              )}
            />
            {isDuplicateName && (
              <p className="text-[10.5px] font-semibold text-red-500 dark:text-red-400">
                Já existe um tamanho com esse nome
              </p>
            )}
            {!isDuplicateName &&
              trimmedName &&
              !matchedSuggestion &&
              sizeSuggestions.length > 0 &&
              showPizzaOptions &&
              Number(pizzaValues.maxFlavors) > 1 && (
                <p className="text-[10.5px] font-semibold text-amber-700 dark:text-amber-300">
                  Tamanho novo: nenhuma outra pizza da categoria tem
                  &quot;{trimmedName}&quot;, então ainda não dá para dividir.
                </p>
              )}
          </div>
          <div data-guide="tamanho-preco" className="grid gap-1">
            <Label className="text-[11px] font-bold text-foreground">
              Preço
            </Label>
            <CurrencyCentsInput
              value={form.totalPrice}
              onValueChange={(value) =>
                setForm((prev) => ({ ...prev, totalPrice: value }))
              }
              maskWhileTyping
              placeholder="R$ 0,01"
              disabled={isSalePriceMissing}
              className={cn(
                fieldClassName,
                isBelowBasePrice &&
                  "border-red-400 focus-visible:ring-red-400",
              )}
            />
            {isBelowBasePrice && (
              <p className="text-[10.5px] font-semibold text-red-500">
                Mín. {formatCurrency(salePrice)}
              </p>
            )}
          </div>
          <div data-guide="tamanho-estoque" className="grid gap-1">
            <Label className="text-[11px] font-bold text-foreground">
              Estoque
            </Label>
            {isFormStockUnlimited ? (
              <p className="flex h-9 items-center rounded-[8px] border border-dashed border-border bg-muted px-2.5 text-[11px] font-semibold text-muted-foreground">
                Sem controle
              </p>
            ) : (
              <StockQuantityInput
                value={form.stockQuantity}
                onValueChange={(value) =>
                  setForm((prev) => ({ ...prev, stockQuantity: value }))
                }
                placeholder="—"
                minValue={0}
                maxValue={9999}
                disabled={isSalePriceMissing}
                className={fieldClassName}
              />
            )}
          </div>
          <label className="col-span-2 flex h-9 items-center gap-2 self-end text-[11.5px] font-semibold text-foreground sm:col-span-1">
            <input
              type="checkbox"
              checked={isFormStockUnlimited}
              disabled={isSalePriceMissing}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  stockQuantity: e.target.checked
                    ? UNLIMITED_STOCK
                    : undefined,
                }))
              }
              className="h-4 w-4 cursor-pointer accent-brand-500"
            />
            Não controlar estoque
          </label>
        </div>

        {/* Pizza (LDMF-602): aberto direto em categoria de pizza; nos outros
            pratos fica recolhido para não poluir. */}
        <div
          className={cn(
            "overflow-hidden rounded-[12px] border",
            showPizzaOptions
              ? "border-brand-200 bg-brand-50/50 dark:border-brand-900 dark:bg-brand-950/20"
              : "border-border bg-card",
          )}
        >
          {isPizzaCategory ? (
            <p className="flex items-center gap-2 border-b border-brand-200 bg-brand-50 px-3 py-2.5 text-[12.5px] font-extrabold text-brand-700 dark:border-brand-900 dark:bg-brand-950/40 dark:text-brand-300">
              <Pizza className="h-4 w-4" />
              Configuração da pizza
            </p>
          ) : (
            <button
              type="button"
              data-guide="tamanho-e-pizza"
              disabled={isSalePriceMissing}
              onClick={() => setPizzaOptionsOpen((v) => !v)}
              className="flex w-full items-center justify-between px-3 py-2.5 text-left text-[11.5px] font-bold text-foreground disabled:opacity-50"
            >
              <span className="flex items-center gap-2">
                <Pizza className="h-4 w-4 text-brand-500" />
                É pizza? Sabores, receita e massa deste tamanho
              </span>
              {pizzaOptionsOpen ? (
                <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              )}
            </button>
          )}

          {showPizzaOptions && (
            <PizzaSizeOptions
              key={editingId ?? "new"}
              sizeName={form.name}
              values={pizzaValues}
              ingredients={ingredients}
              onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-2 text-[12px] font-semibold text-foreground">
            <input
              type="checkbox"
              checked={form.isAvailable}
              disabled={isSalePriceMissing}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  isAvailable: e.target.checked,
                }))
              }
              className="h-4 w-4 cursor-pointer accent-brand-500"
            />
            Disponível para venda
          </label>

          <div className="flex gap-1.5">
            {editingId && (
              <Button
                type="button"
                variant="ghost"
                onClick={resetForm}
                className="h-9 cursor-pointer rounded-[9px] px-3 text-xs font-bold text-muted-foreground hover:bg-card"
              >
                Cancelar
              </Button>
            )}
            <Button
              type="button"
              data-guide="tamanho-adicionar"
              onClick={handleSubmit}
              disabled={
                isSalePriceMissing ||
                isSaving ||
                (!editingId && !isListSettled) ||
                !form.name.trim() ||
                form.totalPrice === undefined ||
                form.stockQuantity === undefined ||
                isDuplicateName ||
                isBelowBasePrice
              }
              className="h-9 cursor-pointer rounded-[9px] bg-brand-500 px-3.5 text-xs font-extrabold text-white hover:bg-brand-600"
            >
              {isSaving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : editingId ? (
                "Salvar tamanho"
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar tamanho
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {isMissingBaseSize && (
        <div className="flex items-center gap-3 rounded-[10px] border border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/40">
          <p className="min-w-0 flex-1 text-[11.5px] font-semibold text-foreground">
            Nenhum tamanho tem o preço base ({formatCurrency(salePrice)}). Sem
            ele, o cliente não consegue pedir o prato por esse valor.
          </p>
          <Button
            type="button"
            onClick={handleCreateBaseSize}
            disabled={isSaving}
            className="h-8 shrink-0 cursor-pointer rounded-[8px] bg-brand-500 px-2.5 text-[11.5px] font-extrabold text-white hover:bg-brand-600"
          >
            Criar tamanho base
          </Button>
        </div>
      )}

      {isBaseSizeUnsellable && baseSize && (
        <div className="flex items-center gap-3 rounded-[10px] border border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/40">
          <p className="min-w-0 flex-1 text-[11.5px] font-semibold text-foreground">
            O tamanho com o preço base (&quot;{baseSize.name}&quot;) está
            indisponível ou sem estoque. O cliente não consegue pedir o prato por{" "}
            {formatCurrency(salePrice)}.
          </p>
          <Button
            type="button"
            variant="ghost"
            onClick={() => handleEdit(baseSize)}
            className="h-8 shrink-0 cursor-pointer rounded-[8px] px-2.5 text-[11.5px] font-bold text-foreground hover:bg-card"
          >
            Editar
          </Button>
        </div>
      )}

      {!isLoading && variations.length > 0 && (
        <p className="pt-1 text-[13px] font-extrabold text-foreground">
          Tamanhos cadastrados ({variations.length})
        </p>
      )}

      <div className="divide-y divide-border">
        {isLoading &&
          [1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-2 py-2.5">
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="h-4 w-16" />
            </div>
          ))}

        {!isLoading && variations.length === 0 && (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-[10px] bg-muted text-brand-500">
              <Ruler className="h-5 w-5" />
            </div>
            <p className="text-[12.5px] font-bold text-foreground">
              Nenhum tamanho cadastrado
            </p>
            <p className="mt-1 text-[11px] font-medium text-muted-foreground">
              Adicione o primeiro tamanho acima
            </p>
          </div>
        )}

        {!isLoading &&
          variations.map((variation) => (
            <div key={variation.id} className="flex items-center gap-2 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="flex min-w-0 items-center gap-1.5 text-[12.5px] font-bold text-foreground">
                  <span className="truncate">{variation.name}</span>
                  {isBaseSizeVariation(variation) && (
                    <span className="shrink-0 rounded-md bg-muted px-1.5 py-[1px] text-[9.5px] font-extrabold tracking-wide text-muted-foreground">
                      PREÇO BASE
                    </span>
                  )}
                  {variation.maxFlavors && variation.maxFlavors > 1 && (
                    <span className="shrink-0 rounded-md bg-brand-50 px-1.5 py-[1px] text-[9.5px] font-extrabold text-brand-700 dark:bg-brand-950/40 dark:text-brand-300">
                      Até {variation.maxFlavors} sabores
                    </span>
                  )}
                </p>
                {!isDraft && productId && (
                  <FlavorCombinationStatus
                    productId={productId}
                    variation={variation}
                    categoryName={categoryName}
                  />
                )}
                <p className="text-[10.5px] font-semibold text-muted-foreground">
                  {variation.isAvailable ? "Disponível" : "Indisponível"}
                  {variation.stockQuantity !== undefined &&
                    (isUnlimitedStock(variation.stockQuantity)
                      ? " · sem controle de estoque"
                      : ` · ${variation.stockQuantity} em estoque`)}
                </p>
              </div>
              <span className="shrink-0 text-[12.5px] font-extrabold text-foreground">
                {formatCurrency(
                  roundToCents(salePrice + variation.priceModifier),
                )}
              </span>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => handleEdit(variation)}
                  aria-label={`Editar ${variation.name}`}
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-muted text-foreground transition-colors hover:bg-muted"
                >
                  <Edit className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(variation)}
                  aria-label={`Remover ${variation.name}`}
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 transition-colors hover:bg-red-50 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}

interface DialogProps {
  productId: string | null;
  productName?: string;
  salePrice: number;
  companyId?: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProductVariationsDialog({
  productId,
  productName,
  salePrice,
  companyId,
  open,
  onOpenChange,
}: DialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] rounded-[14px] border-border bg-card p-0 shadow-[0_24px_70px_rgba(20,22,26,0.18)] sm:max-w-[480px]">
        <DialogHeader className="shrink-0 border-b border-border px-4 pb-3 pt-4 sm:px-6">
          <DialogTitle className="text-base font-extrabold text-foreground sm:text-lg">
            Tamanhos
          </DialogTitle>
          <DialogDescription className="text-xs font-medium text-muted-foreground sm:text-sm">
            {productName
              ? `Variações de tamanho de "${productName}"`
              : "Variações de tamanho deste prato"}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-4 py-3 sm:px-6 sm:py-4">
          <ProductVariationsPanel
            productId={productId}
            productName={productName}
            salePrice={salePrice}
            companyId={companyId}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
