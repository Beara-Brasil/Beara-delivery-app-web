import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  expectGuideRules,
  openGuideList,
  stubLayout,
  targetsOf,
  targetsOnPage,
} from "@/components/bili-guide/guide-test-utils";

import { dashboardGuide } from "./guide";
import FinancialDashboardPage from "./page";

// Referência estável (mock com identidade nova a cada render causa laço).
const h = vi.hoisted(() => ({
  dashboard: {
    period: "today",
    setPeriod: vi.fn(),
    customRange: { from: "", to: "" },
    setCustomRange: vi.fn(),
    refetch: vi.fn(),
    isFetching: false,
    isLoading: false,
    isError: false,
    isEmpty: false,
    error: null,
    hasAttention: true,
    attentionLoading: false,
    attention: {
      hasPendingPayments: true,
      pendingPayments: { count: 2, amount: 50, partialAmount: false },
      isRegisterOpen: false,
      register: null,
      availableBalance: null,
      openForHours: null,
      isLongShift: false,
    },
    result: {
      margin: 0.4,
      marginChange: null,
      revenue: 100,
      revenueChange: 0.1,
      expenses: 60,
      expensesChange: null,
      averageTicket: 50,
      averageTicketChange: null,
      orders: 2,
    },
    leaks: {
      cancellation: { rate: 0.1, count: 1 },
      stuckRevenue: 10,
      expenses: [],
    },
    trends: { revenueByDay: [], topProducts: [], stockCost: 0 },
  },
}));

vi.mock("@/hooks/use-financial-dashboard", () => ({
  useFinancialDashboard: () => h.dashboard,
}));
vi.mock("@/components/role-badge", () => ({ RoleBadge: () => null }));
vi.mock("@/components/sidebar-menu-management", () => ({ default: () => null }));
vi.mock("@/components/notifications/notification-bell", () => ({
  NotificationBell: () => null,
}));
vi.mock("@/components/store-setup-notice", () => ({
  StoreSetupNotice: () => null,
}));

beforeEach(() => {
  Object.assign(h.dashboard, {
    isEmpty: false,
    isLoading: false,
    hasAttention: true,
  });
  stubLayout();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Ajuda do Dashboard", () => {
  it("todo item marcado na tela tem explicação, e o contrário também", () => {
    render(<FinancialDashboardPage />);
    expect(targetsOnPage()).toEqual(targetsOf(dashboardGuide));
  });

  it("período sem movimento e sem pendência: explica só o que sobrou", async () => {
    Object.assign(h.dashboard, { isEmpty: true, hasAttention: false });
    render(<FinancialDashboardPage />);
    expect(await openGuideList()).toEqual(["Período"]);
  });

  it("não explica Ticket médio nem Capital em estoque", () => {
    const titles = dashboardGuide.items.map((item) => item.title);
    expect(titles).not.toContain("Ticket médio");
    expect(titles).not.toContain("Capital em estoque");
  });

  it("os textos seguem as regras", () => expectGuideRules(dashboardGuide));
});
