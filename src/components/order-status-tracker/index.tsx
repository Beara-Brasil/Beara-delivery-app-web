"use client";

import { OrderInfo, OrderStatus } from "@/hooks/use-order-status";
import { useEffect, useRef, useState } from "react";
import { DeliveringMap } from "./steps-components/delivering";
import { OrderProgress } from "./order-progress";
import { getOrderTimeline } from "@/lib/order-status";
import { Socket, io } from "socket.io-client";

const DELIVERY_TRACKING_URL = process.env.NEXT_PUBLIC_API_URL
  ? `${process.env.NEXT_PUBLIC_API_URL.replace(/\/+$/, "")}/delivery-tracking`
  : "";
const DEBUG_DELIVERY_TRACKING =
  process.env.NEXT_PUBLIC_DELIVERY_TRACKING_DEBUG === "true";

/** Título curto da etapa atual, em cima da descrição. */
const STATUS_TITLES: Record<OrderStatus, string> = {
  awaiting_payment: "Aguardando pagamento",
  confirmed: "Pedido confirmado",
  preparing: "Em preparo",
  ready: "Pronto",
  delivering: "A caminho",
  delivered: "Entregue",
};

/** Na retirada, os títulos que mudam. */
const PICKUP_STATUS_TITLES: Partial<Record<OrderStatus, string>> = {
  ready: "Pronto para retirada",
  delivered: "Retirado",
};

type Props = {
  data: {
    order: OrderInfo | null;
    isRefreshing: boolean;
    refresh?: () => void;
    getStatusMessage: (status: OrderStatus) => string;
  };
};

export function OrderStatusTracker({ data }: Props) {
  const [coordinates, setCoordinates] = useState({ lat: 0, lng: 0 });
  const socketRef = useRef<Socket | null>(null);
  // Saiu e chegou: a entrega muda sem evento de pedido, então atualiza na hora.
  const refreshRef = useRef(data.refresh);
  refreshRef.current = data.refresh;

  const order = data.order;
  const deliveryId = order?.delivery?.id;
  const isTrackable = order?.status === "delivering";

  useEffect(() => {
    if (!deliveryId || !isTrackable || !DELIVERY_TRACKING_URL) {
      return;
    }

    let socket: Socket | null = null;
    let cancelled = false;

    fetch("/api/auth/socket-token")
      .then((res) => res.json())
      .then(({ token }: { token: string | null }) => {
        if (cancelled || !token) return;

        socket = io(DELIVERY_TRACKING_URL, { auth: { token } });
        socketRef.current = socket;

        socket.on("connect", () => {
          socket!.emit("joinDelivery", { deliveryId });
        });

        socket.on("connect_error", (err) => {
          if (DEBUG_DELIVERY_TRACKING) {
            console.log("Erro socket:", err);
          }
        });

        socket.on("trackingStarted", () => {
          if (DEBUG_DELIVERY_TRACKING) {
            console.log("Tracking iniciado");
          }
          refreshRef.current?.();
        });

        socket.on(
          "locationUpdate",
          ({ lat, lng }: { lat: number; lng: number }) => {
            setCoordinates({ lat, lng });
          },
        );

        socket.on("trackingFinished", () => {
          if (DEBUG_DELIVERY_TRACKING) {
            console.log("Entrega finalizada");
          }
          refreshRef.current?.();
          socket!.disconnect();
        });
      });

    return () => {
      cancelled = true;
      socket?.disconnect();
    };
  }, [deliveryId, isTrackable]);

  if (!order) return null;

  const { steps, step } = getOrderTimeline({
    status: order.rawStatus,
    delivery: order.delivery,
    mercadoPagoOrderId: order.mercadoPagoOrderId,
  });

  const showLiveMap = order.status === "delivering" && Boolean(order.delivery);
  const isPickup = order.fulfillmentType === "PICKUP";

  return (
    <div>
      <OrderProgress
        steps={steps.map((label) => {
          // Retirada: não tem entrega, o cliente busca na loja.
          if (isPickup && label === "Pronto") return "Pronto para retirada";
          if (isPickup && label === "Entregue") return "Retirado";
          // Saiu com o entregador: a etapa "Pronto" passa a dizer "A caminho".
          if (order.status === "delivering" && label === "Pronto") return "A caminho";
          return label;
        })}
        step={step}
        title={
          (isPickup ? PICKUP_STATUS_TITLES[order.status] : undefined) ??
          STATUS_TITLES[order.status] ??
          "Em andamento"
        }
        description={data.getStatusMessage(order.status)}
        estimatedTime={order.status === "delivered" ? null : order.estimatedTime}
      />

      {showLiveMap && (
        <div className="mt-3">
          <DeliveringMap
            order={order}
            lat={coordinates.lat}
            lng={coordinates.lng}
          />
        </div>
      )}
    </div>
  );
}
