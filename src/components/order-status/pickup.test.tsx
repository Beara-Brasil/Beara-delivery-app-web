import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { OrderInfo } from "@/hooks/use-order-status";
import { OrderStatus } from "./index";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/hooks/use-checkout-status", () => ({ useCheckoutStatus: () => ({ data: undefined }) }));
vi.mock("@/hooks/use-restaurants", () => ({
  useRestaurant: (id: string | null) => ({
    data: id
      ? {
          tradeName: "Pizzaria Teste",
          phone: "(41) 99999-0000",
          Address: [
            { id: "a1", street: "Rua A", number: "10", neighborhood: "Centro", city: "Curitiba", state: "PR", latitude: null, longitude: null },
          ],
        }
      : undefined,
  }),
}));
// "Já retirei" tem teste próprio (confirm-pickup-button.test.tsx).
vi.mock("@/hooks/use-confirm-pickup", () => ({
  useConfirmPickup: () => ({ canConfirm: false, confirm: vi.fn(), isConfirming: false }),
}));

// O rastreio ao vivo e o mapa da entrega não importam aqui.
vi.mock("../order-status-tracker", () => ({ OrderStatusTracker: () => null }));

function order(over: Partial<OrderInfo>): OrderInfo {
  return {
    id: "o1",
    orderNumber: "12",
    status: "ready",
    estimatedTime: "",
    total: 30,
    items: [],
    summary: { subtotal: 30, deliveryFee: 0, discount: 0, other: 0, total: 30 },
    customerInfo: { name: "Cliente", address: "Endereço não disponível", phone: "Telefone não disponível" },
    rawStatus: "READY_FOR_PICKUP",
    mercadoPagoOrderId: null,
    isCanceled: false,
    isRefunded: false,
    fulfillmentType: "PICKUP",
    companyId: "c1",
    payment: null,
    cancelReason: null,
    ...over,
  };
}

function renderStatus(info: OrderInfo) {
  render(
    <OrderStatus
      data={{
        order: info,
        isRefreshing: false,
        secondsUntilRefresh: 30,
        refresh: vi.fn(),
        getStatusMessage: () => "",
      }}
    />,
  );
}

describe("Acompanhamento - retirada na loja", () => {
  it("pronto: destaca o número do pedido, o caminho e a ligação para a loja", () => {
    renderStatus(order({}));

    expect(screen.getByText("Seu pedido está pronto!")).toBeInTheDocument();
    expect(screen.getByText("No balcão, informe o número do pedido")).toBeInTheDocument();
    expect(screen.getByText("nº 12")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Retirada na loja" })).toBeInTheDocument();
    expect(screen.getAllByText("Rua A, 10, Centro, Curitiba, PR").length).toBeGreaterThan(0);
    expect(screen.queryByRole("heading", { name: "Entrega" })).not.toBeInTheDocument();

    // Só no destaque, sem repetir no card da loja.
    const route = screen.getAllByRole("link", { name: /Como chegar/ });
    expect(route).toHaveLength(1);
    expect(route[0]).toHaveAttribute("href", expect.stringContaining("google.com/maps/dir/"));
    expect(route[0]).toHaveAttribute("target", "_blank");
    const call = screen.getAllByRole("link", { name: /Ligar para a loja/ });
    expect(call).toHaveLength(1);
    expect(call[0]).toHaveAttribute("href", "tel:41999990000");
  });

  it("antes de ficar pronto: sem destaque, caminho e ligação ficam no card da loja", () => {
    renderStatus(order({ status: "preparing", rawStatus: "IN_PRODUCTION" }));

    expect(screen.queryByText("Seu pedido está pronto!")).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Como chegar/ })).toHaveLength(1);
    expect(screen.getAllByRole("link", { name: /Ligar para a loja/ })).toHaveLength(1);
  });

  it("mostra o pagamento embaixo do total", () => {
    renderStatus(order({ payment: { tone: "paid", title: "Pago online", detail: "PIX" } }));

    expect(screen.getByText("Pago online")).toBeInTheDocument();
    expect(screen.getByText("PIX")).toBeInTheDocument();
  });

  it("pedido de entrega continua com o card de entrega", () => {
    renderStatus(order({ fulfillmentType: "DELIVERY", status: "delivering", rawStatus: "READY_FOR_PICKUP" }));

    expect(screen.getByRole("heading", { name: "Entrega" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Como chegar/ })).not.toBeInTheDocument();
    expect(screen.queryByText("Seu pedido está pronto!")).not.toBeInTheDocument();
  });
});

