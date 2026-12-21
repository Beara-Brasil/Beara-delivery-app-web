"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { useBackendDown } from "@/hooks/use-backend-down";
import {
  readTeamOrders,
  type TeamOrdersSnapshot,
  type TeamOrdersViewer,
} from "@/lib/team-offline-orders";
import { useAuthStore } from "@/stores/auth-store";

export const SAVED_ORDERS_PATH = "/saved-orders";

/**
 * Faixa grande no topo de qualquer tela quando o back cai e há pedidos da
 * loja salvos neste aparelho: leva à `/saved-orders`, que mostra a cópia sem
 * precisar do back. Aparece também com a equipe deslogada (o boot desloga
 * quando o back cai e manda para o início). Sem cópia, ou com o back no ar,
 * não aparece nada.
 */
export function TeamOrdersNotice() {
  const pathname = usePathname();
  const backendDown = useBackendDown();
  const role = useAuthStore((state) => state.user?.role);
  const companyId = useAuthStore((state) => state.user?.companyId ?? null);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [snapshot, setSnapshot] = useState<TeamOrdersSnapshot | null>(null);

  // Lê de novo quando o back cai: a cópia é salva sem recarregar a página.
  useEffect(() => {
    const viewer: TeamOrdersViewer | null = isAuthenticated ? { role, companyId } : null;
    setSnapshot(backendDown ? readTeamOrders(viewer) : null);
  }, [backendDown, isAuthenticated, role, companyId]);

  if (!backendDown || !snapshot || pathname === SAVED_ORDERS_PATH) return null;

  const count = snapshot.orders.length;

  // Uma linha só: a explicação inteira (endereço e telefone não salvos) fica
  // na página, para a faixa não tampar a tela de quem está trabalhando.
  return (
    <div
      role="alert"
      className="border-b-2 border-red-400 bg-red-50 px-4 py-2 text-red-950 dark:border-red-800 dark:bg-red-950 dark:text-red-50"
    >
      <div className="mx-auto flex max-w-4xl items-center gap-3">
        <p className="min-w-0 flex-1 truncate text-[14px] leading-snug">
          <strong>Servidor fora do ar.</strong>{" "}
          {count === 0
            ? "Nenhum pedido em aberto salvo."
            : `${count} ${count === 1 ? "pedido salvo" : "pedidos salvos"} neste aparelho.`}
        </p>
        <Link
          href={SAVED_ORDERS_PATH}
          className="shrink-0 rounded-lg bg-red-700 px-3 py-1.5 text-[13px] font-bold text-white hover:bg-red-800 dark:bg-red-200 dark:text-red-950"
        >
          Ver pedidos
        </Link>
      </div>
    </div>
  );
}
