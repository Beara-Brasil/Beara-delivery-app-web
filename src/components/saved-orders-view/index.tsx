"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { KITCHEN_COLUMN_BY_STATUS } from "@/components/kitchen/types";
import { useBackendDown } from "@/hooks/use-backend-down";
import {
  readTeamOrders,
  summarizeTeamPayments,
  type TeamOrder,
  type TeamOrdersSnapshot,
  type TeamOrdersViewer,
} from "@/lib/team-offline-orders";
import { useAuthStore } from "@/stores/auth-store";
import { formatCurrency } from "@/utils/format-currency";

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const day = date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  const time = date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return `${day} às ${time}`;
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function orderTitle(order: TeamOrder): string {
  return order.orderNumber ? `Pedido nº ${order.orderNumber}` : "Pedido sem número";
}

function OrderCard({ order }: { order: TeamOrder }) {
  const statusLabel = KITCHEN_COLUMN_BY_STATUS[order.status]?.label ?? order.status;

  return (
    <li className="rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[18px] font-extrabold">{orderTitle(order)}</h3>
        <span className="text-[13px] font-semibold text-muted-foreground">
          {statusLabel} · feito às {formatTime(order.createdAt)}
        </span>
      </div>
      <p className="mt-1 text-[14px] font-semibold">
        {order.fulfillmentType === "PICKUP" ? "Retirada na loja" : "Entrega"}
      </p>

      <ul className="mt-3 divide-y divide-border border-y border-border">
        {order.lines.map((line, index) => (
          <li key={`${order.id}-${index}`} className="py-2 text-[15px]">
            <div className="flex items-start justify-between gap-4">
              <p className="font-semibold">
                {line.quantity}× {line.name}
              </p>
              <span className="shrink-0 font-semibold">{formatCurrency(line.lineTotal)}</span>
            </div>
            {line.extras.length > 0 && (
              <p className="text-[13px] text-muted-foreground">
                {line.extras.map((extra) => extra.label).join(" · ")}
              </p>
            )}
            {line.note && (
              <p className="text-[13px] font-semibold text-amber-700 dark:text-amber-300">
                Obs.: {line.note}
              </p>
            )}
          </li>
        ))}
      </ul>

      {order.note && (
        <p className="mt-2 text-[14px] font-semibold text-amber-700 dark:text-amber-300">
          Obs. do pedido: {order.note}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-end justify-between gap-2 text-[14px]">
        <p>
          <span className="font-semibold">{order.payment.title}</span>
          {order.payment.detail && <span> · {order.payment.detail}</span>}
        </p>
        <p className="text-[17px] font-extrabold">{formatCurrency(order.total)}</p>
      </div>
    </li>
  );
}

/**
 * Pedidos em aberto da loja salvos neste aparelho
 * (src/lib/team-offline-orders.ts). Não chama o back, então abre mesmo com
 * ele fora do ar. Só leitura: nada feito aqui chega ao sistema.
 */
export function SavedOrdersView() {
  const backendDown = useBackendDown();
  const role = useAuthStore((state) => state.user?.role);
  const companyId = useAuthStore((state) => state.user?.companyId ?? null);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [snapshot, setSnapshot] = useState<TeamOrdersSnapshot | null>(null);
  const [loaded, setLoaded] = useState(false);

  // localStorage só existe no navegador: lê depois de montar, para o HTML do
  // servidor e o da primeira pintura serem iguais.
  useEffect(() => {
    const viewer: TeamOrdersViewer | null = isAuthenticated ? { role, companyId } : null;
    setSnapshot(readTeamOrders(viewer));
    setLoaded(true);
  }, [isAuthenticated, role, companyId]);

  const totals = snapshot ? summarizeTeamPayments(snapshot.orders) : [];
  const grandTotal = totals.reduce((sum, item) => sum + item.total, 0);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 text-foreground">
      <Link
        href="/"
        className="text-[13px] font-semibold text-brand-600 hover:underline dark:text-brand-400"
      >
        ← Voltar para o início
      </Link>

      <section
        role="alert"
        className="mt-4 rounded-2xl border-4 border-red-400 bg-red-50 p-5 text-red-950 dark:border-red-800 dark:bg-red-950 dark:text-red-50"
      >
        <h1 className="text-[28px] font-extrabold leading-tight">
          {backendDown ? "O servidor do Beara caiu" : "Pedidos salvos neste aparelho"}
        </h1>
        <div className="mt-3 space-y-2 text-[16px] leading-relaxed">
          <p>
            {backendDown
              ? "Enquanto o sistema não volta, use esta lista para preparar e cobrar os pedidos que já estavam em aberto."
              : "Esta é a cópia que a loja usa quando o servidor do Beara cai. Com o sistema no ar, use a tela da Cozinha."}
          </p>
          <p className="font-bold">
            Por segurança, o endereço e o telefone do cliente não ficam salvos
            neste aparelho.
          </p>
          <p>
            O cliente pode esperar o sistema voltar ou entrar em contato com a
            loja pelo número dela. Pedidos novos feitos durante a queda não
            aparecem aqui, e o que for feito nesta lista não chega ao sistema.
          </p>
        </div>
      </section>

      {loaded && !snapshot && (
        <p className="mt-6 text-[15px] text-muted-foreground">
          Nenhuma cópia de pedidos da loja salva neste aparelho nas últimas 12
          horas. A cópia é salva enquanto a tela da Cozinha ou a de Pedidos do
          Financeiro está aberta.
        </p>
      )}

      {snapshot && (
        <>
          <p className="mt-4 text-[14px] text-muted-foreground">
            Cópia salva em {formatDateTime(snapshot.savedAt)}.
          </p>

          <section className="mt-6">
            <h2 className="text-[22px] font-extrabold">Cozinha</h2>
            {snapshot.orders.length === 0 ? (
              <p className="mt-2 text-[15px] text-muted-foreground">
                Não havia pedidos em aberto quando a cópia foi salva.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {snapshot.orders.map((order) => (
                  <OrderCard key={order.id} order={order} />
                ))}
              </ul>
            )}
          </section>

          {snapshot.orders.length > 0 && (
            <section className="mt-8">
              <h2 className="text-[22px] font-extrabold">Caixa</h2>
              <p className="mt-1 text-[14px] text-muted-foreground">
                Soma dos pedidos em aberto por forma de pagamento.
              </p>
              <table className="mt-3 w-full text-[15px]">
                <thead>
                  <tr className="border-b border-border text-left text-[13px] text-muted-foreground">
                    <th className="py-2 font-semibold">Pagamento</th>
                    <th className="py-2 text-right font-semibold">Pedidos</th>
                    <th className="py-2 text-right font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {totals.map((item) => (
                    <tr key={item.group} className="border-b border-border">
                      <td className="py-2">{item.group}</td>
                      <td className="py-2 text-right">{item.count}</td>
                      <td className="py-2 text-right font-semibold">
                        {formatCurrency(item.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td className="py-2 font-extrabold">Total</td>
                    <td className="py-2 text-right font-extrabold">
                      {snapshot.orders.length}
                    </td>
                    <td className="py-2 text-right font-extrabold">
                      {formatCurrency(Math.round(grandTotal * 100) / 100)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </section>
          )}
        </>
      )}
    </main>
  );
}
