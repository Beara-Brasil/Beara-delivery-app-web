"use client";

import { Loader2, XCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { apiService } from "@/services/api";
import { getErrorMessage } from "@/utils";

/** Motivos prontos: o back exige um motivo, e tocar é mais rápido que digitar. */
export const CANCEL_REASONS = [
  "Pedi errado",
  "Está demorando muito",
  "Mudei de ideia",
  "Outro motivo",
] as const;

const OTHER_REASON = "Outro motivo";
const MAX_REASON_LENGTH = 200;

/** Resposta do back quando a loja já aceitou o pedido (400). */
const TOO_LATE_PATTERN = /só pode cancelar|não pode ser cancelado/i;

/**
 * "Cancelar pedido" do cliente (PATCH /order/:id/cancel). Só aparece antes
 * de a loja aceitar (ORDERED ou AWAITING_PAYMENT) - quem decide é a tela,
 * com `canCustomerCancelOrder`. Fica discreto, só texto, para não competir
 * com "Pagar agora" e "Acompanhar pedido"; o peso está na confirmação.
 */
export function CancelOrderButton({
  orderId,
  paidOnline = false,
  onCancelled,
  className,
}: {
  orderId: string;
  /** Já pago online: o texto avisa que o valor volta. */
  paidOnline?: boolean;
  /** Recarrega o pedido depois de cancelar (ou se a loja já tiver aceitado). */
  onCancelled?: () => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string | null>(null);
  const [otherText, setOtherText] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);

  const isOther = reason === OTHER_REASON;
  const finalReason = isOther ? otherText.trim() : reason;
  const canConfirm = Boolean(finalReason) && !isCancelling;

  const close = () => {
    setOpen(false);
    setReason(null);
    setOtherText("");
  };

  // Enquanto cancela, a janela não fecha (Esc, clique fora ou "Manter").
  const handleOpenChange = (next: boolean) => {
    if (isCancelling) return;
    if (next) setOpen(true);
    else close();
  };

  const handleConfirm = async () => {
    if (!finalReason) return;
    setIsCancelling(true);
    try {
      const response = await apiService.orders.cancelOrder(orderId, finalReason);
      if (response.success) {
        toast.success(
          paidOnline
            ? "Pedido cancelado. O valor volta para a mesma forma de pagamento."
            : "Pedido cancelado.",
        );
        setIsCancelling(false);
        close();
        onCancelled?.();
        return;
      }
      if (TOO_LATE_PATTERN.test(response.message ?? "")) {
        toast.error(
          "A loja já começou a preparar o pedido. Para cancelar, fale com a loja.",
        );
        setIsCancelling(false);
        close();
        onCancelled?.();
        return;
      }
      toast.error(response.message || "Não foi possível cancelar o pedido.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível cancelar o pedido."));
    }
    setIsCancelling(false);
  };

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        onClick={() => setOpen(true)}
        className={cn(
          // Terciário destrutivo: vermelho para dizer o que faz, sem fundo
          // nem borda para não pesar como as ações principais.
          "h-9 gap-1.5 rounded-lg px-3 text-xs font-semibold text-red-600",
          "hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300",
          "focus-visible:ring-2 focus-visible:ring-red-500/40",
          className,
        )}
      >
        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Cancelar pedido
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="gap-0 rounded-2xl p-0 sm:max-w-[440px]">
          <DialogHeader className="space-y-2 px-6 pb-4 pt-6 text-left">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-900/60 dark:text-red-400">
                <XCircle className="h-5 w-5" aria-hidden="true" />
              </div>
              <DialogTitle className="text-lg font-bold text-foreground">
                Cancelar este pedido?
              </DialogTitle>
            </div>
            <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
              {paidOnline
                ? "A loja ainda não aceitou. O valor pago volta para a mesma forma de pagamento."
                : "A loja ainda não aceitou, então nada será cobrado."}
            </DialogDescription>
          </DialogHeader>

          <fieldset className="px-6" disabled={isCancelling}>
            <legend className="mb-2 text-sm font-semibold text-foreground">
              Por que você quer cancelar?
            </legend>
            <div className="flex flex-wrap gap-2" role="radiogroup">
              {CANCEL_REASONS.map((option) => {
                const selected = reason === option;
                return (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setReason(option)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40",
                      selected
                        ? "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300"
                        : "border-border bg-card text-foreground hover:bg-muted",
                    )}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
            {isOther && (
              <Textarea
                autoFocus
                aria-label="Conte o motivo"
                placeholder="Conte o motivo"
                value={otherText}
                maxLength={MAX_REASON_LENGTH}
                onChange={(event) => setOtherText(event.target.value)}
                className="mt-3 min-h-[72px] resize-none"
              />
            )}
          </fieldset>

          <DialogFooter className="flex-col-reverse gap-2 px-6 pb-6 pt-5 sm:flex-row sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isCancelling}
              className="h-11 flex-1 rounded-lg font-semibold"
            >
              Manter pedido
            </Button>
            <Button
              type="button"
              onClick={handleConfirm}
              disabled={!canConfirm}
              aria-busy={isCancelling}
              className="h-11 flex-1 rounded-lg bg-red-600 font-semibold text-white hover:bg-red-700"
            >
              {isCancelling && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {isCancelling ? "Cancelando..." : "Sim, cancelar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
