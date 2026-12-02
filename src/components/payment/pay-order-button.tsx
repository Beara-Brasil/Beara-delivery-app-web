"use client";

import { CreditCard, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { apiService } from "@/services/api";
import { getErrorMessage } from "@/utils";

/**
 * "Pagar agora" de um pedido que ficou aguardando pagamento (ML-01): pede o
 * link do checkout ao back (POST /payment/checkout, que reaproveita a Order do
 * Mercado Pago enquanto ela vale ou cria outra se a anterior expirou) e leva o
 * cliente para lá. Sem isso, quem fechou o checkout sem pagar ficava com o
 * pedido parado em "Aguardando pagamento".
 */
export function PayOrderButton({
  orderId,
  label = "Pagar agora",
  className,
  size = "sm",
}: {
  orderId: string;
  label?: string;
  className?: string;
  size?: "sm" | "default";
}) {
  const [isOpening, setIsOpening] = useState(false);

  const handleClick = async () => {
    setIsOpening(true);
    try {
      const response = await apiService.payments.checkout(orderId);
      if (response.success && response.data?.checkoutUrl) {
        window.location.assign(response.data.checkoutUrl);
        return;
      }
      toast.error(response.message || "Não foi possível abrir o pagamento.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível abrir o pagamento."));
    }
    setIsOpening(false);
  };

  // Sem o logo do Mercado Pago: o "Pagar agora" é a ação principal enquanto
  // o pedido espera pagamento, então usa o laranja da loja e um ícone
  // genérico de pagamento (Pix ou cartão), sem amarrar a uma marca.
  return (
    <Button
      type="button"
      size={size}
      onClick={handleClick}
      disabled={isOpening}
      aria-busy={isOpening}
      className={cn(
        "gap-2 rounded-lg bg-brand-500 font-bold text-white shadow-sm",
        "hover:bg-brand-600 focus-visible:ring-2 focus-visible:ring-brand-500/40 focus-visible:ring-offset-1",
        "disabled:opacity-70",
        className,
      )}
    >
      {isOpening ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <CreditCard className="h-4 w-4" aria-hidden="true" />
      )}
      {isOpening ? "Abrindo..." : label}
    </Button>
  );
}
