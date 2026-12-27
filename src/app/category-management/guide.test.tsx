import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  expectGuideRules,
  openGuideList,
  stubLayout,
  targetsOf,
  targetsOnPage,
} from "@/components/bili-guide/guide-test-utils";

import { categoriesGuide } from "./guide";
import CategoryManagementPage from "./page";

const PIZZAS = { id: "c1", name: "Pizzas", description: "" };
const DOCES = { id: "c2", name: "Doces da casa", description: "" };

// Referências estáveis (mock com identidade nova a cada render causa laço).
const h = vi.hoisted(() => ({
  hook: {
    categories: [] as unknown[],
    allCategories: [] as unknown[],
    orderedCategories: [] as unknown[],
    isLoading: false,
    isModalOpen: false,
    editingCategory: null,
    deleteTarget: null,
    formData: { name: "", description: "" },
    searchQuery: "",
    canDelete: true,
    canReorder: true,
    categoryStatusMap: {} as Record<string, unknown>,
    hasCategoryProductData: true,
    togglingCategoryId: null,
    isSearching: false,
    isReorderDirty: false,
    isSavingOrder: false,
  },
  products: { data: [] },
}));
vi.mock("@/hooks/use-category-management", () => ({
  useCategoryManagement: () => h.hook,
}));
vi.mock("@/hooks/use-products", () => ({
  useCompanyProducts: () => h.products,
}));
vi.mock("@/hooks/use-idle-preload", () => ({ useIdlePreload: () => {} }));
vi.mock("@/components/protected-route", () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock("@/components/role-badge", () => ({ RoleBadge: () => null }));
vi.mock("@/components/sidebar-menu-management", () => ({ default: () => null }));
vi.mock("@/components/notifications/notification-bell", () => ({
  NotificationBell: () => null,
}));
vi.mock("@/components/store-setup-notice", () => ({
  StoreSetupNotice: () => null,
}));

const show = (categories: unknown[]) =>
  Object.assign(h.hook, {
    categories,
    allCategories: categories,
    orderedCategories: categories,
  });

beforeEach(() => {
  show([PIZZAS, DOCES]);
  Object.assign(h.hook, {
    canDelete: true,
    canReorder: true,
    categoryStatusMap: { c1: { count: 3, active: true } },
  });
  stubLayout();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Ajuda de Categorias", () => {
  it("todo item marcado na tela tem explicação, e o contrário também", () => {
    render(<CategoryManagementPage />);
    expect(screen.getAllByText("Sem itens").length).toBeGreaterThan(0);
    expect(targetsOnPage()).toEqual(targetsOf(categoriesGuide));
  });

  it("quem não pode ordenar nem remover não vê esses itens na ajuda", async () => {
    Object.assign(h.hook, { canDelete: false, canReorder: false });
    render(<CategoryManagementPage />);
    const names = await openGuideList();
    expect(names).not.toContain("Ordenar");
    expect(names).not.toContain("Remover");
  });

  it("loja sem categoria: explica o que é, como ordenar e a prévia", async () => {
    show([]);
    render(<CategoryManagementPage />);
    expect(await openGuideList()).toEqual([
      "Categoria",
      "Ordenar",
      "Prévia no app",
    ]);
  });

  it("os textos seguem as regras", () => expectGuideRules(categoriesGuide));
});
