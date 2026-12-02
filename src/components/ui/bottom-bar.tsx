"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { isBottomBarHidden } from "@/constants/bottom-bar-routes";
import { type AppNavItem, useAppNavItems } from "@/hooks/use-app-nav-items";

interface BottomBarProps {
  activeTab?: string;
}

/**
 * Navegação do celular. Os destinos vêm de useAppNavItems, a mesma lista do
 * menu lateral do PC (AppNavRail).
 *
 * Quem administra o restaurante enxerga cinco áreas, e a barra tem três
 * colunas - só a área principal entra aqui; as outras ficam no menu do
 * cabeçalho e no menu lateral, que são listas verticais e comportam.
 */
export function BottomBar({ activeTab }: BottomBarProps) {
  const pathname = usePathname();
  const { items: tabs, activeId, navigate, cartCount: totalItems } =
    useAppNavItems();
  const [isMounted, setIsMounted] = useState(false);

  const currentTab = activeTab || activeId;

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return null;
  }

  // Mesma fonte de verdade do padding reservado pelo AppFrame.
  if (isBottomBarHidden(pathname)) {
    return null;
  }

  const gridCols = tabs.length === 4 ? "grid-cols-4" : "grid-cols-3";

  const handleNavigate = (tab: AppNavItem) => navigate(tab);

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden">
      <div className={`grid h-16 ${gridCols}`}>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNavigate(tab)}
              className={`relative flex flex-col items-center justify-center gap-1 transition-all ${isActive ? "text-brand-500" : "text-muted-foreground"
                }`}
              aria-label={tab.label}
              aria-current={isActive ? "page" : undefined}
            >
              {tab.badge && (
                <span className="absolute right-1/4 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-brand-500 text-[10px] font-bold text-white">
                  {totalItems}
                </span>
              )}
              {/* Pedidos em andamento (ML-03). */}
              {!tab.badge && (tab.count ?? 0) > 0 && (
                <span
                  aria-label={`${tab.count} ${tab.count === 1 ? "pedido em andamento" : "pedidos em andamento"}`}
                  className="absolute right-1/4 top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white"
                >
                  {tab.count}
                </span>
              )}

              <Icon
                className={`h-5 w-5 transition-transform ${isActive ? "scale-110" : ""
                  }`}
              />

              <span
                className={`text-[10px] ${isActive ? "font-semibold" : "font-medium"
                  }`}
              >
                {tab.label}
              </span>

              {isActive && (
                <div className="absolute left-1/2 top-0 h-1 w-12 -translate-x-1/2 rounded-b-full bg-brand-500" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
