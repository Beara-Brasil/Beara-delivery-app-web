"use client";

import { CheckCircle2, Clock, Loader2, X, XCircle } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PayOrderButton } from "@/components/payment/pay-order-button";
import { useCheckoutStatus } from "@/hooks/use-checkout-status";
import {
  CHECKOUT_TONE_CLASSES,
  getCheckoutStateCopy,
  type CheckoutStateTone,
} from "@/lib/checkout-payment-state";
import { cn } from "@/lib/utils";

export type PaymentReturnResult = "success" | "failure" | "pending";

/**
 * Status em que um pagamento recusado ainda pode ser tentado de novo. ORDERED
 * fica por causa dos pedidos online de antes do AWAITING_PAYMENT existir.
 */
const PAYABLE_STATUSES = new Set(["AWAITING_PAYMENT", "ORDERED"]);
/**
 * Pedido pago online espera em AWAITING_PAYMENT; quando o webhook aprova, o
 * back passa para ORDERED. Por isso, depois de "aprovado", só AWAITING_PAYMENT
 * ainda é "confirmando" - ORDERED já é o pedido confirmado.
 */
const AWAITING_PAYMENT = "AWAITING_PAYMENT";
const CANCELED_STATUSES = new Set(["CANCELED", "CANCELLED"]);

const TONE_ICONS: Record<CheckoutStateTone, typeof Clock> = {
  info: Clock,
  warning: Clock,
  danger: XCircle,
  success: CheckCircle2,
};
/** Enquanto o webhook não confirma, confere de novo a cada 5 s, até 1 min. */
const REFRESH_EVERY_MS = 5000;
const MAX_REFRESHES = 12;

export function readPaymentReturn(params: URLSearchParams): {
  orderId: string;
  result: PaymentReturnResult;
} | null {
  const orderId = params.get("orderId");
  const result = params.get("payment");
  if (!orderId) return null;
  if (result !== "success" && result !== "failure" && result !== "pending") return null;
  return { orderId, result };
}

/**
 * Aviso de volta do checkout do Mercado Pago (ML-01). O back manda o cliente
 * para `/orders?orderId=...&payment=success|failure|pending`.
 *
 * - success: o pagamento foi aprovado no MP; enquanto o webhook não chega, o
 *   pedido ainda aparece "Aguardando pagamento", então a lista é atualizada
 *   sozinha por até 1 minuto.
 * - pending (Pix/boleto em aberto) e failure: se o pedido ainda pode ser pago,
 *   oferece voltar ao checkout (o back devolve a mesma Order do MP).
 */
