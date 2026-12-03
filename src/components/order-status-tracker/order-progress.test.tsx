import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ORDER_STEPS } from "@/lib/order-status";
import { OrderProgress } from "./order-progress";

function renderProgress(step: number, estimatedTime: string | null = "30-40 min") {
  render(
    <OrderProgress
      steps={ORDER_STEPS}
      step={step}
      title="Em preparo"
      description="Seu pedido está sendo preparado na cozinha."
      estimatedTime={estimatedTime}
    />,
  );
}

describe("OrderProgress", () => {
  it("marca a etapa atual e as concluídas", () => {
    renderProgress(1);

    const bar = screen.getByRole("progressbar", { name: "Andamento do pedido" });
    expect(bar).toHaveAttribute("aria-valuenow", "2");
    expect(bar).toHaveAttribute("aria-valuetext", "Em preparo, etapa 2 de 4");

    const items = screen.getAllByRole("listitem");
    expect(items[1]).toHaveAttribute("aria-current", "step");
    expect(items[0]).toHaveTextContent("Confirmado (concluída)");
    expect(items[2]).not.toHaveAttribute("aria-current");
  });

  it("mostra título, descrição e tempo estimado", () => {
    renderProgress(1);

    expect(screen.getByText("Seu pedido está sendo preparado na cozinha.")).toBeInTheDocument();
    expect(screen.getByText("Tempo estimado: 30-40 min")).toBeInTheDocument();
  });

  it("pedido entregue: todas concluídas e sem tempo estimado", () => {
    renderProgress(3);

    const items = screen.getAllByRole("listitem");
    expect(items.every((item) => !item.hasAttribute("aria-current"))).toBe(true);
    expect(items[3]).toHaveTextContent("Entregue (concluída)");
    expect(screen.queryByText(/Tempo estimado/)).not.toBeInTheDocument();
  });
});
