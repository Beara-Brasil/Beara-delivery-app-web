import { LoadingPage } from "@/components/order-status/loading";
import { OrderInfo, OrderStatus as OrderStatusType } from "@/hooks/use-order-status";
import { formatCurrency, formatPhoneDisplay } from "@/utils";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  RotateCcw,
  Wallet,
  MapPin,
  MessageSquareText,
  Navigation,
  PackageCheck,
  Phone,
  ReceiptText,
  RefreshCw,
  Store,
  XCircle,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { OrderStatusTracker } from "../order-status-tracker";
import { PayOrderButton } from "@/components/payment/pay-order-button";
import { CancelOrderButton } from "@/components/orders/cancel-order-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { canCustomerCancelOrder, isPaidOnlineOrder } from "@/lib/order-status";
import { useCheckoutStatus } from "@/hooks/use-checkout-status";
import { CHECKOUT_TONE_CLASSES, getCheckoutStateCopy } from "@/lib/checkout-payment-state";
import { cn } from "@/lib/utils";
import { useRestaurant } from "@/hooks/use-restaurants";
import { getStoreLocation } from "@/lib/store-location";
import type { CustomerPaymentInfo } from "@/lib/customer-payment";

type Props = {
  data: {
    order: OrderInfo | null;
    isRefreshing: boolean;
    /** Status chegando por WebSocket. */
    isLive?: boolean;
    secondsUntilRefresh: number;
    refresh: () => void;
    getStatusMessage: (status: OrderStatusType) => string;
  };
  /** Aviso de volta do Mercado Pago, logo abaixo do título. */
  banner?: ReactNode;
};

const CARD = "border-border bg-card p-4 shadow-sm sm:p-5";
const CARD_TITLE = "text-sm font-extrabold text-foreground";

/** Volta sempre para Meus pedidos: `router.back()` levaria quem acabou de
 * pagar de volta ao checkout do Mercado Pago. */
const BACK_HREF = "/orders";

