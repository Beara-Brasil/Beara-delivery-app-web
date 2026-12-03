"use client";

import { Loader2, Pencil, Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { CheckoutSection } from "@/components/checkout/checkout-ui";
import { Textarea } from "@/components/ui/textarea";
import { useOrderReview } from "@/hooks/use-order-review";
import { cn } from "@/lib/utils";

const COMMENT_MAX = 500;

const RATING_LABELS = ["", "Péssimo", "Ruim", "Regular", "Bom", "Excelente"] as const;

/**
 * Avaliação da loja depois do pedido concluído (ML-03): estrelas de 1 a 5 e
 * comentário opcional. Quem já avaliou a loja vê a própria avaliação e pode
 * editar (o back guarda uma por cliente e loja, ver useOrderReview).
 */
export function OrderReviewCard({
  orderId,
  companyId,
  userId,
  storeName,
}: {
  orderId: string;
  companyId: string | null;
  userId: string | null;
  storeName: string;
}) {
  const { myReview, isLoading, submit, isSubmitting } = useOrderReview({
    orderId,
    companyId,
    userId,
  });
  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState("");

  if (!companyId) return null;

  const showForm = !myReview || editing;
  const shownRating = hovered || rating;

  const startEditing = () => {
    setRating(myReview?.rating ?? 0);
    setComment(myReview?.comment ?? "");
    setEditing(true);
  };

  const handleSubmit = async () => {
    if (!rating) return;
    try {
      await submit({ rating, comment });
      toast.success("Obrigado pela avaliação!");
      setEditing(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível enviar sua avaliação.");
    }
  };

  return (
    <div id="avaliar" className="scroll-mt-28">
      <CheckoutSection
        icon={Star}
        title={myReview && !editing ? "Sua avaliação" : "Avalie seu pedido"}
        subtitle={
          myReview && !editing
            ? `O que você achou da ${storeName}`
            : `Como foi seu pedido na ${storeName}?`
        }
      >
        {isLoading ? (
          <div className="flex justify-center py-4">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label="Carregando" />
          </div>
        ) : showForm ? (
          <div className="space-y-4">
            {myReview && (
              <p className="rounded-xl bg-muted px-4 py-2.5 text-xs font-medium text-muted-foreground">
                Você já avaliou esta loja. A nova nota substitui a anterior.
              </p>
            )}

            <div className="flex flex-col items-center gap-2">
              <div
                role="radiogroup"
                aria-label="Nota de 1 a 5 estrelas"
                className="flex items-center gap-1.5"
                onMouseLeave={() => setHovered(0)}
              >
                {[1, 2, 3, 4, 5].map((value) => {
                  const active = value <= shownRating;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={rating === value}
                      aria-label={`${value} ${value === 1 ? "estrela" : "estrelas"}`}
                      onClick={() => setRating(value)}
                      onMouseEnter={() => setHovered(value)}
                      className="cursor-pointer rounded-lg p-1 transition-transform hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                    >
                      <Star
                        className={cn(
                          "h-9 w-9 transition-colors sm:h-10 sm:w-10",
                          active
                            ? "fill-amber-400 text-amber-400"
                            : "fill-transparent text-border",
                        )}
                      />
                    </button>
                  );
                })}
              </div>
              <p className="h-5 text-sm font-bold text-foreground" aria-live="polite">
                {RATING_LABELS[shownRating]}
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="review-comment" className="text-sm font-bold text-foreground">
                Comentário <span className="font-medium text-muted-foreground">(opcional)</span>
              </label>
              <Textarea
                id="review-comment"
                value={comment}
                onChange={(event) => setComment(event.target.value.slice(0, COMMENT_MAX))}
                maxLength={COMMENT_MAX}
                rows={3}
                placeholder="Conte como foi: sabor, embalagem, tempo de entrega..."
                className="resize-none rounded-xl text-sm"
              />
              <p className="text-right text-xs text-muted-foreground">
                {comment.length}/{COMMENT_MAX}
              </p>
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              {editing && (
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="h-11 cursor-pointer rounded-xl px-4 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  Cancelar
                </button>
              )}
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!rating || isSubmitting}
                className={cn(
                  "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-brand-600 px-6 text-sm font-extrabold text-white shadow-[0_6px_18px_var(--tw-shadow-color)] shadow-brand-500/30 transition-all",
                  !rating || isSubmitting
                    ? "cursor-not-allowed opacity-50"
                    : "cursor-pointer hover:-translate-y-0.5",
                )}
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {myReview ? "Atualizar avaliação" : "Enviar avaliação"}
              </button>
            </div>
          </div>
        ) : (
          myReview && (
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div
                  className="flex items-center gap-0.5"
                  aria-label={`${myReview.rating} de 5 estrelas`}
                  role="img"
                >
                  {[1, 2, 3, 4, 5].map((value) => (
                    <Star
                      key={value}
                      aria-hidden
                      className={cn(
                        "h-5 w-5",
                        value <= myReview.rating
                          ? "fill-amber-400 text-amber-400"
                          : "fill-transparent text-border",
                      )}
                    />
                  ))}
                  <span className="ml-2 text-sm font-bold text-foreground">
                    {RATING_LABELS[myReview.rating]}
                  </span>
                </div>
                {myReview.comment && (
                  <p className="mt-2 text-sm text-muted-foreground">“{myReview.comment}”</p>
                )}
              </div>
              <button
                type="button"
                onClick={startEditing}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-sm font-bold text-foreground transition-colors hover:border-brand-300 hover:text-brand-700"
              >
                <Pencil className="h-3.5 w-3.5" />
                Editar avaliação
              </button>
            </div>
          )
        )}
      </CheckoutSection>
    </div>
  );
}