export function PaymentReturnBanner({
  findOrderStatus,
  onRefresh,
}: {
  /** Status atual do pedido na lista; null se ele (ainda) não está nela. */
  findOrderStatus: (orderId: string) => string | null | undefined;
  onRefresh: () => void;
}) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const info = readPaymentReturn(params);
  const refreshes = useRef(0);
  // Passou 1 minuto sem confirmação: para o carregando e explica.
  const [gaveUp, setGaveUp] = useState(false);
  // Referência estável: a página recria `onRefresh` a cada render, e isso
  // reiniciava o intervalo de atualização.
  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;

  const status = info ? (findOrderStatus(info.orderId)?.toUpperCase() ?? null) : null;
  // null: o pedido ainda não apareceu na lista.
  const awaitingPayment = status === null || status === AWAITING_PAYMENT;
  const isCanceled = status !== null && CANCELED_STATUSES.has(status);
  const stillPayable = status === null || PAYABLE_STATUSES.has(status);
  const waitingConfirmation = info?.result === "success" && awaitingPayment && !gaveUp;
  // Enquanto o pedido espera pagamento, pergunta ao back em que pé está no
  // Mercado Pago (não pagou, Pix esperando, em análise, recusado...).
  const { data: checkout } = useCheckoutStatus(info?.orderId, Boolean(info) && awaitingPayment);
  const precise = awaitingPayment && checkout && checkout.state !== "unknown" ? checkout : null;

  useEffect(() => {
    if (!waitingConfirmation) return;
    const timer = setInterval(() => {
      if (refreshes.current >= MAX_REFRESHES) {
        clearInterval(timer);
        setGaveUp(true);
        return;
      }
      refreshes.current += 1;
      onRefreshRef.current();
    }, REFRESH_EVERY_MS);
    return () => clearInterval(timer);
  }, [waitingConfirmation]);

  if (!info) return null;

  const dismiss = () => router.replace(pathname);


  let tone = "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200";
  let Icon = CheckCircle2;
  let title = "Pagamento aprovado!";
  let text = "Seu pedido foi enviado para a loja.";

  const amber = "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200";

  if (info.result === "success" && waitingConfirmation) {
    // Voltar pela URL de sucesso não prova o pagamento: só o webhook prova.
    // Até ele chegar, nada de "aprovado".
    tone = amber;
    Icon = Clock;
    title = "Confirmando pagamento";
    text = "Estamos esperando a confirmação do Mercado Pago. O pedido segue para a loja assim que ela chegar.";
  } else if (info.result === "success" && awaitingPayment) {
    // Passou 1 minuto e o webhook não chegou: sem carregando infinito.
    tone = amber;
    Icon = Clock;
    title = "Confirmação demorando";
    text = "O Mercado Pago ainda não confirmou. Se o valor foi cobrado, o pedido atualiza sozinho em alguns minutos.";
  } else if (info.result === "pending" && isCanceled) {
    tone = amber;
    Icon = XCircle;
    title = "Pedido cancelado";
    text = "Este pedido foi cancelado e não pode mais ser pago.";
  } else if (info.result === "pending" && !awaitingPayment) {
    // Pix pago depois de voltar: o webhook já confirmou.
    text = "O pagamento foi confirmado e o pedido foi enviado para a loja.";
  } else if (info.result === "pending") {
    tone = amber;
    Icon = Clock;
    title = "Pagamento em processamento";
    text = "Assim que o Mercado Pago confirmar, o pedido segue para a loja. Se ainda não pagou o Pix, abra o pagamento de novo.";
  } else if (info.result === "failure") {
    tone = "border-red-200 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200";
    Icon = XCircle;
    title = "Pagamento não concluído";
    text = stillPayable
      ? "Nada foi cobrado. Você pode tentar pagar de novo."
      : "Este pedido não pode mais ser pago online.";
  }

  let canRetry =
    (info.result === "pending" && awaitingPayment) ||
    (info.result === "failure" && stillPayable);
  let payLabel = info.result === "pending" ? "Abrir pagamento" : "Tentar pagar de novo";
  // Só "confirmando" de verdade (aprovado esperando o webhook, em análise)
  // merece o carregando.
  let showSpinner = waitingConfirmation;

  // Com a situação no Mercado Pago, o texto deixa de depender só de por qual
  // URL o cliente voltou, que não prova nada.
  if (precise) {
    const copy = getCheckoutStateCopy(precise.state, precise.canPay);
    tone = CHECKOUT_TONE_CLASSES[copy.tone];
    Icon = TONE_ICONS[copy.tone];
    title = copy.title;
    text = copy.text;
    canRetry = precise.canPay;
    payLabel = copy.payLabel;
    showSpinner = waitingConfirmation && (precise.state === "paid" || precise.state === "processing");
  }

  return (
    <div
      role="status"
      className={cn("mb-4 flex items-start gap-3 rounded-xl border p-3", tone)}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-sm font-bold">
          {title}
          {showSpinner && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
        </p>
        <p className="mt-0.5 text-xs font-medium">{text}</p>
        {canRetry && (
          <PayOrderButton
            orderId={info.orderId}
            label={payLabel}
            className="mt-2 h-8"
          />
        )}
      </div>
      <button
        type="button"
        onClick={dismiss}
        className="rounded-md p-1 opacity-70 transition hover:opacity-100"
        aria-label="Fechar aviso"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
