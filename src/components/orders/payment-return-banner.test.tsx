import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PaymentReturnBanner, readPaymentReturn } from "./payment-return-banner";

// Referências estáveis: criadas uma vez, só limpas entre os testes.
const navigation = vi.hoisted(() => ({
  params: new URLSearchParams(),
  replace: vi.fn(),
}));
const checkout = vi.hoisted(() => vi.fn());
// Situação no Mercado Pago (GET /payment/checkout/:id/status); sem dado = back antigo.
const checkoutStatus = vi.hoisted(() => ({
  data: undefined as undefined | { state: string; canPay: boolean },
  calls: [] as Array<[string | undefined, boolean]>,
}));
const toastError = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useSearchParams: () => navigation.params,
  useRouter: () => ({ replace: navigation.replace }),
  usePathname: () => "/orders",
}));
vi.mock("@/services/api", () => ({ apiService: { payments: { checkout } } }));
vi.mock("@/hooks/use-checkout-status", () => ({
  useCheckoutStatus: (orderId: string | undefined, enabled: boolean) => {
    checkoutStatus.calls.push([orderId, enabled]);
    return { data: enabled ? checkoutStatus.data : undefined };
  },
}));
vi.mock("sonner", () => ({ toast: { error: toastError } }));

function renderBanner(query: string, status: string | null, onRefresh = vi.fn()) {
  navigation.params = new URLSearchParams(query);
  render(<PaymentReturnBanner findOrderStatus={() => status} onRefresh={onRefresh} />);
  return { onRefresh };
}

const originalLocation = window.location;
const assign = vi.fn();

beforeEach(() => {
  checkoutStatus.data = undefined;
  checkoutStatus.calls = [];
  navigation.replace.mockReset();
  checkout.mockReset();
  toastError.mockReset();
  assign.mockReset();
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { ...originalLocation, assign },
  });
});

afterEach(() => {
  vi.useRealTimers();
  Object.defineProperty(window, "location", { configurable: true, value: originalLocation });
});

describe("readPaymentReturn", () => {
  it("só reconhece orderId com resultado válido", () => {
    expect(readPaymentReturn(new URLSearchParams("orderId=o1&payment=success"))).toEqual({
      orderId: "o1",
      result: "success",
    });
    expect(readPaymentReturn(new URLSearchParams("orderId=o1&payment=outro"))).toBeNull();
    expect(readPaymentReturn(new URLSearchParams("payment=success"))).toBeNull();
    expect(readPaymentReturn(new URLSearchParams(""))).toBeNull();
  });
});

