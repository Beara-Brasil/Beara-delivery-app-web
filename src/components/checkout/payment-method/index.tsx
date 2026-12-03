"use client";

import { Dispatch, SetStateAction } from "react";

import { formatCurrency } from "@/utils";

import {
  AlertCircle,
  Banknote,
  Check,
  CircleHelp,
  ClipboardList,
  CreditCard,
  Headset,
  Info,
  QrCode,
  ShieldCheck,
  Smartphone,
  Wallet,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { CheckoutSection } from "@/components/checkout/checkout-ui";
import { cn } from "@/lib/utils";
import { COURIER_ENABLED } from "@/features/courier/config";
import { SUPPORT_EMAIL } from "@/features/courier/lib/accept-distance";
import { ONLINE_PAYMENT_OPTION } from "@/lib/online-payment";

type Props = {
  setPaymentMethod: Dispatch<SetStateAction<string>>;
  setNeedsChange: Dispatch<SetStateAction<boolean>>;
  setChangeAmount: Dispatch<SetStateAction<string>>;
  total: number;
  paymentMethod: string;
  changeAmount: string;
  needsChange: boolean;
  /** Opções que o restaurante aceita. Ausente, mostra todas (LDMF-251). */
  availableMethods?: string[];
};

type PaymentOption = {
  value: string;
  label: string;
  description: string;
  icon: typeof Smartphone;
};

// Na entrega, e "Pix ou cartão online" pelo Mercado Pago quando a loja
// conectou a conta (ML-01). Quem decide o que aparece é `availableMethods`.
const paymentOptions: PaymentOption[] = [
  {
    value: "cash",
    label: "Dinheiro",
    description: "Com troco se precisar",
    icon: Banknote,
  },
  {
    value: "credit_card_machine",
    label: "Crédito",
    description: "Cartão de crédito",
    icon: CreditCard,
  },
  {
    value: "debit_card_machine",
    label: "Débito",
    description: "Cartão de débito",
    icon: CreditCard,
  },
  {
    value: "pix_on_delivery",
    label: "Pix na entrega",
    description: COURIER_ENABLED
      ? "Direto ao entregador"
      : "Na hora da entrega",
    icon: Smartphone,
  },
  {
    value: ONLINE_PAYMENT_OPTION,
    // Card próprio (ML-03), sem o logo do Mercado Pago (LDMF-545): quem não
    // tem conta lá achava que não podia usar e escolhia dinheiro.
    label: "Pix ou cartão online",
    description: "Pague agora com Pix ou cartão, sem precisar de conta.",
    icon: QrCode,
  },
];

const groupLabelClass =
  "mb-2.5 text-[11px] font-extrabold uppercase tracking-wide text-muted-foreground";
const panelClass = "rounded-xl border border-border bg-muted/60 p-4";

export function PaymentMethod({
  setPaymentMethod,
  setNeedsChange,
  setChangeAmount,
  total,
  paymentMethod,
  changeAmount,
  needsChange,
  availableMethods,
}: Props) {
  // Sem `availableMethods`, mostra as opções na entrega. O pagamento online só
  // aparece quando vem na lista (loja com Mercado Pago conectado).
  const visibleOptions = availableMethods
    ? paymentOptions.filter((option) => availableMethods.includes(option.value))
    : paymentOptions.filter((option) => option.value !== ONLINE_PAYMENT_OPTION);
  const isOnline = paymentMethod === ONLINE_PAYMENT_OPTION;
  const normalizedChangeAmount = Number.parseFloat(
    changeAmount.replace(",", "."),
  );
  const hasChangeAmount = changeAmount.trim().length > 0;
  // `< total` e não `<=`: pagar exatamente o valor é válido (troco zero).
  // Com `<=` a mensagem "Valor menor que o total" aparecia no valor exato,
  // e divergia da regra que o hook usa pra liberar o botão de finalizar.
  const isChangeInvalid =
    hasChangeAmount &&
    (Number.isNaN(normalizedChangeAmount) || normalizedChangeAmount < total);

  const handleMethodSelect = (method: string) => {
    setPaymentMethod(method);

    if (method !== "cash") {
      setNeedsChange(false);
      setChangeAmount("");
    }
  };

  const onDeliveryOptions = visibleOptions.filter(
    (option) => option.value !== ONLINE_PAYMENT_OPTION,
  );
  const onlineOption = visibleOptions.find(
    (option) => option.value === ONLINE_PAYMENT_OPTION,
  );
  const isOnDelivery = onDeliveryOptions.some(
    (option) => option.value === paymentMethod,
  );

  // Atalhos de troco: as primeiras notas redondas acima do total.
  const changeSuggestions = [10, 20, 50, 100, 200]
    .filter((value) => value > total)
    .slice(0, 3);

  // Uma linha só com até 4 formas: sem bloco sozinho na linha de baixo. No
  // celular, com 3 ou 4, o ícone vai em cima do nome para caber.
  const tileColumns =
    onDeliveryOptions.length >= 4
      ? "grid-cols-2 sm:grid-cols-4"
      : onDeliveryOptions.length === 3
        ? "grid-cols-3"
        : onDeliveryOptions.length === 2
          ? "grid-cols-2"
          : "grid-cols-1";
  const stackOnMobile = onDeliveryOptions.length === 3;

  return (
    <CheckoutSection
      icon={Wallet}
      title="Forma de pagamento"
      subtitle="Escolha como você deseja pagar"
    >
      <div className="space-y-5">
        {onDeliveryOptions.length > 0 && (
          <div>
            <p className={groupLabelClass}>Pague na entrega</p>
            <div className={cn("grid gap-2.5 sm:gap-3", tileColumns)}>
              {onDeliveryOptions.map((option) => {
                const Icon = option.icon;
                const isActive = paymentMethod === option.value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleMethodSelect(option.value)}
                    aria-pressed={isActive}
                    aria-label={option.label}
                    title={option.description}
                    className={cn(
                      "group relative flex min-h-14 cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all",
                      stackOnMobile &&
                        "max-sm:flex-col max-sm:justify-center max-sm:gap-1.5 max-sm:px-2 max-sm:py-3 max-sm:text-center",
                      isActive
                        ? "border-brand-500 bg-brand-50 text-brand-700 shadow-[0_4px_14px_var(--tw-shadow-color)] shadow-brand-500/15 dark:bg-brand-950/40 dark:text-brand-300"
                        : "border-border bg-card text-foreground hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-sm dark:hover:border-brand-700",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors",
                        isActive
                          ? "bg-brand-100 text-brand-600 dark:bg-brand-900/60 dark:text-brand-300"
                          : "bg-muted text-muted-foreground group-hover:text-foreground",
                      )}
                    >
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold">
                        {option.label}
                      </span>
                      <span
                        className={cn(
                          "hidden truncate text-xs font-medium text-muted-foreground sm:block",
                          !stackOnMobile && "max-sm:block",
                        )}
                      >
                        {option.description}
                      </span>
                    </span>
                    {isActive && (
                      <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-brand-500 text-white sm:static sm:shrink-0">
                        <Check className="h-3 w-3" strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {onlineOption && (
          <div>
            <p className={groupLabelClass}>Ou pague agora pelo app</p>
            <button
              type="button"
              onClick={() => handleMethodSelect(onlineOption.value)}
              aria-pressed={isOnline}
              aria-label={onlineOption.label}
              aria-describedby="online-payment-description"
              className={cn(
                "flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border p-4 text-left transition-all",
                isOnline
                  ? "border-emerald-500 bg-emerald-50 shadow-[0_6px_20px_rgba(16,185,129,.18)] dark:bg-emerald-950/40"
                  : "border-emerald-200 bg-emerald-50/60 hover:border-emerald-400 dark:border-emerald-900 dark:bg-emerald-950/20",
              )}
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-[0_4px_12px_rgba(16,185,129,.35)]">
                <QrCode className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-extrabold text-foreground">
                  {onlineOption.label}
                </span>
                <span
                  id="online-payment-description"
                  className="mt-0.5 block text-sm font-medium text-muted-foreground"
                >
                  {onlineOption.description}
                </span>
                <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="h-4 w-4" />
                  Pagamento 100% seguro
                </span>
              </span>
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center self-start rounded-full border-2 transition-colors",
                  isOnline
                    ? "border-emerald-500 bg-emerald-500 text-white"
                    : "border-emerald-300 bg-card text-transparent dark:border-emerald-800",
                )}
              >
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              </span>
            </button>
          </div>
        )}

        {/* Um painel só, sobre a forma escolhida. */}
        {isOnline && (
          <div className={panelClass}>
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">
                Ao finalizar o pedido, você vai para o Mercado Pago pagar com
                Pix ou cartão. Não precisa ter conta lá.
              </p>
            </div>
            {/* Sem falar em falha, que tira a confiança (pedido do produto,
                ML-03): só o caminho de volta. Com o back de hoje, o cliente
                não troca para pagamento na entrega depois (LDMF-547). */}
            <div className="mt-3 flex items-start gap-3 border-t border-border pt-3">
              <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              <p className="text-sm font-medium text-muted-foreground">
                Não concluiu agora? Seu pedido fica salvo e você paga depois em
                Meus pedidos.
              </p>
            </div>
          </div>
        )}

        {isOnDelivery && paymentMethod !== "cash" && (
          <div className={cn(panelClass, "flex items-start gap-3")}>
            <Banknote className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
            <div>
              <p className="text-sm font-bold text-foreground">
                Pagamento no recebimento
              </p>
              <p className="mt-0.5 text-sm font-medium text-muted-foreground">
                {COURIER_ENABLED
                  ? "Combine o pagamento com o entregador no momento da entrega."
                  : "Combine o pagamento com o restaurante no momento da entrega."}
              </p>
            </div>
          </div>
        )}

        {paymentMethod === "cash" && (
          <div className={panelClass}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-foreground">
                  Precisa de troco?
                </p>
                <p className="text-xs font-medium text-muted-foreground">
                  {COURIER_ENABLED
                    ? "Voce paga direto ao entregador no recebimento do pedido."
                    : "Você paga ao receber o pedido."}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-card p-1 ring-1 ring-border">
                {[
                  {
                    label: "Sim",
                    active: needsChange,
                    onClick: () => setNeedsChange(true),
                  },
                  {
                    label: "Não",
                    active: !needsChange,
                    onClick: () => {
                      setNeedsChange(false);
                      setChangeAmount("");
                    },
                  },
                ].map(({ label, active, onClick }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={onClick}
                    aria-pressed={active}
                    className={cn(
                      "h-8 min-w-14 cursor-pointer rounded-lg px-3 text-xs font-bold transition-colors",
                      active
                        ? "bg-brand-500 text-white shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {needsChange && (
              <div className="mt-4 space-y-2 border-t border-border pt-4">
                <Label
                  htmlFor="changeAmount"
                  className="text-sm font-bold text-foreground"
                >
                  Troco para quanto?
                </Label>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-full sm:w-44">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">
                      R$
                    </span>
                    <Input
                      id="changeAmount"
                      inputMode="decimal"
                      placeholder="100,00"
                      value={changeAmount}
                      onChange={(e) => setChangeAmount(e.target.value)}
                      className="h-11 rounded-xl border-border bg-card pl-10 text-base shadow-none focus-visible:border-brand-400 focus-visible:ring-brand-200"
                    />
                  </div>
                  {changeSuggestions.map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setChangeAmount(`${value},00`)}
                      className="h-9 cursor-pointer rounded-full border border-border bg-card px-3.5 text-sm font-bold text-foreground transition-colors hover:border-brand-300 hover:text-brand-700 dark:hover:border-brand-700 dark:hover:text-brand-400"
                    >
                      R$ {value}
                    </button>
                  ))}
                </div>

                {isChangeInvalid && (
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-red-600 dark:text-red-400">
                    <AlertCircle className="h-4 w-4" />
                    Valor menor que o total ({formatCurrency(total)}).
                  </p>
                )}

                {hasChangeAmount && !isChangeInvalid && (
                  <p className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-sm font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                    Troco:{" "}
                    {formatCurrency(Number(normalizedChangeAmount) - total)}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-border pt-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground">
              <CircleHelp className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-foreground">
                Precisa de ajuda?
              </p>
              <p className="text-xs text-muted-foreground">
                Nossa equipe está pronta para te ajudar.
              </p>
            </div>
          </div>
          <a
            href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Ajuda com meu pedido")}`}
            aria-label="Falar com o suporte"
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-border bg-card px-3.5 text-sm font-bold text-foreground transition-colors hover:border-brand-300 hover:text-brand-700 dark:hover:border-brand-700 dark:hover:text-brand-400"
          >
            <Headset className="h-4 w-4" />
            <span className="sm:hidden">Suporte</span>
            <span className="hidden sm:inline">Falar com o suporte</span>
          </a>
        </div>
      </div>
    </CheckoutSection>
  );
}
