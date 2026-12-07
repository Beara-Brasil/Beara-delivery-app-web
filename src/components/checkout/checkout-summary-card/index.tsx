"use client";

import { Bike, ShieldCheck, ShoppingCart, UtensilsCrossed } from "lucide-react";

import { cn } from "@/lib/utils";
import type { CartItem } from "@/stores/cart-store";
import { formatCurrency } from "@/utils";

import { checkoutCardClass } from "../checkout-ui";

type Props = {
  cartItems: CartItem[];
  subtotal: number;
  deliveryFee: number;
  isDeliveryFeeKnown?: boolean;
  discount?: number;
  total: number;
  className?: string;
};

/**
 * Resumo do pedido ao lado do formulário, no PC (lg+). No celular o mesmo
 * conteúdo abre no "Ver detalhes" da barra de baixo (OrderSummary).
 */
export function CheckoutSummaryCard({
  cartItems,
  subtotal,
  deliveryFee,
  isDeliveryFeeKnown = true,
  discount = 0,
  total,
  className,
}: Props) {
  return (
    <section aria-label="Resumo do pedido" className={cn(checkoutCardClass, className)}>
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-foreground">
          <ShoppingCart className="h-5 w-5" />
        </div>
        <h2 className="text-lg font-extrabold text-foreground">Resumo do pedido</h2>
      </div>

      <ul className="max-h-[320px] space-y-4 overflow-y-auto pr-1">
        {cartItems.map((item) => {
          const extras = [
            item.variationLabel,
            item.addOnLabels?.length ? item.addOnLabels.join(", ") : null,
          ].filter(Boolean);

          return (
            <li key={item.id} className="flex items-center gap-3">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-muted">
                {item.imageUrl ? (
                  // <img> e não next/image: host da foto não declarado no
                  // next.config derruba a tela (docs/decisoes.md).
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.imageUrl}
                    alt=""
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <UtensilsCrossed className="absolute inset-0 m-auto h-6 w-6 text-muted-foreground" />
                )}
                <span className="absolute left-0 top-0 rounded-br-lg bg-brand-500 px-1.5 py-0.5 text-[11px] font-extrabold text-white">
                  {item.quantity}x
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-foreground">{item.name}</p>
                {extras.length > 0 && (
                  <p className="truncate text-xs font-semibold text-brand-600 dark:text-brand-400">
                    {extras.join(" · ")}
                  </p>
                )}
                <p className="mt-0.5 text-sm font-medium text-muted-foreground">
                  {formatCurrency(item.price * item.quantity)}
                </p>
              </div>
            </li>
          );
        })}
      </ul>

      <dl className="mt-5 space-y-2.5 border-t border-border pt-4 text-sm">
        <div className="flex items-center justify-between">
          <dt className="font-medium text-muted-foreground">Subtotal</dt>
          <dd className="font-semibold text-foreground">{formatCurrency(subtotal)}</dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
            <Bike className="h-4 w-4 text-brand-500" />
            Taxa de entrega
          </dt>
          <dd
            className={cn(
              "font-semibold",
              !isDeliveryFeeKnown
                ? "text-amber-700 dark:text-amber-400"
                : deliveryFee === 0
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-foreground",
            )}
          >
            {!isDeliveryFeeKnown
              ? "Calculado na finalização"
              : deliveryFee === 0
                ? "Grátis"
                : formatCurrency(deliveryFee)}
          </dd>
        </div>
        {discount > 0 && (
          <div className="flex items-center justify-between">
            <dt className="font-medium text-muted-foreground">Desconto</dt>
            <dd className="font-semibold text-emerald-700 dark:text-emerald-400">
              -{formatCurrency(discount)}
            </dd>
          </div>
        )}
      </dl>

      <div className="mt-4 flex items-center justify-between rounded-xl bg-brand-50 px-4 py-3.5 dark:bg-brand-950/40">
        <span className="text-base font-extrabold text-foreground">Total</span>
        <span className="text-xl font-extrabold tracking-tight text-foreground">
          {formatCurrency(total)}
        </span>
      </div>

      <p className="mt-4 flex items-center gap-3 rounded-xl bg-muted px-4 py-3 text-xs font-medium text-muted-foreground">
        <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
        Seus dados estão protegidos com criptografia.
      </p>
    </section>
  );
}
