/**
 * Conta do pedido para o cliente, linha por linha (ML-03): cada produto com
 * os adicionais, variações e ingredientes extras, e embaixo subtotal, taxa
 * de entrega, desconto e total.
 *
 * Mesma conta do back (`calculateTotalOrderValue`, em utils.service.ts do
 * beara-delivery-backend):
 *
 *   linha = qtd × preço
 *         + Σ ingrediente (qtd do ingrediente × preço)
 *         + Σ adicional (qtd do item × qtd do adicional × preço)
 *         + Σ variação (qtd do item × preço)
 *   total = Σ linhas + frete − desconto
 *
 * Hoje GET /order/customer/me/:id manda os ingredientes, mas não os
 * adicionais nem as variações (lido no código do back). O que o total tiver
 * a mais que a soma vira "Outros valores do pedido": a tela nunca esconde
 * dinheiro. Quando o back passar a mandar adicionais e variações, a linha
 * some sozinha.
 */

import {
  formatFlavorsSummary,
  getFlavorObservations,
  type OrderItemFlavorLike,
} from "@/lib/pizza-flavors";

type Named = { name?: string | null } | null | undefined;

export type RawOrderLine = {
  quantity?: number | null;
  unitPrice?: number | null;
  product?: { name?: string | null; salePrice?: number | null } | null;
  addOns?: Array<{
    quantity?: number | null;
    priceSnapshot?: number | null;
    productAddOns?: Named;
  }> | null;
  variations?: Array<{
    priceSnapshot?: number | null;
    productVariation?: Named;
  }> | null;
  addIngredient?: Array<{
    quantity?: number | null;
    unitPrice?: number | null;
    ingredient?: Named;
  }> | null;
  flavors?: OrderItemFlavorLike[] | null;
};

export type OrderLineExtra = {
  /** Ex.: "Bacon extra", "2x Cheddar", "Grande". */
  label: string;
  /** Quanto soma na linha (já multiplicado pela quantidade do item). */
  amount: number;
};

export type OrderLine = {
  name: string;
  quantity: number;
  /** Preço do produto, sem extras. */
  unitPrice: number;
  extras: OrderLineExtra[];
  /** Total da linha, com os extras. */
  lineTotal: number;
};

export type OrderSummary = {
  subtotal: number;
  deliveryFee: number;
  discount: number;
  /** Total menos (subtotal + frete − desconto); 0 quando a conta fecha. */
  other: number;
  total: number;
};

const cents = (value: number) => Math.round(value * 100) / 100;
const num = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export function toOrderLine(item: RawOrderLine): OrderLine {
  const quantity = num(item.quantity) || 1;
  const unitPrice = num(item.unitPrice) || num(item.product?.salePrice);
  const extras: OrderLineExtra[] = [];

  for (const variation of item.variations ?? []) {
    const amount = cents(quantity * num(variation.priceSnapshot));
    extras.push({
      label: variation.productVariation?.name?.trim() || "Variação",
      amount,
    });
  }

  for (const addOn of item.addOns ?? []) {
    const addOnQuantity = num(addOn.quantity) || 1;
    const name = addOn.productAddOns?.name?.trim() || "Adicional";
    extras.push({
      label: addOnQuantity > 1 ? `${addOnQuantity}x ${name}` : name,
      amount: cents(quantity * addOnQuantity * num(addOn.priceSnapshot)),
    });
  }

  for (const ingredient of item.addIngredient ?? []) {
    const ingredientQuantity = num(ingredient.quantity);
    if (ingredientQuantity <= 0) continue;
    const name = ingredient.ingredient?.name?.trim() || "Ingrediente extra";
    extras.push({
      label: ingredientQuantity > 1 ? `${ingredientQuantity}x ${name}` : name,
      amount: cents(ingredientQuantity * num(ingredient.unitPrice)),
    });
  }

  for (const obs of getFlavorObservations(item.flavors)) {
    extras.push({
      label: `${obs.flavorName}: ${obs.observations}`,
      amount: 0,
    });
  }

  const lineTotal = cents(
    quantity * unitPrice + extras.reduce((sum, extra) => sum + extra.amount, 0),
  );

  return {
    name: formatFlavorsSummary(item.flavors) || item.product?.name?.trim() || "Item",
    quantity,
    unitPrice,
    extras,
    lineTotal,
  };
}

export function summarizeOrder({
  lines,
  totalShipping,
  discount,
  total,
}: {
  lines: OrderLine[];
  totalShipping?: number | null;
  discount?: number | null;
  total: number;
}): OrderSummary {
  const subtotal = cents(lines.reduce((sum, line) => sum + line.lineTotal, 0));
  const deliveryFee = cents(num(totalShipping));
  const discountValue = cents(num(discount));
  const expected = cents(subtotal + deliveryFee - discountValue);
  const difference = cents(total - expected);

  return {
    subtotal,
    deliveryFee,
    discount: discountValue,
    // Diferença de arredondamento (meio centavo) não vira linha.
    other: Math.abs(difference) >= 0.01 ? difference : 0,
    total,
  };
}
