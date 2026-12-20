import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  reportBackendResponse,
  resetBackendStatusForTests,
} from "@/lib/backend-status";
import { saveTeamOrders } from "@/lib/team-offline-orders";

type FakeUser = { role: string; companyId?: string } | null;

let pathname = "/";
let user: FakeUser = { role: "cook", companyId: "comp-1" };

vi.mock("next/navigation", () => ({ usePathname: () => pathname }));
vi.mock("@/stores/auth-store", () => ({
  useAuthStore: (
    selector: (state: { user: FakeUser; isAuthenticated: boolean }) => unknown,
  ) => selector({ user, isAuthenticated: user !== null }),
}));

const { TeamOrdersNotice } = await import("./index");

// Dados inventados.
const ORDER = {
  id: "order-1",
  orderNumber: 6,
  status: "ORDERED",
  created_at: "2026-12-20T17:30:00.000Z",
  fulfillmentType: "PICKUP",
  totalValue: 35.9,
  orderedItems: [{ productId: "prod-1", quantity: 1, unitPrice: 35.9, product: { name: "xTudo" } }],
  payments: [{ status: "PENDING", paymentMethod: "PIX" }],
};

function saveOne() {
  saveTeamOrders({ companyId: "comp-1", source: "kitchen", orders: [ORDER] });
}

beforeEach(() => {
  pathname = "/kitchen";
  user = { role: "cook", companyId: "comp-1" };
});

afterEach(() => {
  localStorage.clear();
  resetBackendStatusForTests();
});

describe("TeamOrdersNotice", () => {
  it("com o back no ar, não aparece", () => {
    saveOne();
    render(<TeamOrdersNotice />);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("quando o back cai, avisa que o servidor caiu e leva aos pedidos salvos", () => {
    saveOne();
    render(<TeamOrdersNotice />);

    act(() => reportBackendResponse(502));

    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("O servidor do Beara caiu");
    expect(alert.textContent).toContain("1 pedido em aberto está salvo");
    expect(alert.textContent).toContain("o endereço e o telefone do cliente não ficam salvos");
    expect(
      screen.getByRole("link", { name: "Ver pedidos salvos" }).getAttribute("href"),
    ).toBe("/saved-orders");
  });

  it("aparece com a equipe deslogada (o boot desloga quando o back cai)", () => {
    saveOne();
    user = null;
    pathname = "/";
    render(<TeamOrdersNotice />);

    act(() => reportBackendResponse(503));

    expect(screen.getByRole("alert")).toBeTruthy();
  });

  it("não aparece para conta de cliente", () => {
    saveOne();
    user = { role: "client" };
    render(<TeamOrdersNotice />);

    act(() => reportBackendResponse(502));

    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("não aparece na própria página dos pedidos salvos", () => {
    saveOne();
    pathname = "/saved-orders";
    render(<TeamOrdersNotice />);

    act(() => reportBackendResponse(502));

    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("sem cópia no aparelho, não aparece", () => {
    render(<TeamOrdersNotice />);

    act(() => reportBackendResponse(502));

    expect(screen.queryByRole("alert")).toBeNull();
  });
});
