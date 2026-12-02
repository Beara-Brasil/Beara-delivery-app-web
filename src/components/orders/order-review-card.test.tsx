import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const review = vi.hoisted(() => ({
  myReview: null as null | { id: string; rating: number; comment?: string | null },
  isLoading: false,
  submit: vi.fn(),
  isSubmitting: false,
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("@/hooks/use-order-review", () => ({ useOrderReview: () => review }));
vi.mock("sonner", () => ({ toast }));

const { OrderReviewCard } = await import("./order-review-card");

function renderCard() {
  render(<OrderReviewCard orderId="o1" companyId="c1" userId="u1" storeName="Bear Burger" />);
}

beforeEach(() => {
  review.myReview = null;
  review.submit.mockReset().mockResolvedValue({});
  toast.success.mockClear();
  toast.error.mockClear();
});

describe("OrderReviewCard", () => {
  it("só envia depois de escolher a nota, com o comentário", async () => {
    const user = userEvent.setup();
    renderCard();

    const send = screen.getByRole("button", { name: "Enviar avaliação" });
    expect(send).toBeDisabled();

    await user.click(screen.getByRole("radio", { name: "4 estrelas" }));
    expect(screen.getByText("Bom")).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Comentário/), "Chegou quente");
    await user.click(send);

    expect(review.submit).toHaveBeenCalledWith({ rating: 4, comment: "Chegou quente" });
    expect(toast.success).toHaveBeenCalledWith("Obrigado pela avaliação!");
  });

  it("erro do back aparece para o cliente", async () => {
    const user = userEvent.setup();
    review.submit.mockRejectedValue(
      new Error("O comentário contém palavras inadequadas. Por favor, revise o texto."),
    );
    renderCard();

    await user.click(screen.getByRole("radio", { name: "5 estrelas" }));
    await user.click(screen.getByRole("button", { name: "Enviar avaliação" }));

    expect(toast.error).toHaveBeenCalledWith(
      "O comentário contém palavras inadequadas. Por favor, revise o texto.",
    );
  });

  it("quem já avaliou a loja vê a avaliação e pode editar (o back guarda uma por loja)", async () => {
    const user = userEvent.setup();
    review.myReview = { id: "r1", rating: 3, comment: "Demorou" };
    renderCard();

    expect(screen.getByRole("img", { name: "3 de 5 estrelas" })).toBeInTheDocument();
    expect(screen.getByText("“Demorou”")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Editar avaliação/ }));
    expect(screen.getByText(/A nova nota substitui a anterior/)).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "3 estrelas" })).toHaveAttribute("aria-checked", "true");

    await user.click(screen.getByRole("radio", { name: "5 estrelas" }));
    await user.click(screen.getByRole("button", { name: "Atualizar avaliação" }));
    expect(review.submit).toHaveBeenCalledWith({ rating: 5, comment: "Demorou" });
  });
});