describe("Acompanhamento - pedido cancelado", () => {
  const canceled = (over: Partial<OrderInfo>) =>
    order({ status: "confirmed", rawStatus: "CANCELED", isCanceled: true, ...over });

  it("mostra o motivo e que o valor foi devolvido", () => {
    renderStatus(
      canceled({
        cancelReason: "Loja sem entregador",
        isRefunded: true,
        payment: { tone: "refunded", title: "Valor devolvido", detail: null },
      }),
    );

    expect(screen.getByText("Pedido cancelado e reembolsado")).toBeInTheDocument();
    expect(screen.getByText(/Loja sem entregador/)).toBeInTheDocument();
    expect(screen.getByText(/foi devolvido para a mesma forma de pagamento/)).toBeInTheDocument();
  });

  it("pago e não devolvido: avisa e oferece ligar para a loja", () => {
    renderStatus(canceled({ payment: { tone: "paid", title: "Pago online", detail: "PIX" } }));

    expect(screen.getByText("Pedido cancelado")).toBeInTheDocument();
    expect(screen.getByText(/ainda não aparece como devolvido. Fale com Pizzaria Teste/)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Ligar para a loja/ }).length).toBeGreaterThan(0);
  });

  it("pagar na entrega: nada foi cobrado", () => {
    renderStatus(
      canceled({
        fulfillmentType: "DELIVERY",
        payment: { tone: "on_fulfillment", title: "Pagar na entrega", detail: "Dinheiro" },
      }),
    );

    expect(screen.getByText("Nada foi cobrado por este pedido.")).toBeInTheDocument();
    expect(screen.getByText("Este pedido foi cancelado.")).toBeInTheDocument();
  });
});

describe("OrderStatus - conta do pedido transparente (ML-03)", () => {
  it("mostra cada extra, subtotal, entrega, desconto e o que não veio detalhado", () => {
    renderStatus(
      order({
        status: "preparing",
        rawStatus: "IN_PRODUCTION",
        fulfillmentType: "DELIVERY",
        total: 104.7,
        items: [
          {
            name: "Bear Bacon",
            quantity: 1,
            price: 32.9,
            imageUrl: null,
            extras: [{ label: "Bacon extra", amount: 4 }],
            lineTotal: 36.9,
          },
        ],
        summary: { subtotal: 36.9, deliveryFee: 5, discount: 2, other: 64.8, total: 104.7 },
      }),
    );

    const text = (value: string) => screen.getByText((_, el) => el?.textContent?.replace(/\s/g, " ") === value);
    expect(screen.getByText("+ Bacon extra")).toBeInTheDocument();
    expect(screen.getByText("Subtotal")).toBeInTheDocument();
    expect(screen.getByText("Taxa de entrega")).toBeInTheDocument();
    expect(screen.getByText("Desconto")).toBeInTheDocument();
    expect(screen.getByText(/Outros valores do pedido/)).toBeInTheDocument();
    expect(text("-R$ 2,00")).toBeInTheDocument();
  });

  it("conta que fecha não mostra 'outros valores'; retirada mostra Grátis", () => {
    renderStatus(order({ summary: { subtotal: 30, deliveryFee: 0, discount: 0, other: 0, total: 30 } }));

    expect(screen.queryByText(/Outros valores do pedido/)).toBeNull();
    expect(screen.getByText("Retirada na loja", { selector: "dt" })).toBeInTheDocument();
    expect(screen.getByText("Grátis")).toBeInTheDocument();
  });
});
