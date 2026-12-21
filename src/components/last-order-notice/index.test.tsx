import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  reportBackendResponse,
  resetBackendStatusForTests,
} from "@/lib/backend-status";
import { saveLastOrder } from "@/lib/last-order";

let pathname = "/";
let viewerId: string | null = "user-1";

vi.mock("next/navigation", () => ({ usePathname: () => pathname }));
vi.mock("@/stores/auth-store", () => ({
  useAuthStore: (selector: (state: { user: { id: string } | null }) => unknown) =>
    selector({ user: viewerId ? { id: viewerId } : null }),
}));

const { LastOrderNotice } = await import("./index");

const ORDER = {
  ownerId: "user-1",
  orderId: "order-1",
  orderNumber: 6,
  store: { id: "comp-1", name: "Lanchonete do Bear", phone: null },
  fulfillmentType: "DELIVERY" as const,
  paymentLabel: "Pix na entrega",
  items: [{ name: "xTudo", quantity: 1, unitPrice: 35.9, details: [] }],
  total: 35.9,
};

beforeEach(() => {
  pathname = "/";
  viewerId = "user-1";
});

afterEach(() => {
  localStorage.clear();
  resetBackendStatusForTests();
});

describe("LastOrderNotice", () => {
  it("com o back no ar, não aparece", () => {
    saveLastOrder(ORDER);
    render(<LastOrderNotice />);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("quando o back cai e há pedido salvo, leva à página do último pedido", () => {
    saveLastOrder(ORDER);
    render(<LastOrderNotice />);

    act(() => reportBackendResponse(502));

    expect(screen.getByRole("status").textContent).toContain(
      "Lanchonete do Bear",
    );
    expect(
      screen.getByRole("link", { name: "Ver meu pedido" }).getAttribute("href"),
    ).toBe("/last-order");
  });

  it("com mais de um pedido, fala de todos", () => {
    saveLastOrder({ ...ORDER, orderId: "order-1" }, Date.now() - 60_000);
    saveLastOrder({ ...ORDER, orderId: "order-2" });
    render(<LastOrderNotice />);

    act(() => reportBackendResponse(502));

    expect(screen.getByRole("status").textContent).toContain(
      "Seus 2 pedidos recentes",
    );
    expect(screen.getByRole("link", { name: "Ver meus pedidos" })).toBeTruthy();
  });

  it("sem pedido salvo, não aparece mesmo com o back fora", () => {
    render(<LastOrderNotice />);
    act(() => reportBackendResponse(503));
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("não aparece na própria página do último pedido", () => {
    pathname = "/last-order";
    saveLastOrder(ORDER);
    render(<LastOrderNotice />);
    act(() => reportBackendResponse(504));
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("não mostra o pedido de outra conta", () => {
    viewerId = "user-2";
    saveLastOrder(ORDER);
    render(<LastOrderNotice />);
    act(() => reportBackendResponse(502));
    expect(screen.queryByRole("status")).toBeNull();
  });
});
