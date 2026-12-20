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

  return (
    <div
      role="alert"
      className="border-b-4 border-red-400 bg-red-50 px-4 py-5 text-red-950 dark:border-red-800 dark:bg-red-950 dark:text-red-50"
    >
      <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex-1">
          <p className="text-[20px] font-extrabold leading-tight">
            O servidor do Beara caiu
          </p>
          <p className="mt-1 text-[15px] leading-snug">
            {count === 0
              ? "Não havia pedidos em aberto quando a cópia foi salva neste aparelho."
              : `${count} ${count === 1 ? "pedido em aberto está salvo" : "pedidos em aberto estão salvos"} neste aparelho.`}{" "}
            Por segurança, o endereço e o telefone do cliente não ficam salvos.
          </p>
        </div>
        <Link
          href={SAVED_ORDERS_PATH}
          className="rounded-lg bg-red-700 px-4 py-3 text-[15px] font-bold text-white hover:bg-red-800 dark:bg-red-200 dark:text-red-950"
        >
          Ver pedidos salvos
        </Link>
      </div>
    </div>
  );
}