describe("PaymentReturnBanner (ML-01)", () => {
  it("sem parâmetros não mostra nada", () => {
    renderBanner("", null);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("aprovado e já confirmado: avisa que foi para a loja", () => {
    renderBanner("orderId=o1&payment=success", "IN_PRODUCTION");

    expect(screen.getByText("Pagamento aprovado!")).toBeInTheDocument();
    expect(screen.getByText("Seu pedido foi enviado para a loja.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /pagar/i })).not.toBeInTheDocument();
  });

  it("aprovado mas o webhook ainda não chegou: avisa e atualiza a lista sozinho", () => {
    vi.useFakeTimers();
    const { onRefresh } = renderBanner("orderId=o1&payment=success", "AWAITING_PAYMENT");

    expect(screen.getByText("Confirmando pagamento")).toBeInTheDocument();
    expect(screen.queryByText("Pagamento aprovado!")).not.toBeInTheDocument();
    expect(screen.getByText(/Estamos esperando a confirmação do Mercado Pago/)).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(onRefresh).toHaveBeenCalledTimes(2);

    // Para depois de 1 minuto.
    act(() => {
      vi.advanceTimersByTime(120_000);
    });
    expect(onRefresh).toHaveBeenCalledTimes(12);
  });

  it("aprovado e o webhook já passou o pedido para ORDERED: sem carregando", () => {
    renderBanner("orderId=o1&payment=success", "ORDERED");

    expect(screen.getByText("Pagamento aprovado!")).toBeInTheDocument();
    expect(screen.getByText("Seu pedido foi enviado para a loja.")).toBeInTheDocument();
    expect(screen.queryByText("Confirmando pagamento")).not.toBeInTheDocument();
    expect(document.querySelector(".animate-spin")).toBeNull();
  });

  it("aprovado e confirmado durante a espera: para de atualizar", () => {
    vi.useFakeTimers();
    navigation.params = new URLSearchParams("orderId=o1&payment=success");
    const onRefresh = vi.fn();
    const { rerender } = render(
      <PaymentReturnBanner findOrderStatus={() => "AWAITING_PAYMENT"} onRefresh={onRefresh} />,
    );
    expect(document.querySelector(".animate-spin")).not.toBeNull();

    rerender(<PaymentReturnBanner findOrderStatus={() => "ORDERED"} onRefresh={onRefresh} />);
    act(() => {
      vi.advanceTimersByTime(30_000);
    });

    expect(onRefresh).not.toHaveBeenCalled();
    expect(document.querySelector(".animate-spin")).toBeNull();
    expect(screen.getByText("Seu pedido foi enviado para a loja.")).toBeInTheDocument();
  });

  it("aprovado e sem confirmação depois de 1 minuto: para o carregando e explica", () => {
    vi.useFakeTimers();
    renderBanner("orderId=o1&payment=success", "AWAITING_PAYMENT");

    act(() => {
      vi.advanceTimersByTime(120_000);
    });

    expect(document.querySelector(".animate-spin")).toBeNull();
    expect(screen.getByText("Confirmação demorando")).toBeInTheDocument();
  });

  it("pendente e o Pix já foi confirmado: não oferece pagar de novo", () => {
    renderBanner("orderId=o1&payment=pending", "ORDERED");

    expect(screen.getByText("Pagamento aprovado!")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /pagamento/i })).not.toBeInTheDocument();
  });

  it("recusado com pedido ainda pagável: tentar de novo abre o checkout", async () => {
    checkout.mockResolvedValue({ success: true, data: { checkoutUrl: "https://mp.test/1" } });
    renderBanner("orderId=o1&payment=failure", "AWAITING_PAYMENT");

    expect(screen.getByText("Pagamento não concluído")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Tentar pagar de novo/ }));

    await waitFor(() => expect(assign).toHaveBeenCalledWith("https://mp.test/1"));
    expect(checkout).toHaveBeenCalledWith("o1");
  });

  it("recusado com pedido cancelado: não oferece pagar", () => {
    renderBanner("orderId=o1&payment=failure", "CANCELED");

    expect(screen.getByText("Este pedido não pode mais ser pago online.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /pagar/i })).not.toBeInTheDocument();
  });

  it("pendente (Pix em aberto): oferece abrir o pagamento", () => {
    renderBanner("orderId=o1&payment=pending", "AWAITING_PAYMENT");

    expect(screen.getByText("Pagamento em processamento")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Abrir pagamento/ })).toBeInTheDocument();
  });

  it("falha ao abrir o checkout mostra o erro", async () => {
    checkout.mockResolvedValue({ success: false, message: "Mercado Pago não conectado" });
    renderBanner("orderId=o1&payment=failure", "AWAITING_PAYMENT");

    fireEvent.click(screen.getByRole("button", { name: /Tentar pagar de novo/ }));

    await waitFor(() => expect(toastError).toHaveBeenCalledWith("Mercado Pago não conectado"));
    expect(assign).not.toHaveBeenCalled();
  });

  describe("com a situação do pagamento no Mercado Pago", () => {
    it("voltou pela URL de sucesso, mas o Pix ainda não foi pago: diz isso e oferece um pagamento novo", () => {
      checkoutStatus.data = { state: "waiting_pix", canPay: true };
      renderBanner("orderId=o1&payment=success", "AWAITING_PAYMENT");

      expect(screen.getByText("Pix gerado")).toBeInTheDocument();
      expect(screen.queryByText("Confirmando pagamento")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Gerar novo pagamento/ })).toBeInTheDocument();
      expect(document.querySelector(".animate-spin")).toBeNull();
    });

    it("pagamento iniciado sem página para reabrir: explica e não mostra botão (evita o 409)", () => {
      checkoutStatus.data = { state: "waiting_payment", canPay: false };
      renderBanner("orderId=o1&payment=pending", "AWAITING_PAYMENT");

      expect(screen.getByText("Pagamento em andamento")).toBeInTheDocument();
      expect(screen.getByText(/Conclua esse pagamento ou aguarde ele expirar/)).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /pag|Pix|Tentar/i })).not.toBeInTheDocument();
    });

    it("em análise: explica e não oferece pagar de novo", () => {
      checkoutStatus.data = { state: "processing", canPay: false };
      renderBanner("orderId=o1&payment=pending", "AWAITING_PAYMENT");

      expect(screen.getByText("Pagamento em análise")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /pag|Pix|Tentar/i })).not.toBeInTheDocument();
    });

    it("recusado: nada cobrado e tentar de novo", () => {
      checkoutStatus.data = { state: "failed", canPay: true };
      renderBanner("orderId=o1&payment=failure", "AWAITING_PAYMENT");

      expect(screen.getByText("Pagamento recusado")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Tentar de novo/ })).toBeInTheDocument();
    });

    it("pedido já confirmado não pergunta ao Mercado Pago", () => {
      checkoutStatus.data = { state: "waiting_pix", canPay: true };
      renderBanner("orderId=o1&payment=success", "ORDERED");

      expect(checkoutStatus.calls.every(([, enabled]) => !enabled)).toBe(true);
      expect(screen.getByText("Pagamento aprovado!")).toBeInTheDocument();
    });
  });

  it("fechar limpa os parâmetros da URL", () => {
    renderBanner("orderId=o1&payment=success", "IN_PRODUCTION");

    fireEvent.click(screen.getByRole("button", { name: "Fechar aviso" }));

    expect(navigation.replace).toHaveBeenCalledWith("/orders");
  });
});
