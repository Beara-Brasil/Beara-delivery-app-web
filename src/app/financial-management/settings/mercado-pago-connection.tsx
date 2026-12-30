"use client";

import { MERCADO_PAGO_LOGO_SRC } from "@/components/payment/paid-online-badge";
import { cn } from "@/lib/utils";
import { useMercadoPagoStatus } from "@/hooks/use-mercado-pago-status";
import { apiService } from "@/services/api";
import { getErrorMessage } from "@/utils";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { AlertTriangle, CheckCircle2, CircleHelp, Loader2, Lock } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { toast } from "sonner";

/**
 * Cores do kit oficial do Mercado Pago (as mesmas de
 * `public/brand/mercado-pago.svg`): marinho no botão, azul no destaque.
 */
/** Logo oficial completo (símbolo + nome), proporção 1048.82 x 425.2. */
const MP_LOGO_HEIGHT = 36;
const MP_LOGO_WIDTH = Math.round((MP_LOGO_HEIGHT * 1048.82) / 425.2);

const HOW_IT_WORKS = [
  "Você entra no Mercado Pago e autoriza a Beara.",
  "O cliente paga com Pix ou cartão no checkout e o dinheiro cai na conta da loja.",
  "O pedido vira pago sozinho e o caixa registra a entrada.",
  "A autorização vence de tempos em tempos: é só reconectar.",
];

/** Explicação que antes ficava no texto do bloco, agora sob demanda. */
function HowItWorks() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="mt-1.5 inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#0a0080] hover:underline dark:text-[#7fdcff]"
        >
          <CircleHelp className="h-3.5 w-3.5" aria-hidden="true" />
          Como funciona?
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 p-4">
        <p className="text-sm font-semibold">Como funciona</p>
        <ol className="mt-2 space-y-2 text-xs text-muted-foreground">
          {HOW_IT_WORKS.map((step, index) => (
            <li key={step} className="flex gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#00bcff]/15 text-[11px] font-semibold text-[#0a0080] dark:text-[#7fdcff]">
                {index + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 flex items-center gap-1.5 border-t pt-3 text-xs text-muted-foreground">
          <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          A Beara não vê nem guarda sua senha do Mercado Pago.
        </p>
      </PopoverContent>
    </Popover>
  );
}

function formatDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

/**
 * Bloco "Pagamento Online (Mercado Pago)" das configurações do financeiro.
 * Mostra se a empresa já está conectada (GET /payment/oauth/status, LDMF-516)
 * e oferece conectar ou reconectar.
 */
export function MercadoPagoConnection() {
  const { data: status, isLoading, isError } = useMercadoPagoStatus();
  const [isConnecting, setIsConnecting] = useState(false);

  const handleConnect = async () => {
    setIsConnecting(true);
    try {
      const response = await apiService.payments.oauthConnect();
      if (response.success && response.data?.authorizationUrl) {
        window.location.href = response.data.authorizationUrl;
      } else {
        toast.error(response.message || "Erro ao conectar com Mercado Pago");
      }
    } catch (err) {
      toast.error(
        getErrorMessage(err, "Erro ao iniciar conexão com Mercado Pago"),
      );
    } finally {
      setIsConnecting(false);
    }
  };

  const connected = status?.connected === true;
  const expired = status?.expired === true;
  const expiresAt = formatDate(status?.expiresAt ?? null);

  let title = "Receba pagamentos online";
  let description = "Pix e cartão direto na conta Mercado Pago da loja.";

  if (connected) {
    title = "Mercado Pago conectado";
    description =
      [
        status?.mercadoPagoId ? `Conta ${status.mercadoPagoId}` : null,
        expiresAt ? `válida até ${expiresAt}` : null,
      ]
        .filter(Boolean)
        .join(" · ") || "Pronto para receber pagamentos online.";
  } else if (expired) {
    title = "Conexão expirada";
    description = expiresAt
      ? `A autorização venceu em ${expiresAt}. Reconecte.`
      : "A autorização venceu. Reconecte.";
  }

  const buttonVerb = isConnecting
    ? "Conectando..."
    : connected || expired
      ? "Reconectar"
      : "Conectar";
  const buttonLabel = isConnecting
    ? "Conectando..."
    : connected || expired
      ? "Reconectar"
      : "Conectar Mercado Pago";

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0" aria-live="polite">
        <div className="min-w-0 max-w-md">
          {isLoading ? (
            <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Verificando conexão...
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold text-foreground">
                {connected && (
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-emerald-500"
                    aria-hidden="true"
                  />
                )}
                {expired && (
                  <AlertTriangle
                    className="h-4 w-4 shrink-0 text-amber-500"
                    aria-hidden="true"
                  />
                )}
                {title}
              </div>
              <p className="mt-1 text-xs text-muted-foreground text-pretty">
                {description}
              </p>
              <HowItWorks />
              {isError && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  Não foi possível verificar se a conta já está conectada.
                </p>
              )}
            </>
          )}
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-stretch gap-1.5 sm:items-center">
        {/*
          Botão próprio, sem o `Button` do kit: as cores são do Mercado Pago e
          não podem mudar quando o tema do app (`--primary`) mudar.
        */}
        <button
          type="button"
          data-guide="passo-mercado-pago"
          onClick={handleConnect}
          disabled={isConnecting || isLoading}
          aria-label={buttonLabel}
          className={cn(
            "inline-flex h-12 shrink-0 cursor-pointer items-center justify-center gap-3 whitespace-nowrap rounded-lg border pl-4 pr-1.5 text-sm font-semibold transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00bcff] focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            "disabled:pointer-events-none disabled:opacity-60",
            connected
              ? "border-[#0a0080]/25 bg-background text-[#0a0080] hover:border-[#00bcff] hover:bg-[#00bcff]/10 dark:border-[#00bcff]/40 dark:text-[#7fdcff]"
              : "border-[#0a0080] bg-[#0a0080] text-white hover:bg-[#0a0080]/90",
          )}
        >
          {isConnecting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : null}
          <span aria-hidden="true">{buttonVerb}</span>
          {/* Logo colorido só sobre fundo branco (regra do kit). */}
          <span
            aria-hidden="true"
            className={cn(
              "flex h-9 items-center overflow-hidden rounded-md bg-white",
              connected && "ring-1 ring-[#0a0080]/10",
            )}
          >
            <Image
              src={MERCADO_PAGO_LOGO_SRC}
              alt=""
              width={MP_LOGO_WIDTH}
              height={MP_LOGO_HEIGHT}
              unoptimized
              className="h-12 w-auto max-w-none"
            />
          </span>
        </button>
        <p className="flex items-center justify-center gap-1 text-[11px] text-muted-foreground">
          <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
          Conexão segura
        </p>
      </div>
    </div>
  );
}
