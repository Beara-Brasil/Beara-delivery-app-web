"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import {
  companyReviewsKey,
  fetchCompanyReviews,
  useCompanyReviews,
} from "@/hooks/use-company-reviews";
import { apiService, type CompanyReview } from "@/services/api";

type SubmitInput = { rating: number; comment: string };

type SubmitVariables = SubmitInput & {
  companyId: string;
  /** Avaliação que o cliente já tem na loja: com ela, o envio é `PUT`. */
  reviewId: string | null;
};

/**
 * Avaliação do cliente para a loja de um pedido concluído (ML-03).
 *
 * O back guarda uma avaliação por cliente e loja (`POST /reviews`; repetir
 * dá 409). Por isso a avaliação que já existe é achada na lista pública da
 * loja (`GET /reviews`, que traz o autor) e o envio vira `PUT /reviews/:id`:
 * quem já avaliou a loja num pedido anterior atualiza a nota em vez de dar
 * erro.
 *
 * Depois de salvar, a lista não pode vir do cache do navegador (LDMF-597):
 * o `GET /reviews` é público, o proxy deixa o navegador guardar a resposta
 * por até 2 min, e o `POST`/`PUT` vai para outra URL, então não a descarta.
 * Com a lista velha, o card voltava a pedir avaliação e o segundo envio dava
 * 409. Por isso a lista é buscada de novo na rede e, até ela chegar, vale a
 * avaliação que o próprio envio devolveu.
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
  // Última avaliação salva nesta tela. Fica num estado, e não no
  // `mutation.data`, porque o TanStack zera esse dado quando outro envio
  // começa ou falha.
  const [saved, setSaved] = useState<{ companyId: string; review: CompanyReview } | null>(
    null,
  );
  const listed =
    (userId && reviews.data?.data.find((review) => review.author?.id === userId)) || null;

  const mutation = useMutation({
    mutationFn: async ({ companyId, reviewId, rating, comment }: SubmitVariables) => {
      const trimmed = comment.trim();
      const response = reviewId
        ? await apiService.reviews.update(reviewId, {
            rating,
            comment: trimmed,
          })
        : await apiService.reviews.create({
            targetType: "COMPANY",
            targetId: companyId,
            orderId,
            rating,
            ...(trimmed ? { comment: trimmed } : {}),
          });

      if (!response.success) {
        throw new Error(response.message || "Não foi possível enviar sua avaliação.");
      }
      return response.data;
    },
    onSuccess: (review, { companyId }) => {
      if (review) setSaved({ companyId, review });
      // Sem `return`: o envio termina sem esperar a lista nova.
      void refreshCompanyReviews(companyId);
    },
  });

  /**
   * A nota da loja (média) e a avaliação do cliente vêm da mesma lista, que
   * a página da loja também usa. `fresh` vai à rede e troca a resposta
   * guardada pelo navegador.
   */
  async function refreshCompanyReviews(id: string) {
    const key = companyReviewsKey(id);
    try {
      const summary = await fetchCompanyReviews(id, { fresh: true });
      await queryClient.cancelQueries({ queryKey: key });
      queryClient.setQueryData(key, summary);
    } catch {
      // Sem a lista nova, o card segue com a avaliação devolvida pelo envio;
      // a média da loja se acerta na próxima consulta.
    }
  }

  // O que o cliente acabou de salvar nesta loja vale mais que a lista.
  const myReview = (saved?.companyId === companyId ? saved.review : null) ?? listed;

  const submit = ({ rating, comment }: SubmitInput) => {
    if (!companyId) {
      return Promise.reject(new Error("Não foi possível identificar a loja do pedido."));
    }
    return mutation.mutateAsync({
      companyId,
      reviewId: myReview?.id ?? null,
      rating,
      comment,
    });
  };

  return {
    myReview,
    isLoading: reviews.isLoading,
    submit,
    isSubmitting: mutation.isPending,
  };
}
