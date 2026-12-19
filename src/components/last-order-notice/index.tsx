"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { useBackendDown } from "@/hooks/use-backend-down";
import { readLastOrder, type LastOrder } from "@/lib/last-order";
import { useAuthStore } from "@/stores/auth-store";

export const LAST_ORDER_PATH = "/last-order";

/**
 * Faixa no topo de qualquer tela quando o back cai e há um pedido salvo
 * neste aparelho: leva à página de emergência (`/last-order`), que mostra o
 * pedido sem precisar do back. Sem pedido salvo, ou com o back no ar, não
 * aparece nada.
 */
export function LastOrderNotice() {
  const pathname = usePathname();
  const backendDown = useBackendDown();
  const viewerId = useAuthStore((state) => state.user?.id ?? null);
  const [order, setOrder] = useState<LastOrder | null>(null);

  // Lê de novo quando o back cai: o pedido pode ter sido salvo depois da
  // montagem (o checkout salva sem recarregar a página).
  useEffect(() => {
    setOrder(backendDown ? readLastOrder(viewerId) : null);
  }, [backendDown, viewerId]);

  if (!backendDown || !order || pathname === LAST_ORDER_PATH) return null;

  return (
    <div
      role="status"
      className="border-b border-amber-300 bg-amber-50 px-4 py-3 text-amber-950 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-50"
    >
      <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-2">
        <p className="flex-1 text-[14px] leading-snug">
          O Beara está fora do ar agora. Seu último pedido na{" "}
          <strong>{order.store.name}</strong> está salvo neste aparelho.
        </p>
        <Link
          href={LAST_ORDER_PATH}
          className="rounded-lg bg-amber-900 px-3 py-2 text-[13px] font-bold text-white hover:bg-amber-800 dark:bg-amber-200 dark:text-amber-950"
        >
          Ver meu pedido
        </Link>
      </div>
    </div>
  );
}
