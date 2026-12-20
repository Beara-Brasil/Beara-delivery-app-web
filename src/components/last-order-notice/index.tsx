"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { isBottomBarHidden } from "@/constants/bottom-bar-routes";
import { useBackendDown } from "@/hooks/use-backend-down";
import { cn } from "@/lib/utils";
import { readRecentOrders, type LastOrder } from "@/lib/last-order";
import { useAuthStore } from "@/stores/auth-store";

export const LAST_ORDER_PATH = "/last-order";

/**
 * Faixa fixa no rodapé de qualquer tela quando o back cai e há um pedido
 * salvo neste aparelho: leva à página de emergência (`/last-order`), que
 * mostra o pedido sem precisar do back. Sem pedido salvo, ou com o back no
 * ar, não aparece nada.
 *
 * Fica embaixo, logo acima da barra de navegação do celular: no topo, o
 * cabeçalho fixo cobria a faixa.
 */
export function LastOrderNotice() {
  const pathname = usePathname();
  const backendDown = useBackendDown();
  const viewerId = useAuthStore((state) => state.user?.id ?? null);
  const [orders, setOrders] = useState<LastOrder[]>([]);

  // Lê de novo quando o back cai: o pedido pode ter sido salvo depois da
  // montagem (o checkout salva sem recarregar a página).
  useEffect(() => {
    setOrders(backendDown ? readRecentOrders(viewerId) : []);
  }, [backendDown, viewerId]);

  if (!backendDown || orders.length === 0 || pathname === LAST_ORDER_PATH) {
    return null;
  }
  const [latest] = orders;

  return (
    <div
      role="status"
      className={cn(
        "fixed inset-x-0 z-[60] border-t border-amber-300 bg-amber-50 px-4 py-3 text-amber-950 shadow-lg md:bottom-0 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-50",
        // Acima da barra de navegação do celular, quando a tela tem uma.
        isBottomBarHidden(pathname)
          ? "bottom-[env(safe-area-inset-bottom)]"
          : "bottom-[calc(4rem+env(safe-area-inset-bottom))]",
      )}
    >
      <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-2">
        <p className="flex-1 text-[14px] leading-snug">
          {orders.length === 1 ? (
            <>
              O Beara está fora do ar agora. Seu pedido na{" "}
              <strong>{latest.store.name}</strong> está salvo neste aparelho.
            </>
          ) : (
            <>
              O Beara está fora do ar agora. Seus {orders.length} pedidos
              recentes estão salvos neste aparelho.
            </>
          )}
        </p>
        <Link
          href={LAST_ORDER_PATH}
          className="rounded-lg bg-amber-900 px-3 py-2 text-[13px] font-bold text-white hover:bg-amber-800 dark:bg-amber-200 dark:text-amber-950"
        >
          {orders.length === 1 ? "Ver meu pedido" : "Ver meus pedidos"}
        </Link>
      </div>
    </div>
  );
}
