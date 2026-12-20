import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  reportBackendResponse,
  resetBackendStatusForTests,
} from "@/lib/backend-status";
import { saveLastOrder } from "@/lib/last-order";

vi.mock("@/stores/auth-store", () => ({
  useAuthStore: (selector: (state: { user: null }) => unknown) =>
    selector({ user: null }),
}));

const { LastOrderView } = await import("./index");

const ORDER = {
  ownerId: "user-1",
  orderId: "order-1",
  orderNumber: 6,
  store: { id: "comp-1", name: "Lanchonete do Bear", phone: "(28) 99999-0000" },
  fulfillmentType: "DELIVERY" as const,
  paymentLabel: "Dinheiro na entrega",
  items: [
    { name: "xTudo", quantity: 2, unitPrice: 20, details: ["Grande", "Bacon"] },
  ],
  deliveryFee: 7.5,
  total: 47.5,
};

afterEach(() => {
  localStorage.clear();
  resetBackendStatusForTests();
});

describe("LastOrderView", () => {
  it("mostra loja, número, itens, pagamento e total sem chamar o back", async () => {
    saveLastOrder(ORDER);
    render(<LastOrderView />);

    expect(await screen.findByText("Lanchonete do Bear")).toBeTruthy();
    expect(screen.getByText("nº 6")).toBeTruthy();
    expect(screen.getByText("2× xTudo")).toBeTruthy();
    expect(screen.getByText("Grande · Bacon")).toBeTruthy();
    expect(screen.getByText("Dinheiro na entrega")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /Ligar para a loja/ }).getAttribute("href"),
    ).toBe("tel:28999990000");
  });

  it("mostra itens, taxa de entrega e total separados", async () => {
    saveLastOrder(ORDER);
    render(<LastOrderView />);

    const feeLabel = await screen.findByText("Taxa de entrega");
    expect(feeLabel.nextElementSibling?.textContent).toMatch(/7,50$/);
    expect(screen.getByText("Itens").nextElementSibling?.textContent).toMatch(
      /40,00$/,
    );
    expect(screen.getByText("Total").nextElementSibling?.textContent).toMatch(
      /47,50$/,
    );
  });

  it("pedido salvo sem a taxa diz que ela não foi informada", async () => {
    const { deliveryFee: _fee, ...withoutFee } = ORDER;
    saveLastOrder(withoutFee);
    render(<LastOrderView />);

    expect(await screen.findByText("não informada")).toBeTruthy();
  });

  it("com o back fora, explica o que fazer", async () => {
    reportBackendResponse(502);
    saveLastOrder(ORDER);
    render(<LastOrderView />);

    expect((await screen.findByRole("status")).textContent).toContain(
      "Mostre esta tela para a loja",
    );
    expect(screen.queryByRole("link", { name: "Acompanhar em Meus pedidos" })).toBeNull();
  });

  it("mostra todos os pedidos recentes, do mais novo para o mais antigo", async () => {
    saveLastOrder({ ...ORDER, orderId: "order-1", orderNumber: 1 }, Date.now() - 60_000);
    saveLastOrder({ ...ORDER, orderId: "order-2", orderNumber: 2 });
    render(<LastOrderView />);

    const numbers = await screen.findAllByText(/^nº \d+$/);
    expect(numbers.map((n) => n.textContent)).toEqual(["nº 2", "nº 1"]);
  });

  it("sem pedido salvo, diz que não há nenhum", async () => {
    render(<LastOrderView />);
    expect(
      await screen.findByText(/Nenhum pedido salvo neste aparelho/),
    ).toBeTruthy();
  });
});
