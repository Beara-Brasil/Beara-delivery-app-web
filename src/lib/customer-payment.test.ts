import { describe, expect, it } from "vitest";
import { getCustomerPaymentInfo } from "./customer-payment";

describe("getCustomerPaymentInfo", () => {
  it("sem pagamento registrado não mostra nada", () => {
    expect(getCustomerPaymentInfo({ payments: [] })).toBeNull();
    expect(getCustomerPaymentInfo({})).toBeNull();
  });

  it("online pago: mostra a forma real", () => {
    expect(
      getCustomerPaymentInfo({
        payments: [{ status: "COMPLETED", paymentMethod: "PIX", paymentTiming: "IMMEDIATE" }],
      }),
    ).toEqual({ tone: "paid", title: "Pago online", detail: "PIX" });
  });

  it("online pendente: não mostra a forma provisória", () => {
    expect(
      getCustomerPaymentInfo({
        payments: [{ status: "PENDING", paymentMethod: "CREDIT_CARD", paymentTiming: "IMMEDIATE" }],
        mercadoPagoOrderId: "ORD1",
      }),
    ).toEqual({ tone: "pending", title: "Pagamento online", detail: "Aguardando pagamento" });
  });

  it("dinheiro na entrega com troco: diz para quanto e quanto volta", () => {
    expect(
      getCustomerPaymentInfo({
        payments: [{ status: "PENDING", paymentMethod: "CASH", paymentTiming: "ON_FULFILLMENT" }],
        changeFor: 50,
        totalValue: 35.9,
        fulfillmentType: "DELIVERY",
      }),
    ).toEqual({
      tone: "on_fulfillment",
      title: "Pagar na entrega",
      // formatCurrency usa espaço não separável depois do "R$".
      detail: expect.stringMatching(/^Dinheiro · troco para R\$\s50,00 \(R\$\s14,10 de troco\)$/),
    });
  });

  it("retirada com cartão, sem troco", () => {
    expect(
      getCustomerPaymentInfo({
        payments: [{ status: "PENDING", paymentMethod: "DEBIT_CARD", paymentTiming: "ON_FULFILLMENT" }],
        fulfillmentType: "PICKUP",
      }),
    ).toEqual({ tone: "on_fulfillment", title: "Pagar na retirada", detail: "Cartão de Débito" });
  });

  it("pago na entrega e devolvido", () => {
    expect(
      getCustomerPaymentInfo({
        payments: [{ status: "COMPLETED", paymentMethod: "CASH", paymentTiming: "ON_FULFILLMENT" }],
      })?.title,
    ).toBe("Pago na entrega");
    expect(
      getCustomerPaymentInfo({
        payments: [{ status: "REFUNDED", paymentMethod: "PIX", paymentTiming: "IMMEDIATE" }],
      }),
    ).toEqual({ tone: "refunded", title: "Valor devolvido", detail: "Para a mesma forma de pagamento" });
  });
});

describe("getCustomerPaymentInfo - pedido cancelado (ML-03)", () => {
  it("online pendente e cancelado: não cobrado, não 'Aguardando pagamento'", () => {
    expect(
      getCustomerPaymentInfo({
        payments: [{ status: "PENDING", paymentMethod: "CREDIT_CARD", paymentTiming: "IMMEDIATE" }],
        mercadoPagoOrderId: "ORD1",
        isCanceled: true,
      }),
    ).toEqual({ tone: "not_charged", title: "Pagamento online", detail: "Não cobrado" });
  });

  it("na entrega ou na retirada e cancelado: não cobrado", () => {
    const base = { payments: [{ status: "PENDING", paymentMethod: "CASH", paymentTiming: "ON_FULFILLMENT" }], isCanceled: true };
    expect(getCustomerPaymentInfo(base)?.title).toBe("Pagar na entrega");
    expect(getCustomerPaymentInfo(base)?.detail).toBe("Não cobrado");
    expect(getCustomerPaymentInfo({ ...base, fulfillmentType: "PICKUP" })?.title).toBe("Pagar na retirada");
  });

  it("pago e cancelado continua pago (o aviso cobra o reembolso); devolvido continua devolvido", () => {
    expect(
      getCustomerPaymentInfo({
        payments: [{ status: "COMPLETED", paymentMethod: "PIX", paymentTiming: "IMMEDIATE" }],
        isCanceled: true,
      })?.tone,
    ).toBe("paid");
    expect(
      getCustomerPaymentInfo({
        payments: [{ status: "REFUNDED", paymentMethod: "PIX", paymentTiming: "IMMEDIATE" }],
        isCanceled: true,
      })?.tone,
    ).toBe("refunded");
  });
});
