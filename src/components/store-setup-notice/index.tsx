"use client";

import { Check, ChevronRight, CircleCheck } from "lucide-react";
import Link from "next/link";
import { useState, type MouseEvent } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { useStoreSetup } from "@/hooks/use-store-setup";
import { formatMissingSteps, type StoreSetupStep } from "@/lib/store-setup";
import { cn } from "@/lib/utils";
import { useSetupLocatorStore } from "@/stores/setup-locator-store";

interface StoreSetupNoticeProps {
  /**
   * Na página de uma loja: só mostra se ela for a loja de quem está logado.
   * Nas telas de gestão fica de fora (a loja é sempre a da pessoa).
   */
  storeId?: string;
  /** `bar`: faixa de ponta a ponta (gestão). `card`: bloco arredondado (loja). */
  variant?: "bar" | "card";
  className?: string;
}

/**
 * Aviso "Cadastro incompleto" para dono, gerente e admin: diz o que falta
 * e abre a lista de passos com o atalho para cada tela.
 *
 * Não diz que a loja está oculta: o back mostra na home toda loja ativa,
 * mesmo com o cadastro incompleto (ver docs/decisoes.md).
 */
export function StoreSetupNotice({
  storeId,
  variant = "bar",
  className,
}: StoreSetupNoticeProps) {
  const setup = useStoreSetup();
  const [open, setOpen] = useState(false);

  if (!setup) return null;
  if (storeId && storeId !== setup.companyId) return null;

  const hasPending = setup.pendingCount > 0;
  // Fechada e sem pendência, não há o que mostrar. Aberta, a janela fica
  // para mostrar o "Tudo pronto!" se o último passo acabou de ser feito.
  if (!hasPending && !open) return null;

  return (
    <>
      {hasPending && (
        // Uma linha só, em qualquer largura: no celular a lista do que falta
        // vira a contagem, para não quebrar em três linhas. A faixa inteira
        // é o botão (alvo grande de toque, visual fino). O destaque vem da
        // cor, do "!" e do botão laranja, sem animação: elemento fixo não
        // leva animação infinita (docs/regras-de-codigo.md).
        <div
          role="status"
          className={cn(
            "overflow-hidden border-amber-300 bg-amber-100 text-amber-950 print:hidden dark:border-amber-700 dark:bg-amber-900/50 dark:text-amber-50",
            variant === "bar" ? "border-b" : "rounded-lg border",
            className,
          )}
        >
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={cn(
              "group flex min-h-10 w-full cursor-pointer items-center gap-2.5 py-1.5 text-left text-[13px] leading-tight transition-colors hover:bg-amber-200/60 dark:hover:bg-amber-900/70",
              variant === "bar" ? "px-3 lg:px-8" : "px-3",
            )}
          >
            <span
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500 text-[12px] leading-none font-extrabold text-white dark:bg-amber-400 dark:text-amber-950"
              aria-hidden="true"
            >
              !
            </span>
            <span className="min-w-0 flex-1 truncate">
              <strong className="font-bold">Cadastro incompleto</strong>
              <span className="text-amber-900/80 dark:text-amber-100/80">
                {" · "}
                <span className="sm:hidden">
                  falta {setup.pendingCount}{" "}
                  {setup.pendingCount === 1 ? "passo" : "passos"}
                </span>
                <span className="hidden sm:inline">
                  falta {formatMissingSteps(setup.steps)}
                </span>
              </span>
            </span>
            <span className="inline-flex h-7 shrink-0 items-center gap-0.5 rounded-full bg-primary px-3 text-xs font-bold text-primary-foreground shadow-sm transition-colors group-hover:bg-primary/90">
              Concluir
              {/* Em tela muito estreita sai a seta, para o texto caber. */}
              <ChevronRight
                className="h-3.5 w-3.5 max-[380px]:hidden"
                aria-hidden="true"
              />
            </span>
          </button>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md gap-0 p-0">
          {hasPending ? (
            <>
              <div className="px-5 pt-5 pr-12">
                <DialogTitle className="text-lg leading-tight font-extrabold">
                  Falta pouco para completar o cadastro
                </DialogTitle>
                <DialogDescription className="mt-1 text-sm">
                  Conclua os passos abaixo para começar a receber pedidos.
                </DialogDescription>
              </div>

              <div className="flex items-center gap-3 px-5 pt-4 pb-3">
                <div
                  className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
                  role="progressbar"
                  aria-label="Passos concluídos"
                  aria-valuemin={0}
                  aria-valuemax={setup.steps.length}
                  aria-valuenow={setup.doneCount}
                >
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-[width] duration-300"
                    style={{
                      width: `${Math.round((setup.doneCount / setup.steps.length) * 100)}%`,
                    }}
                  />
                </div>
                <span className="text-[13px] font-bold whitespace-nowrap">
                  {setup.doneCount} de {setup.steps.length} concluídos
                </span>
              </div>

              <ul className="flex flex-col gap-1.5 px-3 pb-3">
                {setup.steps.map((step) => (
                  <StepRow
                    key={step.id}
                    step={step}
                    onNavigate={() => setOpen(false)}
                  />
                ))}
              </ul>
            </>
          ) : (
            <div className="flex flex-col items-center gap-3 px-6 pt-7 pb-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50">
                <CircleCheck className="h-7 w-7" aria-hidden="true" />
              </div>
              <DialogTitle className="text-xl font-extrabold">
                Tudo pronto!
              </DialogTitle>
              <DialogDescription className="-mt-1 text-sm">
                O cadastro da sua loja está completo.
              </DialogDescription>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="mt-1 h-11 w-full cursor-pointer rounded-xl bg-primary text-[15px] font-bold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Fechar
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function StepRow({
  step,
  onNavigate,
}: {
  step: StoreSetupStep;
  onNavigate: () => void;
}) {
  const locate = useSetupLocatorStore((state) => state.locate);

  const handleClick = (event: MouseEvent) => {
    onNavigate();
    // Abrindo em outra aba, esta fica onde está: nada para mostrar aqui.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    locate(step);
  };

  return (
    <li
      className={cn(
        "flex items-center gap-3 rounded-xl p-3",
        step.done ? "bg-muted/60" : "bg-amber-50 dark:bg-amber-950/30",
      )}
    >
      {step.done ? (
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      ) : (
        <span
          className="h-6 w-6 shrink-0 rounded-full border-2 border-dashed border-amber-400 dark:border-amber-600"
          aria-hidden="true"
        />
      )}

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "text-sm leading-snug",
            step.done ? "font-semibold text-muted-foreground" : "font-bold",
          )}
        >
          {step.title}
        </p>
        {!step.done && (
          <p className="mt-0.5 text-xs leading-snug text-muted-foreground">
            {step.canComplete
              ? step.description
              : "Só o dono ou o admin pode fazer este passo."}
          </p>
        )}
      </div>

      {step.done ? (
        <span className="pr-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
          Concluído
        </span>
      ) : (
        step.canComplete && (
          <Link
            href={step.href}
            onClick={handleClick}
            className="inline-flex h-9 shrink-0 items-center rounded-lg bg-primary px-3.5 text-[13px] font-bold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {step.cta}
          </Link>
        )
      )}
    </li>
  );
}
