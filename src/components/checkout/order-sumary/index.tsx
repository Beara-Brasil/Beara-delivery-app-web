"use client";

import { formatCurrency } from "@/utils";

import {
  ArrowRight,
  Bike,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Loader2,
} from "lucide-react";

import { cn } from "@/lib/utils";

import { CartItem } from "@/stores/cart-store";

type Props = {
  handleSubmitOrder: () => Promise<void>;
  cartItems: CartItem[];
  subtotal: number;
  deliveryFee: number;
  isDeliveryFeeKnown?: boolean;
  discount?: number;
  total: number;
  isProcessing: boolean;
  step: 1 | 2;
  detailsOpen: boolean;
  onToggleDetails: () => void;
  onContinue: () => void;
  isRestaurantOpen?: boolean;
  closedReason?: string;
  /** Pix ou cartão online: o botão final vira "Pagar agora". */
  isOnlinePayment?: boolean;
};

export function OrderSummary({
  handleSubmitOrder,
  cartItems,
  subtotal,
  deliveryFee,
  isDeliveryFeeKnown = true,
  discount = 0,
  total,
  isProcessing,
  step,
  detailsOpen,
  onToggleDetails,
  onContinue,
  isRestaurantOpen = true,
  closedReason,
  isOnlinePayment = false,
}: Props) {
  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    // Barra flutuante: um card solto do fundo, com margem, em vez de colada
    // na borda. O "Ver detalhes" some no lg+, onde o resumo fica ao lado.
    <div className="fixed inset-x-0 bottom-0 z-40 px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] sm:px-4 sm:pb-4">
      <div className="mx-auto max-w-[1120px] overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[0_-6px_30px_rgba(16,18,22,.10)]">
        {detailsOpen && (
          <div className="max-h-[44vh] overflow-y-auto px-4 pt-3 sm:px-6 lg:hidden">
            <div className="space-y-2 border-b border-border pb-3">
              {cartItems.map((item) => {
                const extrasParts = [
                  item.variationLabel,
                  item.addOnLabels?.length ? item.addOnLabels.join(", ") : null,
                ].filter(Boolean);

                return (
                  <div key={item.id} className="flex items-center gap-2">
                    <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md bg-muted px-1.5 text-xs font-extrabold text-foreground">
                      {item.quantity}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">
                      {item.name}
                      {extrasParts.length > 0 && (
                        <span className="ml-1 truncate text-xs font-bold text-brand-600 dark:text-brand-400">
                          {extrasParts.join(" · ")}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 text-sm font-bold text-foreground">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-1.5 py-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-muted-foreground">
                  Subtotal ({totalItems} {totalItems === 1 ? "item" : "itens"})
                </span>
                <span className="font-bold text-foreground">
                  {formatCurrency(subtotal)}
                </span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="inline-flex items-center gap-1 font-semibold text-muted-foreground">
                  <Bike className="h-4 w-4 text-brand-500" />
                  Taxa de entrega
                </span>
                <span
                  className={cn(
                    "font-extrabold",
                    !isDeliveryFeeKnown
                      ? "text-amber-700 dark:text-amber-400"
                      : "text-emerald-700 dark:text-emerald-400",
                  )}
                >
                  {!isDeliveryFeeKnown
                    ? "Calculado na finalização"
                    : deliveryFee === 0
                      ? "Grátis"
                      : formatCurrency(deliveryFee)}
                </span>
              </div>

              {discount > 0 && (
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-muted-foreground">
                    Desconto
                  </span>
                  <span className="font-extrabold text-emerald-700 dark:text-emerald-400">
                    -{formatCurrency(discount)}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {!isRestaurantOpen && (
          <div
            role="alert"
            className="border-t border-amber-500/20 bg-amber-500/10 px-4 py-2 text-center text-xs font-semibold text-amber-700 dark:text-amber-300"
          >
            {closedReason || "Restaurante fechado no momento."}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 px-4 py-3 sm:gap-5 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3 sm:gap-5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                <span className="hidden text-sm font-semibold text-foreground sm:inline">
                  Total do pedido
                </span>
                <span className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
                  {formatCurrency(total)}
                </span>
              </div>
              <span className="text-xs font-semibold text-muted-foreground">
                {totalItems} {totalItems === 1 ? "item" : "itens"}
                {!isDeliveryFeeKnown ? " · + frete na finalização" : ""}
              </span>
            </div>
            <span
              aria-hidden
              className="hidden h-10 w-px bg-border sm:block lg:hidden"
            />
            <button
              type="button"
              onClick={onToggleDetails}
              aria-expanded={detailsOpen}
              className="inline-flex cursor-pointer items-center gap-1 text-sm font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-400 lg:hidden"
            >
              {detailsOpen ? "Ocultar detalhes" : "Ver detalhes"}
              {detailsOpen ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
          </div>

          <div className="flex-1" />

          <button
            type="button"
            onClick={step === 1 ? onContinue : handleSubmitOrder}
            disabled={!isRestaurantOpen || (step === 2 && isProcessing)}
            className={cn(
              "group flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-brand-500 to-brand-600 px-6 text-sm font-extrabold text-white shadow-[0_6px_18px_var(--tw-shadow-color)] shadow-brand-500/35 transition-all sm:flex-none sm:text-base",
              !isRestaurantOpen || (step === 2 && isProcessing)
                ? "cursor-not-allowed opacity-60"
                : "cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_10px_24px_var(--tw-shadow-color)] active:translate-y-0",
            )}
          >
            {!isRestaurantOpen ? (
              "Restaurante fechado"
            ) : step === 2 && isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Processando...
              </>
            ) : step === 1 ? (
              <>
                <CreditCard className="h-5 w-5" />
                Continuar para pagamento
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </>
            ) : (
              <>
                {/* Na entrega não se paga agora: o botão diz o que acontece. */}
                {isOnlinePayment ? "Pagar agora" : "Fazer pedido"}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
