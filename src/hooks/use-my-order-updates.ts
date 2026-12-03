"use client";

import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { socketAuthProvider } from "@/lib/socket-auth";

/** Namespace de pedidos do back; o cliente entra só na sala dele. */
const ORDERS_SOCKET_NAMESPACE = "/orders";
const rawApiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
const ORDERS_SOCKET_URL = rawApiUrl ? `${rawApiUrl}${ORDERS_SOCKET_NAMESPACE}` : "";

/** O que o back manda em `myOrderStatusUpdated` (ver kitchen-orders.md do back). */
export type MyOrderStatusEvent = {
  id: string;
  status: string | null;
  statusChangedAt: string | null;
};

/**
 * Mudança de status dos pedidos do próprio cliente, por WebSocket.
 *
 * Entra com `joinMyOrders` (a sala vem do JWT, no back) e chama `onUpdate` a
 * cada `myOrderStatusUpdated`. O evento só avisa que mudou: quem usa busca o
 * pedido de novo pela API. Ao reconectar, chama `onUpdate(null)` para
 * ressincronizar o que pode ter mudado durante a queda.
 *
 * `isLive` só fica verdadeiro depois que o back confirmou a entrada na sala.
 * Back sem o evento (versão antiga) nunca confirma, e a tela segue com a
 * consulta periódica de sempre.
 */
export function useMyOrderUpdates(
  onUpdate: (event: MyOrderStatusEvent | null) => void,
  enabled = true,
) {
  const [isLive, setIsLive] = useState(false);
  // Referência estável: quem usa recria o callback a cada render.
  const onUpdateRef = useRef(onUpdate);
  onUpdateRef.current = onUpdate;

  useEffect(() => {
    if (!enabled || !ORDERS_SOCKET_URL) return;

    const socket = io(ORDERS_SOCKET_URL, { auth: socketAuthProvider });
    let hasConnectedBefore = false;

    socket.on("connect", () => {
      socket.emit("joinMyOrders", undefined, (ack?: { ok?: boolean }) => {
        setIsLive(Boolean(ack?.ok));
      });
      if (hasConnectedBefore) onUpdateRef.current(null);
      hasConnectedBefore = true;
    });

    socket.on("disconnect", () => setIsLive(false));

    socket.on("myOrderStatusUpdated", (event: MyOrderStatusEvent) => {
      onUpdateRef.current(event);
    });

    return () => {
      socket.disconnect();
      setIsLive(false);
    };
  }, [enabled]);

  return { isLive };
}