export function OrderStatus({ data, banner }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  // Voltando do Mercado Pago, o aviso do topo já explica o pagamento.
  const returningFromPayment = Boolean(params?.get("payment"));
  const { data: checkout } = useCheckoutStatus(
    data.order?.id,
    data.order?.rawStatus === "AWAITING_PAYMENT",
  );
  // Retirada: a loja (nome e endereço) para mostrar onde buscar.
  const isPickup = data.order?.fulfillmentType === "PICKUP";
  // Também no cancelado: o cliente pode precisar falar com a loja.
  const needsStore = isPickup || Boolean(data.order?.isCanceled);
  const { data: store } = useRestaurant(needsStore ? (data.order?.companyId ?? null) : null);
  const storeLocation = getStoreLocation(store);

  if (!data.order) {
    return <LoadingPage />;
  }

  const { order } = data;
  const isFinished = order.status === "delivered" || order.isCanceled;
  const canCancel = canCustomerCancelOrder({ status: order.rawStatus });
  const awaitingPayment = order.rawStatus === "AWAITING_PAYMENT";
  const checkoutCopy =
    awaitingPayment && checkout && checkout.state !== "unknown"
      ? getCheckoutStateCopy(checkout.state, checkout.canPay)
      : null;
  // Sem a resposta do back (versão antiga, MP fora), segue oferecendo pagar.
  const canPayNow = awaitingPayment && (checkout ? checkout.canPay : true);
  const hasAddress = order.customerInfo.address !== "Endereço não disponível";
  const hasPhone = order.customerInfo.phone !== "Telefone não disponível";
  // Pronto para retirada: o que fazer agora (ir até a loja) vira o destaque.
  const readyForPickup = isPickup && order.status === "ready";
  const storeName = store?.tradeName ?? "loja";
  const storePhone = store?.phone?.replace(/\D/g, "") || null;

  return (
    <div>
      <header className="mb-5 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => router.push(BACK_HREF)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
            aria-label="Voltar para Meus pedidos"
            title="Voltar para Meus pedidos"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-[20px] font-extrabold tracking-[-0.02em] text-foreground sm:text-[22px]">
              Acompanhe seu pedido
            </h1>
            <p className="mt-0.5 text-xs font-medium text-muted-foreground sm:text-sm">
              Pedido nº {order.orderNumber}
            </p>
          </div>
        </div>

        {!isFinished && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={data.refresh}
            disabled={data.isRefreshing}
            className="h-9 w-9 shrink-0 rounded-lg border-border bg-card"
            aria-label="Atualizar agora"
            title="Atualizar agora"
          >
            <RefreshCw className={cn("h-4 w-4", data.isRefreshing && "animate-spin")} />
          </Button>
        )}
      </header>

      {banner}

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-3">
          <Card className={CARD}>
            <div className="flex items-center justify-between gap-3">
              <h2 className={CARD_TITLE}>Status do pedido</h2>
              {/* Mostra que a tela se atualiza sozinha, sem depender do F5. */}
              {!isFinished && (
                <span
                  className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground"
                  aria-live="polite"
                >
                  <span className="relative flex h-2 w-2" aria-hidden>
                    {data.isLive && (
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-60 motion-reduce:animate-none" />
                    )}
                    <span
                      className={cn(
                        "relative inline-flex h-2 w-2 rounded-full",
                        data.isLive ? "bg-success" : "bg-muted-foreground/50",
                      )}
                    />
                  </span>
                  {data.isRefreshing
                    ? "Atualizando..."
                    : data.isLive
                      ? "Ao vivo"
                      : `Atualiza em ${data.secondsUntilRefresh}s`}
                </span>
              )}
            </div>

            {/* Pedido cancelado não tem progresso: a linha do tempo daria a
                entender que ele ainda está em andamento. */}
            {order.isCanceled ? (
              <CanceledOrderNotice
                cancelReason={order.cancelReason}
                payment={order.payment}
                storeName={store?.tradeName ?? null}
                storePhone={storePhone}
              />
            ) : (
              <div className="mt-5">
                <OrderStatusTracker data={data} />
                {/* Em que pé está o pagamento no Mercado Pago. */}
                {checkoutCopy && !returningFromPayment && (
                  <div
                    role="status"
                    className={cn(
                      "mt-5 rounded-xl border px-4 py-3 text-center",
                      CHECKOUT_TONE_CLASSES[checkoutCopy.tone],
                    )}
                  >
                    <p className="text-sm font-bold">{checkoutCopy.title}</p>
                    <p className="mt-0.5 text-xs font-medium leading-relaxed">{checkoutCopy.text}</p>
                  </div>
                )}
                {readyForPickup && (
                  <ReadyForPickupPanel
                    orderNumber={order.orderNumber}
                    storeName={storeName}
                    addressLine={storeLocation?.addressLine ?? null}
                    directionsUrl={storeLocation?.directionsUrl ?? null}
                    storePhone={storePhone}
                  />
                )}
                {(canPayNow || canCancel) && (
                  <div className="mt-5 flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-center">
                    {/* Antes de a loja aceitar, o cliente pode desistir. */}
                    {canCancel && (
                      <CancelOrderButton
                        orderId={order.id}
                        paidOnline={isPaidOnlineOrder({
                          status: order.rawStatus,
                          mercadoPagoOrderId: order.mercadoPagoOrderId,
                        })}
                        onCancelled={data.refresh}
                        className="h-10 w-full text-sm sm:h-9 sm:w-auto sm:text-xs"
                      />
                    )}
                    {/* Fechou o checkout sem pagar: volta para o Mercado Pago (ML-01). */}
                    {canPayNow && (
                      <PayOrderButton
                        orderId={order.id}
                        label={checkoutCopy?.payLabel ?? "Pagar agora"}
                        size="default"
                        className="h-10 w-full sm:h-9 sm:w-auto"
                      />
                    )}
                  </div>
                )}
              </div>
            )}
          </Card>

          {isPickup ? (
            <Card className={CARD}>
              <h2 className={CARD_TITLE}>Retirada na loja</h2>
              <dl className="mt-3 space-y-3">
                <InfoRow icon={Store} label="Retirar em">
                  <span className="font-semibold text-foreground">
                    {store?.tradeName ?? "Loja do pedido"}
                  </span>
                  <span className="block text-muted-foreground">
                    {storeLocation?.addressLine ?? "Endereço da loja não informado"}
                  </span>
                </InfoRow>
                {order.delivery?.observations && (
                  <InfoRow icon={MessageSquareText} label="Observações">
                    <span className="text-muted-foreground">{order.delivery.observations}</span>
                  </InfoRow>
                )}
              </dl>
              {/* Pronto, os botões ficam no destaque do status. */}
              {!readyForPickup && (storeLocation || storePhone) && (
                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {storeLocation && <DirectionsButton href={storeLocation.directionsUrl} />}
                  {storePhone && <CallStoreButton phone={storePhone} />}
                </div>
              )}
            </Card>
          ) : (
            <Card className={CARD}>
              <h2 className={CARD_TITLE}>Entrega</h2>
              <dl className="mt-3 space-y-3">
                <InfoRow icon={MapPin} label="Entregar para">
                  <span className="font-semibold text-foreground">{order.customerInfo.name}</span>
                  {hasAddress ? (
                    <span className="block text-muted-foreground">{order.customerInfo.address}</span>
                  ) : (
                    <span className="block text-muted-foreground">Endereço não informado</span>
                  )}
                </InfoRow>
                {hasPhone && (
                  <InfoRow icon={Phone} label="Telefone">
                    <span className="font-semibold text-foreground">
                      {formatPhoneDisplay(order.customerInfo.phone)}
                    </span>
                  </InfoRow>
                )}
                {order.delivery?.observations && (
                  <InfoRow icon={MessageSquareText} label="Observações">
                    <span className="text-muted-foreground">{order.delivery.observations}</span>
                  </InfoRow>
                )}
              </dl>
            </Card>
          )}
        </div>

        <aside className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-24">
          <Card className={CARD}>
            <h2 className={cn(CARD_TITLE, "flex items-center gap-2")}>
              <ReceiptText className="h-4 w-4 text-muted-foreground" aria-hidden />
              Seu pedido
            </h2>

            {order.items.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {order.items.map((item, index) => (
                  <li key={`${item.name}-${index}`} className="flex items-start gap-2 text-sm">
                    <span className="min-w-[28px] shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-center text-xs font-bold text-foreground">
                      {item.quantity}x
                    </span>
                    <span className="min-w-0 flex-1 font-medium leading-snug text-foreground">
                      {item.name}
                    </span>
                    {item.price > 0 && (
                      <span className="shrink-0 font-medium tabular-nums text-muted-foreground">
                        {formatCurrency(item.price * item.quantity)}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">Itens do pedido</p>
            )}

            <div className="mt-4 flex items-baseline justify-between border-t border-border pt-3">
              <span className="text-sm font-bold text-foreground">Total</span>
              <span className="text-lg font-extrabold tabular-nums tracking-[-0.02em] text-foreground">
                {formatCurrency(order.total)}
              </span>
            </div>
            {order.payment && <PaymentSummaryRow payment={order.payment} />}
          </Card>

          <div className="flex flex-col gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push(BACK_HREF)}
              className="h-10 rounded-lg border-border bg-card font-bold"
            >
              Ver meus pedidos
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => router.push("/#lojas")}
              className="h-10 rounded-lg font-semibold text-brand-600 hover:bg-brand-50 hover:text-brand-700 dark:text-brand-400 dark:hover:bg-brand-950/40"
            >
              <Store className="h-4 w-4" aria-hidden />
              Fazer novo pedido
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof MapPin;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Icon className="h-4 w-4" aria-hidden />
      </div>
      <div className="min-w-0 text-sm leading-snug">
        <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </dt>
        <dd className="mt-0.5">{children}</dd>
      </div>
    </div>
  );
}

/**
 * Pedido de retirada pronto: o que o cliente precisa agora, num lugar só -
 * onde ir, o que falar no balcão e como chegar.
 */
function ReadyForPickupPanel({
  orderNumber,
  storeName,
  addressLine,
  directionsUrl,
  storePhone,
}: {
  orderNumber: string;
  storeName: string;
  addressLine: string | null;
  directionsUrl: string | null;
  storePhone: string | null;
}) {
  return (
    <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/40 sm:p-5">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
          <PackageCheck className="h-5 w-5" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-base font-extrabold text-emerald-900 dark:text-emerald-100">
            Seu pedido está pronto!
          </p>
          <p className="mt-0.5 text-sm font-medium text-emerald-800 dark:text-emerald-200">
            Retire na <span className="font-bold">{storeName}</span>
            {addressLine ? <span className="block text-emerald-800/80 dark:text-emerald-200/80">{addressLine}</span> : null}
          </p>
        </div>
      </div>

      {orderNumber && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-white/80 px-4 py-3 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:ring-emerald-900">
          <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-200">
            No balcão, informe o número do pedido
          </span>
          <span className="text-xl font-extrabold tabular-nums tracking-tight text-emerald-900 dark:text-emerald-100">
            nº {orderNumber}
          </span>
        </div>
      )}

      {(directionsUrl || storePhone) && (
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {directionsUrl && <DirectionsButton href={directionsUrl} primary />}
          {storePhone && <CallStoreButton phone={storePhone} />}
        </div>
      )}
    </div>
  );
}

const ACTION_LINK =
  "inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40";

/** Abre a rota até a loja no Google Maps (no celular, abre o app). */
function DirectionsButton({ href, primary = false }: { href: string; primary?: boolean }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        ACTION_LINK,
        primary
          ? "bg-brand-500 text-white shadow-sm hover:bg-brand-600"
          : "border border-border bg-card text-foreground hover:bg-muted",
      )}
    >
      <Navigation className="h-4 w-4" aria-hidden />
      Como chegar
    </a>
  );
}

