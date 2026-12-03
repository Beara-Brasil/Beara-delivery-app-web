import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const pickup = vi.hoisted(() => ({
  canConfirm: true,
  confirm: vi.fn(),
  isConfirming: false,
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("@/hooks/use-confirm-pickup", () => ({ useConfirmPickup: () => pickup }));
vi.mock("sonner", () => ({ toast }));

const { ConfirmPickupButton } = await import("./confirm-pickup-button");

beforeEach(() => {
  pickup.canConfirm = true;
  pickup.confirm.mockReset().mockResolvedValue({});
  toast.success.mockClear();
  toast.error.mockClear();
});

describe("ConfirmPickupButton", () => {
  it("só aparece com a retirada pronta no back", () => {
    pickup.canConfirm = false;
    render(<ConfirmPickupButton orderId="o1" onConfirmed={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /Já retirei/ })).toBeNull();
  });

  it("pede confirmação antes de concluir e atualiza a tela", async () => {
    const user = userEvent.setup();
    const onConfirmed = vi.fn();
    render(<ConfirmPickupButton orderId="o1" onConfirmed={onConfirmed} />);

    await user.click(screen.getByRole("button", { name: /Já retirei/ }));
    expect(screen.getByText("Confirmar a retirada?")).toBeInTheDocument();
    expect(pickup.confirm).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: /Sim, já retirei/ }));
    expect(pickup.confirm).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("Retirada confirmada. Bom apetite!");
    expect(onConfirmed).toHaveBeenCalled();
  });

  it("'Ainda não' fecha sem concluir", async () => {
    const user = userEvent.setup();
    render(<ConfirmPickupButton orderId="o1" onConfirmed={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: /Já retirei/ }));
    await user.click(screen.getByRole("button", { name: "Ainda não" }));
    expect(pickup.confirm).not.toHaveBeenCalled();
  });

  it("erro do back aparece para o cliente", async () => {
    const user = userEvent.setup();
    pickup.confirm.mockRejectedValue(
      new Error("Apenas o cliente dono do pedido pode confirmar a retirada."),
    );
    render(<ConfirmPickupButton orderId="o1" onConfirmed={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: /Já retirei/ }));
    await user.click(screen.getByRole("button", { name: /Sim, já retirei/ }));
    expect(toast.error).toHaveBeenCalledWith(
      "Apenas o cliente dono do pedido pode confirmar a retirada.",
    );
  });
});
