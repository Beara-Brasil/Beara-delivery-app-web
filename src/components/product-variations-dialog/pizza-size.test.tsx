import type { Ingredient, ProductVariation } from "@/services/api";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

// Referência estável lida pelo mock a cada render.
let flavorOptionsQuery: { data: unknown; isLoading: boolean } = {
  data: undefined,
  isLoading: false,
};
vi.mock("@/hooks/use-product-flavor-options", () => ({
  useProductFlavorOptions: () => flavorOptionsQuery,
}));

const { PizzaSizeOptions } = await import("./pizza-size-options");
const { FlavorCombinationStatus } = await import("./flavor-combination-status");

const ingredient = (overrides: Partial<Ingredient>): Ingredient =>
  ({
    id: "ing-1",
    description: "Massa de pizza grande",
    unit: "un",
    stockQuantity: 10,
    ...overrides,
  }) as Ingredient;

describe("PizzaSizeOptions", () => {
  const values = { maxFlavors: "1", recipeFactor: "1", doughIngredientId: "", doughQuantity: "" };

  it("botões de sabores e de receita mudam os campos enviados", async () => {
    const onChange = vi.fn();
    render(
      <PizzaSizeOptions sizeName="Grande" values={values} ingredients={[]} onChange={onChange} />,
    );

    await userEvent.click(screen.getByRole("button", { name: /Até 3 sabores/ }));
    expect(onChange).toHaveBeenCalledWith({ maxFlavors: "3" });

    await userEvent.click(screen.getByRole("button", { name: /Metade/ }));
    expect(onChange).toHaveBeenCalledWith({ recipeFactor: "0.5" });
  });

  it("explica com quem combina quando aceita mais de 1 sabor", () => {
    render(
      <PizzaSizeOptions
        sizeName="Grande"
        values={{ ...values, maxFlavors: "2" }}
        ingredients={[]}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByText(/tamanho chamado "Grande"/)).toBeInTheDocument();
    expect(screen.getByText(/½ \+ ½ baixa metade da receita de cada sabor/)).toBeInTheDocument();
  });

  it("avisa quando a massa escolhida está em gramas", () => {
    render(
      <PizzaSizeOptions
        sizeName="Grande"
        values={{ ...values, doughIngredientId: "frango" }}
        ingredients={[ingredient({ id: "frango", description: "Frango", unit: "g" })]}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByText(/"Frango" é contado em g/)).toBeInTheDocument();
  });
});

describe("FlavorCombinationStatus", () => {
  const variation = { id: "var-1", name: "Pequena", maxFlavors: 2 } as ProductVariation;

  it("dá a dica quando não há outra pizza para combinar", () => {
    flavorOptionsQuery = {
      data: { flavors: [{ productId: "p1", name: "Pizza 4 queijos" }] },
      isLoading: false,
    };
    render(<FlavorCombinationStatus productId="p1" variation={variation} categoryName="Combos" />);
    expect(
      screen.getByText(/cadastre outra pizza com o tamanho "Pequena" na categoria "Combos"/),
    ).toBeInTheDocument();
  });

  it("lista os sabores que combinam", () => {
    flavorOptionsQuery = {
      data: {
        flavors: [
          { productId: "p1", name: "Pizza Calabresa" },
          { productId: "p2", name: "Pizza Mussarela" },
          { productId: "p3", name: "Pizza Margherita" },
        ],
      },
      isLoading: false,
    };
    render(<FlavorCombinationStatus productId="p1" variation={variation} />);
    expect(screen.getByText("Combina com Mussarela e Margherita")).toBeInTheDocument();
  });

  it("não mostra nada para tamanho só inteira", () => {
    const { container } = render(
      <FlavorCombinationStatus
        productId="p1"
        variation={{ ...variation, maxFlavors: 1 }}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