/** Liga para a loja (no computador, abre o app de chamadas, se houver). */
function CallStoreButton({ phone }: { phone: string }) {
  return (
    <a
      href={`tel:${phone}`}
      className={cn(ACTION_LINK, "border border-border bg-card text-foreground hover:bg-muted")}
      aria-label={`Ligar para a loja, ${formatPhoneDisplay(phone)}`}
    >
      <Phone className="h-4 w-4" aria-hidden />
      Ligar para a loja
    </a>
  );
}

const PAYMENT_TONES: Record<CustomerPaymentInfo["tone"], { icon: typeof Wallet; className: string }> = {
  paid: { icon: CheckCircle2, className: "text-emerald-600 dark:text-emerald-400" },
  pending: { icon: Clock3, className: "text-amber-600 dark:text-amber-400" },
  refunded: { icon: RotateCcw, className: "text-sky-600 dark:text-sky-400" },
  on_fulfillment: { icon: Wallet, className: "text-muted-foreground" },
};

/** Como o pedido foi (ou vai ser) pago, embaixo do total. */
function PaymentSummaryRow({ payment }: { payment: CustomerPaymentInfo }) {
  const { icon: Icon, className } = PAYMENT_TONES[payment.tone];
  return (
    <div className="mt-3 flex items-start gap-2.5 rounded-lg bg-muted/60 px-3 py-2.5">
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", className)} aria-hidden />
      <div className="min-w-0 text-sm leading-snug">
        <p className="font-bold text-foreground">{payment.title}</p>
        {payment.detail && <p className="text-xs font-medium text-muted-foreground">{payment.detail}</p>}
      </div>
    </div>
  );
}

