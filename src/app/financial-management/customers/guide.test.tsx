import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  expectGuideRules,
  openGuideList,
  stubLayout,
  targetsOf,
  targetsOnPage,
} from "@/components/bili-guide/guide-test-utils";

import { customersGuide } from "./guide";
import CustomersPage from "./page";

const QUERY = vi.hoisted(() => ({
  data: undefined as unknown,
  isLoading: false,
  isFetching: false,
  isError: false,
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

const page = (items: unknown[]) => ({
  items,
  meta: { total: items.length, page: 1, totalPages: 1 },
});

beforeEach(() => {
  QUERY.data = page([
    {
      id: "c1",
      name: "Cliente Teste",
      email: "cliente@exemplo.com",
      status: "active",
      created_at: "2026-10-01T12:00:00.000Z",
    },
  ]);
  stubLayout();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Ajuda de Clientes", () => {
  it("todo item marcado na tela tem explicação, e o contrário também", () => {
    render(<CustomersPage />);
    expect(targetsOnPage()).toEqual(targetsOf(customersGuide));
  });

  it("sem nenhum cliente, Cliente desde sai da lista", async () => {
    QUERY.data = page([]);
    render(<CustomersPage />);
    expect(await openGuideList()).toEqual([
      "Total de clientes",
      "Busca",
      "Ativo e Inativo",
    ]);
  });

  it("os textos seguem as regras", () => expectGuideRules(customersGuide));
});
