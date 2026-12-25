"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

import { cn } from "@/lib/utils";

/** Botão quadrado cinza da barra (voltar, atualizar). 40px de toque. */
export function MobilePageBarButton({
  label,
  className,
  children,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label" | "title"> & {
  label: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-muted text-foreground transition-colors hover:bg-muted/70 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

interface MobilePageBarProps {
  title: string;
  /** Botões à direita do título (ex.: atualizar em Meus pedidos). */
  actions?: ReactNode;
}

/**
 * Topo das telas do cliente no celular (Meus pedidos, Carrinho, Perfil):
 * voltar + título, numa barra branca fixa. Só abaixo de `md`, a mesma
 * largura em que aparece a barra de baixo; no PC a tela segue com o
 * `MainHeader` e o título no conteúdo.
 *
 * `fixed` e não `sticky`: o `AnimatedBackground` dessas telas tem
 * `overflow-hidden`, que impede o `sticky` de grudar. O conteúdo da tela
 * desce 72px no celular para não ficar embaixo dela.
 */
export function MobilePageBar({ title, actions }: MobilePageBarProps) {
  const router = useRouter();

  return (
    <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-3 bg-card px-4 shadow-sm md:hidden print:hidden">
      <MobilePageBarButton label="Voltar" onClick={() => router.back()}>
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
      </MobilePageBarButton>
      <h1 className="min-w-0 flex-1 truncate text-[17px] font-extrabold tracking-[-0.01em] text-foreground">
        {title}
      </h1>
      {actions}
    </div>
  );
}
