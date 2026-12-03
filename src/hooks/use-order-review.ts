"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { companyReviewsKey, useCompanyReviews } from "@/hooks/use-company-reviews";
import { apiService } from "@/services/api";

/**
 * Avaliação do cliente para a loja de um pedido concluído (ML-03).
 *
 * O back guarda uma avaliação por cliente e loja (`POST /reviews`; repetir
 * dá 409). Por isso a avaliação que já existe é achada na lista pública da
 * loja (`GET /reviews`, que traz o autor) e o envio vira `PUT /reviews/:id`:
 * quem já avaliou a loja num pedido anterior atualiza a nota em vez de dar
 * erro.
 */
export function useOrderReview({
  orderId,
  companyId,
  userId,
}: {
  orderId: string;
  companyId: string | null;
  userId: string | null;
}) {
  const queryClient = useQueryClient();
  const reviews = useCompanyReviews(companyId);
  const myReview =
    (userId && reviews.data?.data.find((review) => review.author?.id === userId)) || null;

  const mutation = useMutation({
    mutationFn: async ({ rating, comment }: { rating: number; comment: string }) => {
      const trimmed = comment.trim();
      const response = myReview
        ? await apiService.reviews.update(myReview.id, {
            rating,
            comment: trimmed,
          })
        : await apiService.reviews.create({
            targetType: "COMPANY",
            targetId: companyId as string,
            orderId,
            rating,
            ...(trimmed ? { comment: trimmed } : {}),
          });

      if (!response.success) {
        throw new Error(response.message || "Não foi possível enviar sua avaliação.");
      }
      return response.data;
    },
    onSuccess: () => {
      // A nota da loja (média) e a avaliação do cliente vêm da mesma lista.
      void queryClient.invalidateQueries({ queryKey: companyReviewsKey(companyId) });
    },
  });

  return {
    myReview,
    isLoading: reviews.isLoading,
    submit: mutation.mutateAsync,
    isSubmitting: mutation.isPending,
  };
}