/**
 * Pedido cancelado: o motivo e o que aconteceu com o dinheiro, que é o que o
 * cliente quer saber. Se o pagamento consta como recebido e não devolvido,
 * diz isso com clareza e oferece falar com a loja.
 */
function CanceledOrderNotice({
  cancelReason,
  payment,
  storeName,
  storePhone,
}: {
  cancelReason: string | null;
  payment: CustomerPaymentInfo | null;
  storeName: string | null;
  storePhone: string | null;
}) {
  let money: { text: string; warn: boolean } | null = null;
  if (payment?.tone === "refunded") {
    money = {
      text: "O valor pago foi devolvido para a mesma forma de pagamento. Pode levar alguns dias para aparecer, conforme o banco ou o cartão.",
      warn: false,
    };
  } else if (payment?.tone === "paid") {
    money = {
      text: `O pagamento consta como recebido e ainda não aparece como devolvido. Fale com ${storeName ?? "a loja"} sobre o reembolso.`,
      warn: true,
    };
  } else if (payment) {
    money = { text: "Nada foi cobrado por este pedido.", warn: false };
  }

  return (
    <div className="mt-4 rounded-xl bg-red-50 p-4 dark:bg-red-950/40">
      <div className="flex gap-3">
        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" aria-hidden />
        <div className="min-w-0">
          <p className="text-sm font-bold text-red-700 dark:text-red-400">
            {payment?.tone === "refunded" ? "Pedido cancelado e reembolsado" : "Pedido cancelado"}
          </p>
          <p className="mt-1 text-xs font-medium leading-relaxed text-red-700/90 dark:text-red-400">
            {cancelReason ? (
              <>
                <span className="font-bold">Motivo:</span> {cancelReason}
              </>
            ) : (
              "Este pedido foi cancelado."
            )}
          </p>
        </div>
      </div>

      {money && (
        <p
          className={cn(
            "mt-3 rounded-lg px-3 py-2 text-xs font-semibold leading-relaxed",
            money.warn
              ? "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
              : "bg-white/70 text-red-800 dark:bg-red-950/60 dark:text-red-200",
          )}
        >
          {money.text}
        </p>
      )}

      {storePhone && (
        <div className="mt-3">
          <CallStoreButton phone={storePhone} />
        </div>
      )}
    </div>
  );
}
