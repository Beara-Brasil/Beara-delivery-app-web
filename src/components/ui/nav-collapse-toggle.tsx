"use client";

import { ChevronLeft } from "lucide-react";

import { useNavCollapsed } from "@/hooks/use-nav-collapsed";
import { cn } from "@/lib/utils";

/**
 * Botão de recolher o menu lateral do PC: redondo, preso na borda direita do
 * menu, na altura do logo. A seta aponta para onde o menu vai e gira quando
 * ele recolhe; no hover fica laranja.
 *
 * Só aparece no lg+: entre md e lg o menu do cliente já fica só com ícones,
 * e o da gestão vira gaveta. Quem chama posiciona no eixo vertical
 * (`className`, ex.: "top-5") e precisa de um pai posicionado.
 */
export function NavCollapseToggle({ className }: { className?: string }) {
  const { collapsed, toggle } = useNavCollapsed();
  const label = collapsed ? "Expandir menu" : "Recolher menu";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-expanded={!collapsed}
      aria-label={label}
      title={label}
      className={cn(
        "group absolute -right-3 z-10 hidden h-6 w-6 cursor-pointer items-center justify-center rounded-full lg:flex",
        "border border-border bg-card text-muted-foreground shadow-[0_2px_8px_rgba(16,18,22,.12)]",
        "transition-[transform,background-color,border-color,color,box-shadow] duration-200 ease-out",
        "hover:scale-110 hover:border-brand-500 hover:bg-brand-500 hover:text-white hover:shadow-[0_4px_12px_var(--tw-shadow-color)] hover:shadow-brand-500/40",
        "active:scale-95",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-card",
        className,
      )}
    >
      <ChevronLeft
        aria-hidden
        className="h-3.5 w-3.5 transition-transform duration-300 ease-out nav-collapsed:rotate-180"
      />
    </button>
  );
}
