"use client";

import { useQuery } from "@tanstack/react-query";
import { CHANGING_CHECKOUT_STATES } from "@/lib/checkout-payment-state";
import { apiService } from "@/services/api";
import type { CheckoutPaymentStatusResponse } from "@/services/api-types";

/** Enquanto o pagamento pode mudar sozinho (Pix, análise), consulta de novo. */
const REFETCH_MS = 10_000;

/**
 * Situação do pagamento online de um pedido, direto do Mercado Pago (via
 * GET /payment/checkout/:orderId/status). Só para pedido esperando pagamento:
 * fora disso a tela já sabe o que mostrar pelo status do pedido.
 *
 * Erro (back antigo sem a rota, MP fora) devolve `data` vazio e a tela cai no
 * texto genérico de antes.
 */
export function useCheckoutStatus(orderId: string | null | undefined, enabled: boolean) {
  return useQuery<CheckoutPaymentStatusResponse | null>({
    queryKey: ["checkout-status", orderId],
    queryFn: async () => {
      const response = await apiService.payments.checkoutStatus(orderId!);
      return response.success && response.data ? response.data : null;
    },
    enabled: Boolean(orderId) && enabled,
    retry: false,
    staleTime: 5_000,
    refetchOnWindowFocus: true,
    refetchInterval: (query) => {
      const state = query.state.data?.state;
      return state && CHANGING_CHECKOUT_STATES.has(state) ? REFETCH_MS : false;
    },
    refetchIntervalInBackground: false,
  });
}
