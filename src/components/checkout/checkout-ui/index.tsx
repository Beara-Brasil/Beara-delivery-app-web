"use client";

import { Check, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Peças visuais do checkout (ML-03): o card de seção com ícone, título e
 * subtítulo, e o indicador das duas etapas. Só aparência: quem decide o que
 * vai dentro continua sendo cada formulário.
 */

export const checkoutCardClass =
  "rounded-2xl border border-border/70 bg-card p-4 shadow-[0_8px_30px_rgba(16,18,22,.05)] sm:p-6";

export function CheckoutSection({
  icon: Icon,
  title,
  subtitle,
  actions,
  children,
  className,
}: {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  /** Botões no canto direito do cabeçalho (ex.: "Novo endereço"). */
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn(checkoutCardClass, className)}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/40 dark:text-brand-400">
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-foreground sm:text-lg">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

const STEPS = [
  { step: 1, label: "Entrega" },
  { step: 2, label: "Pagamento" },
] as const;

/**
 * Etapas do checkout: círculo numerado e nome, ligados por uma linha que
 * fica laranja quando a etapa 1 termina. Voltar para a Entrega é clicável;
 * ir para o Pagamento só pelo botão de continuar, que valida os campos.
 */
export function CheckoutStepper({
  step,
  onGoToDelivery,
}: {
  step: 1 | 2;
  onGoToDelivery: () => void;
}) {
  return (
    <ol aria-label="Etapas do checkout" className="flex items-start">
      {STEPS.map(({ step: number, label }, index) => {
        const isCurrent = step === number;
        const isDone = step > number;
        const content = (
          <>
            <span
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-full border-2 text-sm font-extrabold transition-colors",
                isCurrent &&
                  "border-brand-500 bg-brand-500 text-white shadow-[0_4px_12px_var(--tw-shadow-color)] shadow-brand-500/35",
                isDone && "border-brand-500 bg-card text-brand-600",
                !isCurrent && !isDone && "border-border bg-card text-muted-foreground",
              )}
            >
              {isDone ? <Check className="h-4 w-4" /> : number}
            </span>
            <span
              className={cn(
                "mt-1.5 text-xs sm:text-sm",
                isCurrent ? "font-extrabold text-foreground" : "font-semibold text-muted-foreground",
              )}
            >
              {label}
            </span>
          </>
        );

        return (
          <li key={number} className="flex items-start">
            {index > 0 && (
              <span
                aria-hidden
                className={cn(
                  "mx-2 mt-[18px] h-0.5 w-14 rounded-full transition-colors sm:mx-3 sm:w-28",
                  step > 1 ? "bg-brand-400" : "bg-border",
                )}
              />
            )}
            {number === 1 && step === 2 ? (
              <button
                type="button"
                onClick={onGoToDelivery}
                className="flex w-20 cursor-pointer flex-col items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                {content}
              </button>
            ) : (
              <div
                aria-current={isCurrent ? "step" : undefined}
                className="flex w-20 flex-col items-center"
              >
                {content}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
