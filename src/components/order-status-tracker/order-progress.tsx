import {
  Bike,
  ChefHat,
  CircleCheck,
  ClipboardCheck,
  CreditCard,
  PackageCheck,
  Store,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const STEP_ICONS: Record<string, LucideIcon> = {
  "Aguardando pagamento": CreditCard,
  Confirmado: ClipboardCheck,
  "Em preparo": ChefHat,
  Pronto: PackageCheck,
  "A caminho": Bike,
  "Pronto para retirada": Store,
  Entregue: CircleCheck,
  Retirado: CircleCheck,
};

/**
 * Linha do tempo do pedido em forma de barra: o trecho feito é uma linha
 * cheia que termina num marcador com o ícone da etapa atual, e o que falta
 * fica pontilhado. Embaixo, cada etapa com ícone e nome; no centro, o título
 * e a descrição da etapa atual. Não tem "anterior/próximo": quem avança o
 * pedido é a loja.
 */
export function OrderProgress({
  steps,
  step,
  title,
  description,
  estimatedTime,
}: {
  steps: readonly string[];
  /** Índice da etapa atual (0 = primeira). */
  step: number;
  /** Sem título, fica só a barra e as etapas (card de Meus pedidos). */
  title?: string;
  description?: string;
  estimatedTime?: string | null;
}) {
  const total = steps.length;
  const current = Math.min(Math.max(step, 0), total - 1);
  const isFinished = current === total - 1;
  const percent = total > 1 ? (current / (total - 1)) * 100 : 100;
  // A linha vai do centro da primeira coluna ao centro da última, para o
  // marcador ficar em cima do nome de cada etapa.
  const inset = `${50 / total}%`;
  const ActiveIcon = isFinished
    ? CircleCheck
    : (STEP_ICONS[steps[current]] ?? ClipboardCheck);

  return (
    <div>
      <div
        className="relative h-6"
        style={{ marginLeft: inset, marginRight: inset }}
        role="progressbar"
        aria-label="Andamento do pedido"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={current + 1}
        aria-valuetext={`${steps[current]}, etapa ${current + 1} de ${total}`}
      >
        {/* O que falta: pontilhado. */}
        <div
          aria-hidden
          className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 bg-[radial-gradient(circle,var(--color-muted-foreground)_1px,transparent_1.5px)] bg-[length:6px_4px] bg-repeat-x opacity-50"
        />
        {/* O que foi feito: linha cheia. */}
        <div
          aria-hidden
          className="absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-success transition-[width] duration-700 ease-out motion-reduce:transition-none"
          style={{ width: `${percent}%` }}
        />
        {/* Marcador da etapa atual. */}
        <div
          aria-hidden
          className="absolute top-1/2 flex h-6 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-md bg-success text-white shadow-sm ring-4 ring-success/15 transition-[left] duration-700 ease-out motion-reduce:transition-none"
          style={{ left: `${percent}%` }}
        >
          <ActiveIcon className="h-3.5 w-3.5" strokeWidth={2.25} />
        </div>
      </div>

      <ol
        className="mt-3 grid"
        style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
      >
        {steps.map((label, index) => {
          const Icon = STEP_ICONS[label] ?? ClipboardCheck;
          const state =
            index < current || (isFinished && index === current)
              ? "done"
              : index === current
                ? "active"
                : "upcoming";

          return (
            <li
              key={label}
              aria-current={state === "active" ? "step" : undefined}
              className={cn(
                // Ícone sempre em cima do nome: com o ícone ao lado, um nome que
                // quebra em duas linhas ("Pronto para retirada") deixava o
                // ícone solto e fora do eixo do marcador.
                "flex flex-col items-center gap-1 px-0.5 text-center",
                state === "upcoming"
                  ? "text-muted-foreground/70"
                  : "text-foreground",
              )}
            >
              <Icon
                aria-hidden
                className={cn(
                  "h-4 w-4 shrink-0",
                  state === "active" && "text-success",
                )}
              />
              <span
                className={cn(
                  "max-w-[9rem] text-balance text-[11px] leading-tight sm:text-xs",
                  state === "active" ? "font-bold" : "font-medium",
                )}
              >
                {label}
                {state === "done" && (
                  <span className="sr-only"> (concluída)</span>
                )}
              </span>
            </li>
          );
        })}
      </ol>

      {title && (
        <div className="mt-5 text-center" aria-live="polite">
          <p className="text-sm font-bold text-foreground">{title}</p>
          {description && (
            <p className="mx-auto mt-1 max-w-md text-xs font-medium leading-relaxed text-muted-foreground">
              {description}
            </p>
          )}
          {estimatedTime && !isFinished && (
            <p className="mt-1.5 text-xs font-semibold text-foreground">
              Tempo estimado: {estimatedTime}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
