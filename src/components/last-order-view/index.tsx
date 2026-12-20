"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useBackendDown } from "@/hooks/use-backend-down";
import { readRecentOrders, type LastOrder } from "@/lib/last-order";
import { useAuthStore } from "@/stores/auth-store";
import { formatCurrency } from "@/utils/format-currency";

function formatSavedAt(savedAt: string): string {
  const date = new Date(savedAt);
  if (Number.isNaN(date.getTime())) return "";
  const day = date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  });
  const time = date.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${day} às ${time}`;
}

function itemsTotal(order: LastOrder): number {
  return order.items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
}

/** Pedido salvo antes de a taxa existir no aparelho fica como "não informada". */
function deliveryFeeText(fee: LastOrder["deliveryFee"]): string {
  if (fee === undefined || fee === null) return "não informada";
  return fee === 0 ? "Grátis" : formatCurrency(fee);
}

function OrderCard({ order }: { order: LastOrder }) {
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-4">
      <div>
        <h2 className="text-[20px] font-bold">{order.store.name}</h2>
        {order.store.phone && (
          <a
            href={`tel:${order.store.phone.replace(/[^\d+]/g, "")}`}
            className="mt-1 inline-block text-[15px] font-semibold text-brand-600 underline dark:text-brand-400"
          >
            Ligar para a loja: {order.store.phone}
          </a>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[14px]">
        {order.orderNumber !== null && (
          <>
            <dt className="text-muted-foreground">Pedido</dt>
            <dd className="font-semibold">nº {order.orderNumber}</dd>
          </>
        )}
        <dt className="text-muted-foreground">Feito em</dt>
        <dd className="font-semibold">{formatSavedAt(order.savedAt)}</dd>
        <dt className="text-muted-foreground">Tipo</dt>
        <dd className="font-semibold">
          {order.fulfillmentType === "PICKUP" ? "Retirada" : "Entrega"}
        </dd>
        <dt className="text-muted-foreground">Pagamento</dt>
        <dd className="font-semibold">{order.paymentLabel}</dd>
      </dl>

      <ul className="divide-y divide-border border-y border-border">
        {order.items.map((item, index) => (
          <li
            key={`${item.name}-${index}`}
            className="flex items-start justify-between gap-4 py-3 text-[15px]"
          >
            <div>
              <p className="font-semibold">
                {item.quantity}× {item.name}
              </p>
              {item.details.length > 0 && (
                <p className="text-[13px] text-muted-foreground">
                  {item.details.join(" · ")}
                </p>
              )}
            </div>
            <span className="shrink-0 font-semibold">
              {formatCurrency(item.unitPrice * item.quantity)}
            </span>
          </li>
        ))}
      </ul>

      <dl className="space-y-1 text-[15px]">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Itens</dt>
          <dd>{formatCurrency(itemsTotal(order))}</dd>
        </div>
        {order.fulfillmentType === "DELIVERY" && (
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Taxa de entrega</dt>
            <dd>{deliveryFeeText(order.deliveryFee)}</dd>
          </div>
        )}
        {order.discount !== undefined && order.discount > 0 && (
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Desconto</dt>
            <dd>- {formatCurrency(order.discount)}</dd>
          </div>
        )}
        <div className="flex justify-between pt-1 text-[17px] font-extrabold">
          <dt>Total</dt>
          <dd>{formatCurrency(order.total)}</dd>
        </div>
      </dl>
    </section>
  );
}

/**
 * Página de emergência: os pedidos recentes salvos neste aparelho, do mais
 * novo para o mais antigo (src/lib/last-order.ts). Não chama o back, então
 * abre mesmo com ele fora do ar.
 */
export function LastOrderView() {
  const backendDown = useBackendDown();
  const viewerId = useAuthStore((state) => state.user?.id ?? null);
  const [orders, setOrders] = useState<LastOrder[]>([]);
  const [loaded, setLoaded] = useState(false);

  // localStorage só existe no navegador: lê depois de montar, para o HTML do
  // servidor e o da primeira pintura serem iguais.
  useEffect(() => {
    setOrders(readRecentOrders(viewerId));
    setLoaded(true);
  }, [viewerId]);

  const hasBackendOrder = orders.some((order) => order.orderId);

  return (
    // Folga no fim para o botão do chat e a barra do celular não cobrirem o
    // total do último pedido.
    <main className="mx-auto max-w-2xl px-4 pt-8 pb-40 text-foreground">
      <Link
        href="/"
        className="text-[13px] font-semibold text-brand-600 hover:underline dark:text-brand-400"
      >
        ← Voltar para o início
      </Link>
      <h1 className="mt-4 text-[26px] font-extrabold leading-tight">
        Seus pedidos recentes
      </h1>

      {loaded && orders.length === 0 && (
        <p className="mt-4 text-[15px] text-muted-foreground">
          Nenhum pedido salvo neste aparelho nas últimas 12 horas.
        </p>
      )}

      {orders.length > 0 && (
        <>
          {backendDown ? (
            <p
              role="status"
              className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-[15px] leading-relaxed text-amber-950 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-50"
            >
              O Beara está fora do ar agora, e a loja pode não ver seus
              pedidos no painel. Mostre esta tela para a loja ou para quem for
              entregar, ou ligue para a loja.
            </p>
          ) : (
            <p className="mt-2 text-[14px] text-muted-foreground">
              Pedidos feitos neste aparelho nas últimas 12 horas, do mais novo
              para o mais antigo.
            </p>
          )}

          <div className="mt-6 space-y-6">
            {orders.map((order, index) => (
              <OrderCard
                key={order.orderId ?? `${order.savedAt}-${index}`}
                order={order}
              />
            ))}
          </div>

          {!backendDown && hasBackendOrder && (
            <Link
              href="/orders"
              className="mt-6 inline-block text-[15px] font-semibold text-brand-600 underline dark:text-brand-400"
            >
              Acompanhar em Meus pedidos
            </Link>
          )}
        </>
      )}
    </main>
  );
}
