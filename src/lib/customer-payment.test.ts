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
