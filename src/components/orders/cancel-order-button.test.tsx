import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { canCustomerCancelOrder, isPaidOnlineOrder } from "@/lib/order-status";
import { CancelOrderButton } from "./cancel-order-button";

const cancelOrder = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("@/services/api", () => ({ apiService: { orders: { cancelOrder } } }));
vi.mock("sonner", () => ({ toast }));

beforeEach(() => {
  cancelOrder.mockReset();
  toast.success.mockReset();
  toast.error.mockReset();
});

function openDialog(props: Partial<Parameters<typeof CancelOrderButton>[0]> = {}) {
  const onCancelled = vi.fn();
  render(<CancelOrderButton orderId="o1" onCancelled={onCancelled} {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Cancelar pedido" }));
  return { onCancelled, confirm: () => screen.getByRole("button", { name: "Sim, cancelar" }) };
}

describe("Quando o cliente pode cancelar", () => {
  it("só antes de a loja aceitar: ORDERED ou AWAITING_PAYMENT", () => {
    expect(canCustomerCancelOrder({ status: "ORDERED" })).toBe(true);
    expect(canCustomerCancelOrder({ status: "awaiting_payment" })).toBe(true);
    expect(canCustomerCancelOrder({ status: "IN_PRODUCTION" })).toBe(false);
    expect(canCustomerCancelOrder({ status: "CANCELED" })).toBe(false);
  });

  it("pago online só depois de sair de AWAITING_PAYMENT", () => {
    expect(isPaidOnlineOrder({ status: "ORDERED", mercadoPagoOrderId: "mp1" })).toBe(true);
    expect(isPaidOnlineOrder({ status: "AWAITING_PAYMENT", mercadoPagoOrderId: "mp1" })).toBe(false);
    expect(isPaidOnlineOrder({ status: "ORDERED", mercadoPagoOrderId: null })).toBe(false);
  });
});

describe("CancelOrderButton", () => {
  it("exige um motivo antes de confirmar", () => {
    const { confirm } = openDialog();

    expect(screen.getByText("A loja ainda não aceitou, então nada será cobrado.")).toBeInTheDocument();
    expect(confirm()).toBeDisabled();

    fireEvent.click(screen.getByRole("radio", { name: "Outro motivo" }));
    expect(confirm()).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Conte o motivo"), { target: { value: "  " } });
    expect(confirm()).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Conte o motivo"), { target: { value: "Endereço errado" } });
    expect(confirm()).toBeEnabled();
  });

  it("cancela com o motivo escolhido e recarrega o pedido", async () => {
    cancelOrder.mockResolvedValue({ success: true, data: {} });
    const { confirm, onCancelled } = openDialog();

    fireEvent.click(screen.getByRole("radio", { name: "Pedi errado" }));
    fireEvent.click(confirm());

    await waitFor(() => expect(onCancelled).toHaveBeenCalled());
    expect(cancelOrder).toHaveBeenCalledWith("o1", "Pedi errado");
    expect(toast.success).toHaveBeenCalledWith("Pedido cancelado.");
  });

  it("pago online: avisa que o valor volta", async () => {
    cancelOrder.mockResolvedValue({ success: true, data: {} });
    const { confirm } = openDialog({ paidOnline: true });

    expect(screen.getByText(/O valor pago volta para a mesma forma de pagamento/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "Mudei de ideia" }));
    fireEvent.click(confirm());

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "Pedido cancelado. O valor volta para a mesma forma de pagamento.",
      ),
    );
  });

  it("loja já aceitou (400 do back): explica e recarrega", async () => {
    cancelOrder.mockResolvedValue({
      success: false,
      message: "O cliente só pode cancelar pedidos com status ORDERED ou AWAITING_PAYMENT",
    });
    const { confirm, onCancelled } = openDialog();

    fireEvent.click(screen.getByRole("radio", { name: "Está demorando muito" }));
    fireEvent.click(confirm());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "A loja já começou a preparar o pedido. Para cancelar, fale com a loja.",
      ),
    );
    expect(onCancelled).toHaveBeenCalled();
  });

  it("outro erro: mostra a mensagem e mantém a janela aberta", async () => {
    cancelOrder.mockResolvedValue({ success: false, message: "Falha ao estornar" });
    const { confirm, onCancelled } = openDialog();

    fireEvent.click(screen.getByRole("radio", { name: "Pedi errado" }));
    fireEvent.click(confirm());

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Falha ao estornar"));
    expect(onCancelled).not.toHaveBeenCalled();
    expect(screen.getByText("Cancelar este pedido?")).toBeInTheDocument();
    expect(confirm()).toBeEnabled();
  });
});
