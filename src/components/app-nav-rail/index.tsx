"use client";

import {
  FileText,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Store,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { BearDeliveryLogo } from "@/components/ui/bear-delivery-logo";
import { useAuth } from "@/contexts/auth-provider";
import { useAppNavItems } from "@/hooks/use-app-nav-items";
import { useNavCollapsed } from "@/hooks/use-nav-collapsed";
import { cn } from "@/lib/utils";

/**
 * Menu lateral do PC nas telas do cliente: os mesmos destinos da barra de
 * baixo do celular (useAppNavItems), que some a partir de md.
 *
 * Vai do topo ao fim da tela, com o logo em cima: ícone e nome aberto, só o
 * ícone recolhido. O MainHeader começa ao lado (left = --app-rail) e não
 * repete o logo no PC. Largura em --app-rail (globals.css): entre md e lg
 * fica sempre só com ícones; no lg+ a pessoa recolhe ou abre, e a escolha
 * vale também para o menu da gestão.
 *
 * Nas telas com este menu, o cabeçalho esconde no PC o hambúrguer e os
 * atalhos de Carrinho e Pedidos (MainHeader): o que só existia no hambúrguer
 * (cadastrar restaurante, termos, sair) fica no rodapé daqui. O "Entrar" do
 * visitante fica só no cabeçalho, onde a pessoa procura.
 */
export function AppNavRail() {
  const { items, activeId, navigate, cartCount } = useAppNavItems({
    allWorkspaces: true,
  });
  const { collapsed, toggle } = useNavCollapsed();
  const { logout } = useAuth();
  const router = useRouter();
  // A conta (role) vem do store, que só existe no navegador: os itens
  // entram depois de montar, como na barra de baixo. O espaço do menu já
  // vem no HTML do servidor, então nada pula.
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Rótulo some quando recolhido, e sempre entre md e lg.
  const hideWhenNarrow = "max-lg:sr-only nav-collapsed:sr-only";

  const navItems = items.filter((item) => item.id !== "login");
  const isGuest = items.some((item) => item.id === "login");
  const isClient = items.some((item) => item.id === "orders");

  const footerLinks: Array<{
    label: string;
    icon: LucideIcon;
    onClick: () => void;
  }> = isGuest
    ? []
    : [
        // Logado como cliente: direto pro formulário, que cadastra o
        // restaurante na própria conta (LDMF-295).
        ...(isClient
          ? [
              {
                label: "Cadastrar meu restaurante",
                icon: Store,
                onClick: () => router.push("/restaurant-register"),
              },
            ]
          : []),
        {
          label: "Termos e privacidade",
          icon: FileText,
          onClick: () => router.push("/legal"),
        },
        {
          label: "Sair da conta",
          icon: LogOut,
          onClick: () => {
            logout();
            router.push("/");
          },
        },
      ];

  return (
    <aside
      aria-label="Menu principal"
      className="fixed bottom-0 left-0 top-0 z-40 hidden w-(--app-rail) flex-col border-r border-border bg-card transition-[width] duration-200 ease-out md:flex print:hidden"
    >
      {/* Mesma altura do MainHeader (h-16), para o logo alinhar com ele. */}
      <div className="flex h-16 shrink-0 items-center px-[18px] max-lg:justify-center max-lg:px-0 nav-collapsed:justify-center nav-collapsed:px-0">
        <Link
          href="/"
          aria-label="Beara Delivery - início"
          className="flex shrink-0 items-center"
        >
          <BearDeliveryLogo wordmarkClassName="max-lg:hidden nav-collapsed:hidden" />
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4 pt-2">
        <ul className="space-y-1.5">
          {isMounted &&
            navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeId === item.id;
              const count = item.badge ? cartCount : 0;

              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => navigate(item)}
                    aria-current={isActive ? "page" : undefined}
                    title={item.label}
                    className={cn(
                      "relative flex h-10 w-full cursor-pointer items-center gap-3 rounded-[14px] px-3 text-[13px] font-semibold transition-colors",
                      "max-lg:justify-center max-lg:px-0 nav-collapsed:justify-center nav-collapsed:px-0",
                      isActive
                        ? "bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300"
                        : "text-foreground/80 hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-[18px] w-[18px] shrink-0",
                        isActive
                          ? "text-brand-600 dark:text-brand-300"
                          : "text-muted-foreground",
                      )}
                    />
                    <span className={cn("truncate", hideWhenNarrow)}>
                      {item.label}
                    </span>
                    {count > 0 && (
                      <>
                        <span
                          aria-label={`${count} ${count === 1 ? "item" : "itens"}`}
                          className={cn(
                            "ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-500 px-1.5 text-[11px] font-bold text-white",
                            "max-lg:hidden nav-collapsed:hidden",
                          )}
                        >
                          {count}
                        </span>
                        {/* Recolhido: só um ponto sobre o ícone. */}
                        <span
                          aria-hidden
                          className="absolute right-3.5 top-2 hidden h-2 w-2 rounded-full bg-brand-500 ring-2 ring-card max-lg:block nav-collapsed:block"
                        />
                      </>
                    )}
                  </button>
                </li>
              );
            })}
        </ul>
      </nav>

      {isMounted && footerLinks.length > 0 && (
        <ul className="shrink-0 space-y-0.5 border-t border-border px-3 py-2.5">
          {footerLinks.map(({ label, icon: Icon, onClick }) => (
            <li key={label}>
              <button
                type="button"
                onClick={onClick}
                title={label}
                className="flex h-9 w-full cursor-pointer items-center gap-3 rounded-[10px] px-3 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground max-lg:justify-center max-lg:px-0 nav-collapsed:justify-center nav-collapsed:px-0"
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className={cn("truncate", hideWhenNarrow)}>{label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="hidden shrink-0 border-t border-border px-3 py-2.5 lg:block">
        <button
          type="button"
          onClick={toggle}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
          title={collapsed ? "Expandir menu" : "Recolher menu"}
          className="flex h-[38px] w-full cursor-pointer items-center gap-2 rounded-[10px] px-3 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground nav-collapsed:justify-center nav-collapsed:px-0"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4 shrink-0" />
          ) : (
            <PanelLeftClose className="h-4 w-4 shrink-0" />
          )}
          <span className="nav-collapsed:sr-only">Recolher menu</span>
        </button>
      </div>
    </aside>
  );
}
