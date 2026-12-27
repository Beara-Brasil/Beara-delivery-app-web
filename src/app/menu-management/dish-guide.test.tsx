import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  expectGuideRules,
  stubLayout,
  targetsOf,
} from "@/components/bili-guide/guide-test-utils";

import { dishGuide } from "./dish-guide";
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
const PIZZA = { id: "c1", name: "Pizzas" };

// Referências estáveis (mock com identidade nova a cada render causa laço).
const h = vi.hoisted(() => {
  const empty = { data: [] as unknown[], isSuccess: true, isFetching: false };
  return {
    menu: {
      products: [] as unknown[],
      allProducts: [] as unknown[],
      categories: [] as unknown[],
      companyId: "comp-1",
      isLoading: false,
      isModalOpen: true,
      editingProduct: null as unknown,
      formData: {
        name: "",
        description: "",
        categoryId: "",
        salePrice: 35,
        available: true,
      },
      searchQuery: "",
      selectedCategory: "all",
      duplicatingProductId: null,
      deleteTarget: null,
      activeTab: "details",
      draftVariations: [],
      draftAddOns: [],
    },
    empty,
    suggestions: [] as unknown[],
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
  useCreateProductVariation: () => h.mutation,
  useUpdateProductVariation: () => h.mutation,
  useDeleteProductVariation: () => h.mutation,
}));
vi.mock("@/hooks/use-product-add-ons", () => ({
  useProductAddOns: () => h.empty,
  useCreateProductAddOn: () => h.mutation,
  useUpdateProductAddOn: () => h.mutation,
  useDeleteProductAddOn: () => h.mutation,
}));
vi.mock("@/hooks/use-ingredients", () => ({
  useIngredients: () => h.empty,
  useProductRecipe: () => ({ data: undefined, isLoading: false }),
  useSaveProductRecipe: () => h.mutation,
  useCreateIngredient: () => h.mutation,
  useUpdateIngredient: () => h.mutation,
  useDeleteIngredient: () => h.mutation,
}));
vi.mock("@/lib/size-suggestions", async (original) => ({
  ...(await original<typeof import("@/lib/size-suggestions")>()),
  buildSizeSuggestions: () => h.suggestions,
}));
vi.mock("@/hooks/use-idle-preload", () => ({ useIdlePreload: () => {} }));
vi.mock("@/contexts/confirm-provider", () => ({
  useConfirm: () => h.confirm,
}));
vi.mock("next/image", () => ({ default: () => null }));
vi.mock("@/components/protected-route", () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock("@/components/admin-page-layout", () => ({
  AdminPageLayout: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

type Tab = "details" | "variations" | "addons";
function open(tab: Tab, { editing = false, pizza = false } = {}) {
  Object.assign(h.menu, {
    activeTab: tab,
    editingProduct: editing ? DISH : null,
    categories: pizza ? [PIZZA] : [],
    formData: { ...h.menu.formData, categoryId: pizza ? PIZZA.id : "" },
  });
  h.suggestions = pizza
    ? [{ name: "Grande", maxFlavors: 2, recipeFactor: 1, productNames: ["A"] }]
    : [];
  return render(<MenuManagementPage />);
}

/** Os `data-guide` da janela do prato, sem os da tela que está embaixo. */
const targetsInWindow = () =>
  Array.from(
    screen
      .getByRole("dialog")
      .querySelectorAll<HTMLElement>("[data-guide]"),
  ).map((element) => element.dataset.guide ?? "");

async function openHelpList() {
  fireEvent.click(screen.getByRole("button", { name: "Ajuda sobre o prato" }));
  const help = await screen.findByRole("dialog", { name: /Bili/ });
  fireEvent.click(within(help).getByRole("button", { name: "Ver lista" }));
  return within(screen.getByRole("dialog", { name: /entender/ }))
    .getAllByRole("listitem")
    .map((item) => item.textContent);
}

beforeEach(() => stubLayout());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Ajuda da janela do prato", () => {
  it("todo campo marcado tem explicação, e o contrário também", () => {
    const found = new Set<string>();
    const visits: [Tab, { editing?: boolean; pizza?: boolean }][] = [
      ["details", { editing: true }],
      ["variations", {}],
      ["variations", { pizza: true }],
      ["addons", {}],
    ];
    for (const [tab, options] of visits) {
      const view = open(tab, options);
      targetsInWindow().forEach((name) => found.add(name));
      view.unmount();
    }
    expect([...found].sort()).toEqual(targetsOf(dishGuide));
  });

  it("prato novo, aba Dados: sem a receita, que só aparece depois de criado", async () => {
    open("details");
    expect(await openHelpList()).toEqual([
      "Dados, Tamanhos e Complementos",
      "Fotos do Prato",
      "Categoria",
      "Descrição",
      "Custo",
      "Venda",
      "Qtd. Estoque",
      "Disponível para venda",
      "Criar ou Atualizar Prato",
    ]);
  });

  it("prato já criado: explica a receita", async () => {
    open("details", { editing: true });
    expect(await openHelpList()).toContain("Receita e baixa de ingredientes");
  });

  it("aba Tamanhos: sabores e massa só entram com o bloco de pizza aberto", async () => {
    const view = open("variations");
    let names = await openHelpList();
    expect(names).toContain("É pizza?");
    expect(names).not.toContain("Sabores por pizza");
    expect(names).not.toContain("Custo");
    view.unmount();

    open("variations", { pizza: true });
    names = await openHelpList();
    expect(names).not.toContain("É pizza?");
    expect(names).toEqual(
      expect.arrayContaining(["Sabores por pizza", "Baixar massa do estoque"]),
    );
  });

  it("aba Complementos: explica só o que é dela e o botão de salvar", async () => {
    open("addons");
    expect(await openHelpList()).toEqual([
      "Dados, Tamanhos e Complementos",
      "Nome e Preço extra",
      "Disponível",
      "Adicionar complemento",
      "Criar ou Atualizar Prato",
    ]);
  });

  it("os textos seguem as regras", () => expectGuideRules(dishGuide));
});
