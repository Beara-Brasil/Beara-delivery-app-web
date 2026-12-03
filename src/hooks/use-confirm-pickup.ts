"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiService } from "@/services/api";

const myPickupsKey = ["pickups", "customer", "me"] as const;

/**
 * "Já retirei" do cliente (ML-03). O back deixa o cliente dono do pedido
 * levar a retirada de READY para COMPLETED (`PATCH /pickup/:id/status`) e
 * conclui o pedido junto. O id é o da retirada, que vem de
 * `GET /pickup/customer/me` (o pedido do cliente não traz a retirada).
 *
 * `canConfirm` só fica true com a retirada em READY no back: oferecer o botão
 * antes disso daria erro.
 */
export function useConfirmPickup(orderId: string | null, enabled: boolean) {
  const queryClient = useQueryClient();

  const pickups = useQuery({
    queryKey: myPickupsKey,
    queryFn: async () => {
      const response = await apiService.pickups.getMine();
      if (!response.success) {
        throw new Error(response.message || "Não foi possível carregar a retirada.");
      }
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: enabled && Boolean(orderId),
    staleTime: 10 * 1000,
  });

  const pickup = pickups.data?.find((item) => item.orderId === orderId) ?? null;

  const mutation = useMutation({
    mutationFn: async () => {
      if (!pickup) throw new Error("Retirada não encontrada.");
      const response = await apiService.pickups.confirmPickedUp(pickup.id);
      if (!response.success) {
        throw new Error(response.message || "Não foi possível confirmar a retirada.");
      }
      return response.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: myPickupsKey });
      // Meus pedidos e o contador de pedidos em andamento.
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
  });

  return {
    canConfirm: pickup?.status === "READY",
    confirm: mutation.mutateAsync,
    isConfirming: mutation.isPending,
  };
}
