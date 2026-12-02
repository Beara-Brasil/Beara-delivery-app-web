"use client";

import { CheckCircle2, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useConfirmPickup } from "@/hooks/use-confirm-pickup";
import { cn } from "@/lib/utils";

/**
 * "Já retirei" (ML-03): o cliente conclui o pedido de retirada depois de
 * pegar no balcão. Pede confirmação porque não tem volta. Só aparece com a
 * retirada pronta no back (useConfirmPickup).
 */
export function ConfirmPickupButton({
  orderId,
  onConfirmed,
  className,
}: {
  orderId: string;
  onConfirmed: () => void;
  className?: string;
}) {
  const { canConfirm, confirm, isConfirming } = useConfirmPickup(orderId, true);
  const [open, setOpen] = useState(false);

  if (!canConfirm) return null;

  const handleConfirm = async () => {
    try {
      await confirm();
      setOpen(false);
      toast.success("Retirada confirmada. Bom apetite!");
      onConfirmed();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Não foi possível confirmar a retirada.",
      );
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white shadow-[0_6px_18px_rgba(5,150,105,.3)] transition-all hover:-translate-y-0.5 hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50",
          className,
        )}
      >
        <CheckCircle2 className="h-4 w-4" aria-hidden />
        Já retirei
      </button>

      <AlertDialog open={open} onOpenChange={(next) => !isConfirming && setOpen(next)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar a retirada?</AlertDialogTitle>
            <AlertDialogDescription>
              Confirme só depois de pegar o pedido no balcão. O pedido será
              concluído e não dá para desfazer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isConfirming} className="rounded-xl">
              Ainda não
            </AlertDialogCancel>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={isConfirming}
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isConfirming && <Loader2 className="h-4 w-4 animate-spin" />}
              Sim, já retirei
            </button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
