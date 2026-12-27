import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  expectGuideRules,
  openGuideList,
  stubLayout,
  targetsOf,
  targetsOnPage,
} from "@/components/bili-guide/guide-test-utils";
import type { Payment } from "@/services/api";

import { financeGuide } from "./guide";

const PENDING = {
  id: "pay-1",
  orderId: "order-aaaaaaaa",
  customerId: "cus-1",
  amount: 35.9,
  paymentMethod: "DEBIT_CARD",
  paymentTiming: "ON_FULFILLMENT",
  status: "PENDING",
} as Payment;
const COMPLETED = { ...PENDING, id: "pay-2", status: "COMPLETED" } as Payment;
const FAILED = { ...PENDING, id: "pay-3", status: "FAILED" } as Payment;

// Referências estáveis (mock com identidade nova a cada render causa laço).
const HOOK = {
  payments: [] as Payment[],
  paymentsMeta: null,
  isLoading: false,
  fetchPaymentsByFilters: vi.fn(),
  getPaymentMethodLabel: (method: string) => method,
  getPaymentStatusLabel: (status: string) => status,
  isPending: (p: Payment) => p.status === "PENDING",
  isCompleted: (p: Payment) => p.status === "COMPLETED",
  isFailed: (p: Payment) => p.status === "FAILED",
};
const AUTH = { user: { role: "manager" } };

vi.mock("@/hooks/use-payment", () => ({ usePayment: () => HOOK }));
vi.mock("@/stores", () => ({
  useAuthStore: (selector: (state: typeof AUTH) => unknown) => selector(AUTH),
}));
vi.mock("@/components/role-badge", () => ({ RoleBadge: () => null }));
vi.mock("@/components/sidebar-menu-management", () => ({ default: () => null }));
vi.mock("@/components/notifications/notification-bell", () => ({
  NotificationBell: () => null,
}));
vi.mock("@/components/store-setup-notice", () => ({
  StoreSetupNotice: () => null,
}));

const { default: FinancePage } = await import("./page");

beforeEach(() => {
  AUTH.user.role = "manager";
  HOOK.payments = [FAILED, PENDING, COMPLETED];
  stubLayout();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Ajuda de Pagamentos", () => {
  it("todo item marcado na tela tem explicação, e o contrário também", () => {
    render(<FinancePage />);
    expect(targetsOnPage()).toEqual(targetsOf(financeGuide));
  });

  it("o perfil financeiro não troca a forma, então Alterar sai da lista", async () => {
    AUTH.user.role = "financial";
    render(<FinancePage />);
    const names = await openGuideList();
    expect(names).not.toContain("Alterar");
    expect(names).toContain("Confirmar");
  });

  it("sem nenhum pagamento, explica só o total", async () => {
    HOOK.payments = [];
    render(<FinancePage />);
    expect(await openGuideList()).toEqual(["Total em pagamentos"]);
  });

  it("Pendente aponta para o pagamento pendente, e Reprocessar fica sem texto", () => {
    HOOK.payments = [FAILED, COMPLETED];
    render(<FinancePage />);
    expect(targetsOnPage()).not.toContain("pendente");
    expect(targetsOnPage()).not.toContain("confirmar");
  });

  it("os textos seguem as regras", () => expectGuideRules(financeGuide));
});
