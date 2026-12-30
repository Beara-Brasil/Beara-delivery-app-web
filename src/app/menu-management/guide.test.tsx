import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  expectGuideRules,
  expectStepTarget,
  openGuideList,
  stubLayout,
  targetsOf,
  targetsOnPage,
} from "@/components/bili-guide/guide-test-utils";
import { useSetupLocatorStore } from "@/stores/setup-locator-store";

import { menuGuide } from "./guide";
import MenuManagementPage from "./page";

const DISH = {
  id: "p1",
  name: "Pizza de teste",
  description: "Descrição",
  costPrice: 15,
  salePrice: 35,
  isAvailable: true,
  stockQuantity: 10,
  imageURL: [],
  productCategories: [],
};
const FLOUR = {
  id: "i1",
  description: "Farinha",
  category: "OTHERS",
  stockQuantity: 5000,
  unit: "g",
  costPrice: 5,
};

// Referências estáveis (mock com identidade nova a cada render causa laço).
const h = vi.hoisted(() => {
  const empty = { data: [] as unknown[] };
  return {
    menu: {
      products: [] as unknown[],
      allProducts: [] as unknown[],
      categories: [] as unknown[],
      companyId: "comp-1",
      isLoading: false,
      isModalOpen: false,
      editingProduct: null,
      formData: { name: "", description: "", categoryId: "", available: true },
      searchQuery: "",
      selectedCategory: "all",
      duplicatingProductId: null,
      deleteTarget: null,
      activeTab: "details",
      draftVariations: [],
      draftAddOns: [],
    },
    ingredients: { data: [] as unknown[], isLoading: false, isError: false },
    empty,
    mutation: { mutateAsync: vi.fn(), isPending: false },
    confirm: { confirm: vi.fn() },
  };
});
vi.mock("@/hooks/use-menu-management", () => ({
  useMenuManagement: () => h.menu,
}));
vi.mock("@/hooks/use-product-variations", () => ({
  useProductVariations: () => h.empty,
  useCompanyProductVariations: () => h.empty,
}));
vi.mock("@/hooks/use-product-add-ons", () => ({
  useProductAddOns: () => h.empty,
}));
vi.mock("@/hooks/use-ingredients", () => ({
  useIngredients: () => h.ingredients,
  useCreateIngredient: () => h.mutation,
  useUpdateIngredient: () => h.mutation,
  useDeleteIngredient: () => h.mutation,
}));
vi.mock("@/hooks/use-idle-preload", () => ({ useIdlePreload: () => {} }));
vi.mock("@/contexts/confirm-provider", () => ({
  useConfirm: () => h.confirm,
}));
vi.mock("next/image", () => ({ default: () => null }));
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

const show = (products: unknown[]) =>
  Object.assign(h.menu, { products, allProducts: products });
const openIngredients = () =>
  fireEvent.click(screen.getByRole("tab", { name: "Ingredientes" }));

beforeEach(() => {
  show([DISH]);
  h.ingredients.data = [FLOUR];
  stubLayout();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Ajuda do Cardápio", () => {
  it("todo item marcado nas duas abas tem explicação, e o contrário também", () => {
    render(<MenuManagementPage />);
    const dishes = targetsOnPage();
    openIngredients();
    const both = [...new Set([...dishes, ...targetsOnPage()])].sort();
    expect(both).toEqual(targetsOf(menuGuide));
  });

  it("cada aba explica só o que é dela", async () => {
    render(<MenuManagementPage />);
    const names = await openGuideList();
    expect(names).toContain("Duplicar");
    expect(names).not.toContain("Lote");
  });

  it("na aba Ingredientes, os itens de prato saem", async () => {
    render(<MenuManagementPage />);
    openIngredients();
    expect(await openGuideList()).toEqual([
      "Pratos e Ingredientes",
      "Unidade e Saldo em estoque",
      "Custo e Fornecedor",
      "Lote",
      "Validade",
      "Alergênico",
      "Saldo do ingrediente",
    ]);
  });

  it("os campos do prato ficam só na Ajuda da janela dele", async () => {
    render(<MenuManagementPage />);
    expect(await openGuideList()).toEqual([
      "Pratos e Ingredientes",
      "Prévia",
      "Duplicar",
      "Adicionar Prato",
      "Disponível",
      "Editar",
    ]);
  });

  it("loja nova, sem prato: ainda mostra onde começar", async () => {
    show([]);
    render(<MenuManagementPage />);
    const names = await openGuideList();
    expect(names).toContain("Adicionar Prato");
    expect(names).not.toContain("Disponível");
  });

  it("no modo Duplicar, não aponta para os botões escondidos do prato", () => {
    render(<MenuManagementPage />);
    fireEvent.click(screen.getByRole("button", { name: "Duplicar" }));
    expect(targetsOnPage()).not.toContain("editar-prato");
    expect(targetsOnPage()).not.toContain("disponivel");
  });

  it("os textos seguem as regras", () => expectGuideRules(menuGuide));

  it("o passo do cardápio volta de Ingredientes para mostrar o Adicionar Prato", () => {
    render(<MenuManagementPage />);
    openIngredients();
    expect(screen.queryByText("Adicionar Prato")).not.toBeInTheDocument();

    act(() =>
      useSetupLocatorStore.getState().locate({
        id: "menu",
        href: "/menu-management",
        target: "adicionar-prato",
      }),
    );
    expect(expectStepTarget("menu")).toHaveTextContent("Adicionar Prato");
    act(() => useSetupLocatorStore.getState().clear());
  });
});
