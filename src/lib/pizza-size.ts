import type { Ingredient } from "@/services/api";

/**
 * Regras e textos do cadastro de pizza por tamanho (LDMF-602), para o painel
 * de tamanhos não falar em "fator" e "máx. de sabores" soltos.
 * Contrato do back: docs/pizza-meio-a-meio.md e docs/product-variation.md.
 */

/** Opções de sabores por tamanho mostradas como botões (o back aceita 1 a 8). */
export const MAX_FLAVORS_CHOICES = [
  { value: 1, label: "Só 1 sabor (Inteira)" },
  { value: 2, label: "Até 2 sabores" },
  { value: 3, label: "Até 3 sabores" },
  { value: 4, label: "Até 4 sabores" },
] as const;

/** Categoria de pizza: o bloco de pizza do tamanho já vem aberto. */
export const isPizzaCategoryName = (name?: string | null) =>
  /pizza/i.test(name ?? "");

/** Sabores sugeridos para um tamanho novo numa categoria de pizza. */
export const DEFAULT_PIZZA_MAX_FLAVORS = 2;

/**
 * Quanto da receita do sabor o tamanho usa (`recipeFactor`). A receita é
 * cadastrada para o tamanho que usa ela inteira (fator 1).
 */
export const RECIPE_FACTOR_CHOICES = [
  { value: 0.5, label: "Metade", hint: "Broto" },
  { value: 0.75, label: "¾", hint: "Média" },
  { value: 1, label: "Receita toda", hint: "Grande" },
] as const;

export const isPresetRecipeFactor = (factor: number) =>
  RECIPE_FACTOR_CHOICES.some((choice) => choice.value === factor);

/** "0,5" / "0.5" / "" -> número válido (> 0) ou undefined. */
export function parsePositiveDecimal(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed.replace(",", "."));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/**
 * Aviso quando o ingrediente escolhido como massa parece errado: a massa é
 * baixada uma vez por pizza, então quase sempre é contada em unidades.
 */
export function doughWarning(
  ingredient: Pick<Ingredient, "description" | "unit"> | undefined,
): string | null {
  if (!ingredient) return null;
  const unit = ingredient.unit || "un";
  const looksLikeDough = /massa|disco|base/.test(normalize(ingredient.description));
  if (unit !== "un") {
    return `"${ingredient.description}" é contado em ${unit}. A massa sai 1 vez por pizza, então costuma ser um ingrediente em unidades (un).`;
  }
  if (!looksLikeDough) {
    return `"${ingredient.description}" não parece uma massa. Confira se é o ingrediente certo: ele sai 1 vez por pizza, mesmo dividida.`;
  }
  return null;
}

const formatPortion = (factor: number) => {
  if (factor === 1) return "a receita toda";
  if (factor === 0.5) return "metade da receita";
  if (factor === 0.75) return "¾ da receita";
  if (factor === 0.25) return "¼ da receita";
  return `${Math.round(factor * 100)}% da receita`;
};

/**
 * Frase de exemplo do que uma pizza deste tamanho baixa do estoque.
 * Ex.: "Uma Grande ½ + ½ baixa 1 massa e metade da receita de cada sabor."
 */
export function describeSizeConsumption(params: {
  sizeName: string;
  maxFlavors: number;
  recipeFactor: number;
  hasDough: boolean;
}): string {
  const size = params.sizeName.trim() || "pizza deste tamanho";
  const dough = params.hasDough ? "1 massa e " : "";

  if (params.maxFlavors <= 1) {
    return `Uma ${size} baixa ${dough}${formatPortion(params.recipeFactor)} do sabor.`;
  }

  // Na dividida cada sabor entra com a fração (½) da receita do tamanho.
  const perFlavor = params.recipeFactor / 2;
  const portion = [1, 0.5, 0.25].includes(perFlavor)
    ? formatPortion(perFlavor)
    : `metade de ${formatPortion(params.recipeFactor)}`;
  return `Uma ${size} ½ + ½ baixa ${dough}${portion} de cada sabor.`;
}

/** Resumo dos sabores que combinam: "Calabresa, Mussarela e mais 3". */
export function summarizeFlavorNames(names: string[], max = 3): string {
  const clean = names.map((name) => name.replace(/^pizza\s+/i, "").trim());
  if (clean.length <= max) {
    if (clean.length <= 1) return clean.join("");
    return `${clean.slice(0, -1).join(", ")} e ${clean.at(-1)}`;
  }
  return `${clean.slice(0, max).join(", ")} e mais ${clean.length - max}`;
}
