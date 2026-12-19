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

  it("com o back fora, explica o que fazer", async () => {
    reportBackendResponse(502);
    saveLastOrder(ORDER);
    render(<LastOrderView />);

    expect((await screen.findByRole("status")).textContent).toContain(
      "Mostre esta tela para a loja",
    );
    expect(screen.queryByRole("link", { name: "Acompanhar em Meus pedidos" })).toBeNull();
  });

  it("sem pedido salvo, diz que não há nenhum", async () => {
    render(<LastOrderView />);
    expect(
      await screen.findByText(/Nenhum pedido salvo neste aparelho/),
    ).toBeTruthy();
  });
});
