import { getPaymentMethodLabel } from "@/constants/order-management";
import { formatCurrency } from "@/utils/format-currency";

export type CustomerPaymentTone =
  | "paid"
  | "pending"
  | "refunded"
  | "on_fulfillment"
  /** Pedido cancelado antes de o pagamento acontecer. */
  | "not_charged";

export type CustomerPaymentInfo = {
  tone: CustomerPaymentTone;
  /** Ex.: "Pago online", "Pagar na entrega". */
  title: string;
  /** Ex.: "Pix", "Dinheiro · troco para R$ 50,00 (R$ 14,10 de troco)". */
  detail: string | null;
};

type PaymentLike = {
  status?: string | null;
  paymentMethod?: string | null;
  paymentTiming?: string | null;
};

type OrderPaymentLike = {
  payments?: Array<PaymentLike | null> | null;
  changeFor?: number | string | null;
  totalValue?: number | null;
  mercadoPagoOrderId?: string | null;
  fulfillmentType?: string | null;
  /** Pedido cancelado: pagamento que não aconteceu não vai mais acontecer. */
  isCanceled?: boolean;
};

/** O pagamento que conta para o cliente: pago, depois devolvido, depois pendente. */
function pickPayment(payments: PaymentLike[]): PaymentLike | null {
  const byStatus = (status: string) =>
    payments.find((payment) => String(payment.status ?? "").toUpperCase() === status);
  return byStatus("COMPLETED") ?? byStatus("REFUNDED") ?? byStatus("PENDING") ?? null;
}

/** Troco em dinheiro, só quando faz sentido (paga com mais que o total). */
function describeCash(changeFor: number | null, total: number | null): string {
  if (!changeFor || !total || changeFor <= total) return "Dinheiro";
  const change = Math.round((changeFor - total) * 100) / 100;
  return `Dinheiro · troco para ${formatCurrency(changeFor)} (${formatCurrency(change)} de troco)`;
}

/**
 * Como o cliente pagou (ou vai pagar) o pedido, a partir dos pagamentos que
 * GET /order/:id e GET /order/customer/me devolvem ao cliente (status, forma
 * e momento, ver order.repository do back). Sem pagamento registrado,
 * devolve null e a tela não mostra nada.
 *
 * A forma do pagamento online só aparece depois de pago: antes disso o back
 * grava um valor provisório, e a forma real (Pix, cartão) é gravada na
 * aprovação.
 */
export function getCustomerPaymentInfo(order: OrderPaymentLike): CustomerPaymentInfo | null {
  const payments = (order.payments ?? []).filter((payment): payment is PaymentLike => Boolean(payment));
  const payment = pickPayment(payments);
  if (!payment) return null;

  const status = String(payment.status ?? "").toUpperCase();
  const method = payment.paymentMethod ? getPaymentMethodLabel(payment.paymentMethod) : null;
  const isOnline =
    String(payment.paymentTiming ?? "").toUpperCase() === "IMMEDIATE" || Boolean(order.mercadoPagoOrderId);
  const isPickup = String(order.fulfillmentType ?? "").toUpperCase() === "PICKUP";

  if (status === "REFUNDED") {
    return {
      tone: "refunded",
      title: "Valor devolvido",
      detail: "Para a mesma forma de pagamento",
    };
  }

  // Cancelado sem pagamento concluído: não fica "Aguardando pagamento" nem
  // "Pagar na entrega" num pedido que não vai mais acontecer (ML-03). Pago e
  // cancelado segue como pago: o aviso do cancelamento cobra o reembolso.
  if (order.isCanceled && status !== "COMPLETED") {
    return {
      tone: "not_charged",
      title: isOnline ? "Pagamento online" : isPickup ? "Pagar na retirada" : "Pagar na entrega",
      detail: "Não cobrado",
    };
  }

  if (isOnline) {
    return status === "COMPLETED"
      ? { tone: "paid", title: "Pago online", detail: method }
      : { tone: "pending", title: "Pagamento online", detail: "Aguardando pagamento" };
  }

  if (status === "COMPLETED") {
    return { tone: "paid", title: isPickup ? "Pago na retirada" : "Pago na entrega", detail: method };
  }

  const isCash = String(payment.paymentMethod ?? "").toUpperCase() === "CASH";
  const changeFor = order.changeFor === null || order.changeFor === undefined ? null : Number(order.changeFor);
  return {
    tone: "on_fulfillment",
    title: isPickup ? "Pagar na retirada" : "Pagar na entrega",
    detail: isCash ? describeCash(changeFor, order.totalValue ?? null) : method,
  };
}
