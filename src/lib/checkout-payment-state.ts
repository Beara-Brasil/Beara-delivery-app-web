import type { CheckoutPaymentState } from "@/services/api-types";

export type CheckoutStateTone = "info" | "warning" | "danger" | "success";

export type CheckoutStateCopy = {
  tone: CheckoutStateTone;
  title: string;
  text: string;
  /** Texto do botão de pagar, quando o back deixa pagar (`canPay`). */
  payLabel: string;
};

/**
 * O que dizer ao cliente em cada situação do pagamento online (ver
 * GET /payment/checkout/:orderId/status no payment.md do back).
 */
const COPY: Record<CheckoutPaymentState, CheckoutStateCopy> = {
  not_started: {
    tone: "warning",
    title: "Pagamento não iniciado",
    text: "Você ainda não pagou este pedido. Ele só vai para a loja depois do pagamento.",
    payLabel: "Pagar agora",
  },
  waiting_payment: {
    tone: "warning",
    title: "Pagamento não concluído",
    text: "Você começou a pagar, mas não terminou. Abra um pagamento novo para concluir; o anterior deixa de valer.",
    // O back cancela a Order antiga e abre um checkout novo.
    payLabel: "Abrir pagamento novo",
  },
  waiting_pix: {
    tone: "warning",
    title: "Pix gerado",
    text: "Se você já pagou o Pix, aguarde: assim que o valor cair, o pedido vai para a loja. Se ainda não pagou, abra um pagamento novo; o Pix anterior deixa de valer.",
    // O back cancela a Order antiga (invalida o Pix) e abre um checkout novo.
    payLabel: "Gerar novo pagamento",
  },
  processing: {
    tone: "info",
    title: "Pagamento em análise",
    text: "O Mercado Pago está analisando seu pagamento. Isso costuma levar poucos minutos.",
    payLabel: "Voltar ao pagamento",
  },
  retrying: {
    tone: "info",
    title: "Nova tentativa de cobrança",
    text: "A cobrança não passou e o Mercado Pago vai tentar de novo automaticamente.",
    payLabel: "Voltar ao pagamento",
  },
  paid: {
    tone: "success",
    title: "Pagamento aprovado",
    text: "Estamos enviando seu pedido para a loja.",
    payLabel: "Pagar agora",
  },
  failed: {
    tone: "danger",
    title: "Pagamento recusado",
    text: "Nada foi cobrado. Tente de novo com outro cartão ou com Pix.",
    payLabel: "Tentar de novo",
  },
  expired: {
    tone: "danger",
    title: "Prazo de pagamento esgotado",
    text: "O tempo para pagar este pedido acabou.",
    payLabel: "Pagar agora",
  },
  canceled: {
    tone: "danger",
    title: "Pagamento cancelado",
    text: "Este pagamento foi cancelado.",
    payLabel: "Pagar agora",
  },
  refunded: {
    tone: "info",
    title: "Valor devolvido",
    text: "O valor pago foi devolvido para a mesma forma de pagamento.",
    payLabel: "Pagar agora",
  },
  unknown: {
    tone: "info",
    title: "Confirmando pagamento",
    text: "Estamos verificando o pagamento com o Mercado Pago.",
    payLabel: "Pagar agora",
  },
};

/**
 * Pagamento já iniciado sem página para reabrir: o back não deixa pagar de
 * novo (o checkout responderia 409), então o texto não manda "voltar ao
 * pagamento".
 */
const STARTED_WITHOUT_LINK: Partial<Record<CheckoutPaymentState, CheckoutStateCopy>> = {
  waiting_payment: {
    tone: "warning",
    title: "Pagamento em andamento",
    text: "Já existe um pagamento em andamento para este pedido. Conclua esse pagamento ou aguarde ele expirar; depois disso o pedido é cancelado automaticamente.",
    payLabel: "Pagar agora",
  },
  waiting_pix: {
    tone: "warning",
    title: "Pix gerado",
    text: "Pague o Pix que você já gerou, no app do seu banco. Se não pagar, ele expira e o pedido é cancelado automaticamente.",
    payLabel: "Pagar agora",
  },
};

export function getCheckoutStateCopy(
  state: CheckoutPaymentState,
  canPay = true,
): CheckoutStateCopy {
  if (!canPay && STARTED_WITHOUT_LINK[state]) return STARTED_WITHOUT_LINK[state]!;
  return COPY[state] ?? COPY.unknown;
}

/** Estados que ainda podem mudar sozinhos: vale consultar de novo. */
export const CHANGING_CHECKOUT_STATES: ReadonlySet<CheckoutPaymentState> = new Set([
  "not_started",
  "waiting_payment",
  "waiting_pix",
  "processing",
  "retrying",
  "paid",
  "unknown",
]);

/** Classes de cor do aviso, no mesmo padrão do aviso de volta do pagamento. */
export const CHECKOUT_TONE_CLASSES: Record<CheckoutStateTone, string> = {
  info: "border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-200",
  warning:
    "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200",
  danger:
    "border-red-200 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200",
  success:
    "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200",
};
