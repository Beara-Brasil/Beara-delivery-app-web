import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  expectGuideRules,
  openGuideList,
  stubLayout,
  targetsOf,
  targetsOnPage,
} from "@/components/bili-guide/guide-test-utils";

import { ordersGuide } from "./guide";
import OrdersPage from "./page";

const QUERY = vi.hoisted(() => ({
  data: [],
  isSuccess: false,
  isLoading: false,
  isFetching: false,
  refetch: vi.fn(),
}));
vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<typeof import("@tanstack/react-query")>()),
  useQuery: () => QUERY,
}));
vi.mock("@/components/role-badge", () => ({ RoleBadge: () => null }));
vi.mock("@/components/sidebar-menu-management", () => ({ default: () => null }));
vi.mock("@/components/notifications/notification-bell", () => ({
  NotificationBell: () => null,
}));
vi.mock("@/components/store-setup-notice", () => ({
  StoreSetupNotice: () => null,
}));

beforeEach(stubLayout);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Ajuda de Pedidos", () => {
  it("todo item marcado na tela tem explicação, e o contrário também", () => {
    render(<OrdersPage />);
    expect(targetsOnPage()).toEqual(targetsOf(ordersGuide));
  });

  it("explica as etapas mesmo sem nenhum pedido na lista", async () => {
    render(<OrdersPage />);
    expect(await openGuideList()).toEqual(
      ordersGuide.items.map((item) => item.title),
    );
  });

  it("os textos seguem as regras", () => expectGuideRules(ordersGuide));
});
