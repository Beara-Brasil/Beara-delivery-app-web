import { LoadingPage } from "@/components/order-status/loading";
import { OrderInfo, OrderStatus as OrderStatusType } from "@/hooks/use-order-status";
import { formatCurrency, formatPhoneDisplay } from "@/utils";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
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
  UtensilsCrossed,
  XCircle,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { OrderStatusTracker } from "../order-status-tracker";
import { PayOrderButton } from "@/components/payment/pay-order-button";
import { CancelOrderButton } from "@/components/orders/cancel-order-button";
import { ConfirmPickupButton } from "@/components/orders/confirm-pickup-button";
import { OrderReviewCard } from "@/components/orders/order-review-card";
import { useAuthStore } from "@/stores/auth-store";
import { Button } from "@/components/ui/button";
import { CheckoutSection, checkoutCardClass } from "@/components/checkout/checkout-ui";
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
  // Também no cancelado (o cliente pode precisar falar com a loja) e no
  // concluído (o nome da loja na avaliação).
  const isCompleted = data.order?.rawStatus === "COMPLETED";
  const needsStore = isPickup || Boolean(data.order?.isCanceled) || isCompleted;
  const userId = useAuthStore((state) => state.user?.id ?? null);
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
      {/* Mesmo cabeçalho do checkout (ML-03). */}
      <header className="mb-6 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => router.push(BACK_HREF)}
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border/70 bg-card text-foreground shadow-[0_4px_14px_rgba(16,18,22,.08)] transition-all hover:-translate-x-0.5 hover:border-brand-300 hover:text-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 dark:hover:border-brand-700 dark:hover:text-brand-400 sm:h-12 sm:w-12"
            aria-label="Voltar para Meus pedidos"
            title="Voltar para Meus pedidos"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Acompanhe seu pedido
            </h1>
            <p className="truncate text-sm font-medium text-muted-foreground sm:text-base">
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
            className="h-11 w-11 shrink-0 rounded-xl border-border/70 bg-card shadow-[0_4px_14px_rgba(16,18,22,.08)] sm:h-12 sm:w-12"
            aria-label="Atualizar agora"
            title="Atualizar agora"
          >
            <RefreshCw className={cn("h-4 w-4", data.isRefreshing && "animate-spin")} />
          </Button>
        )}
      </header>

      {banner}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-6">
        <div className="flex min-w-0 flex-col gap-4">
          <CheckoutSection
            icon={ClipboardList}
            title="Status do pedido"
            subtitle={order.isCanceled ? undefined : "Acompanhe cada etapa"}
            actions={
              // Mostra que a tela se atualiza sozinha, sem depender do F5.
              !isFinished && (
                <span
                  className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-semibold text-muted-foreground"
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
              )
            }
          >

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
              <div>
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
                    orderId={order.id}
                    onPickedUp={data.refresh}
                    orderNumber={order.orderNumber}
                    storeName={storeName}
                    addressLine={storeLocation?.addressLine ?? null}
                    directionsUrl={storeLocation?.directionsUrl ?? null}
                    storePhone={storePhone}
                  />
                )}
                {(canPayNow || canCancel) && (
                  <div className="mt-5 flex flex-col-reverse gap-2.5 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-center">
                    {/* Antes de a loja aceitar, o cliente pode desistir. */}
                    {canCancel && (
                      <CancelOrderButton
                        orderId={order.id}
                        paidOnline={isPaidOnlineOrder({
                          status: order.rawStatus,
                          mercadoPagoOrderId: order.mercadoPagoOrderId,
                        })}
                        onCancelled={data.refresh}
                        className="h-11 w-full rounded-xl text-sm sm:w-auto"
                      />
                    )}
                    {/* Fechou o checkout sem pagar: volta para o Mercado Pago (ML-01). */}
                    {canPayNow && (
                      <PayOrderButton
                        orderId={order.id}
                        label={checkoutCopy?.payLabel ?? "Pagar agora"}
                        size="default"
                        className="h-11 w-full rounded-xl sm:w-auto"
                      />
                    )}
                  </div>
                )}
              </div>
            )}
          </CheckoutSection>

          {/* Pedido concluído: o cliente avalia a loja (ML-03). */}
          {isCompleted && !order.isCanceled && (
            <OrderReviewCard
              orderId={order.id}
              companyId={order.companyId}
              userId={userId}
              storeName={store?.tradeName ?? "loja"}
            />
          )}

          {isPickup ? (
            <CheckoutSection
              icon={Store}
              title="Retirada na loja"
              subtitle="Onde buscar o pedido"
            >
              <dl className="space-y-4">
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
                <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {storeLocation && <DirectionsButton href={storeLocation.directionsUrl} />}
                  {storePhone && <CallStoreButton phone={storePhone} />}
                </div>
              )}
            </CheckoutSection>
          ) : (
            <CheckoutSection
              icon={MapPin}
              title="Entrega"
              subtitle="Para onde vai o pedido"
            >
              <dl className="space-y-4">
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
            </CheckoutSection>
          )}
        </div>

        <aside className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-24">
          {/* Mesmo desenho do "Resumo do pedido" do checkout. */}
          <section className={checkoutCardClass}>
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-foreground">
                <ReceiptText className="h-5 w-5" aria-hidden />
              </div>
              <h2 className="text-lg font-extrabold text-foreground">Seu pedido</h2>
            </div>

            {order.items.length > 0 ? (
              <ul className="space-y-3">
                {order.items.map((item, index) => (
                  <li key={`${item.name}-${index}`} className="flex items-start gap-3 text-sm">
                    {/* Foto com a quantidade no canto, como no checkout. */}
                    <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-muted">
                      {item.imageUrl ? (
                        // <img> e não next/image: host da foto não declarado
                        // no next.config derruba a tela (docs/decisoes.md).
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.imageUrl}
                          alt=""
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <UtensilsCrossed
                          className="absolute inset-0 m-auto h-5 w-5 text-muted-foreground"
                          aria-hidden
                        />
                      )}
                      <span className="absolute left-0 top-0 rounded-br-lg bg-brand-500 px-1.5 py-0.5 text-[11px] font-extrabold text-white">
                        {item.quantity}x
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-snug text-foreground">
                        {item.name}
                      </span>
                      {/* Cada extra com o próprio valor: nada fica escondido. */}
                      {item.extras.length > 0 && (
                        <ul className="mt-1 space-y-0.5">
                          {item.extras.map((extra, extraIndex) => (
                            <li
                              key={`${extra.label}-${extraIndex}`}
                              className="flex justify-between gap-2 text-xs text-muted-foreground"
                            >
                              <span className="min-w-0 truncate">+ {extra.label}</span>
                              {extra.amount > 0 && (
                                <span className="shrink-0 tabular-nums">
                                  {formatCurrency(extra.amount)}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </span>
                    {item.lineTotal > 0 && (
                      <span className="shrink-0 self-start font-semibold tabular-nums text-foreground">
                        {formatCurrency(item.lineTotal)}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Itens do pedido</p>
            )}

            <OrderSummaryLines summary={order.summary} isPickup={isPickup} />

            <div className="mt-5 flex items-center justify-between rounded-xl bg-brand-50 px-4 py-3.5 dark:bg-brand-950/40">
              <span className="text-base font-extrabold text-foreground">Total</span>
              <span className="text-xl font-extrabold tabular-nums tracking-tight text-foreground">
                {formatCurrency(order.total)}
              </span>
            </div>
            {order.payment && <PaymentSummaryRow payment={order.payment} />}
          </section>

          <div className="flex flex-col gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push(BACK_HREF)}
              className="h-11 rounded-xl border-border bg-card font-bold shadow-sm"
            >
              Ver meus pedidos
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => router.push("/#lojas")}
              className="h-11 rounded-xl font-semibold text-brand-600 hover:bg-brand-50 hover:text-brand-700 dark:text-brand-400 dark:hover:bg-brand-950/40"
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

/**
 * A conta do pedido por partes (ML-03): o cliente vê de onde vem cada
 * centavo do total. "Outros valores" aparece só quando o total do pedido tem
 * mais do que a soma detalhada (ver lib/order-breakdown).
 */
function OrderSummaryLines({
  summary,
  isPickup,
}: {
  summary: OrderInfo["summary"];
  isPickup: boolean;
}) {
  return (
    <dl className="mt-5 space-y-2.5 border-t border-border pt-4 text-sm">
      <div className="flex items-center justify-between">
        <dt className="font-medium text-muted-foreground">Subtotal</dt>
        <dd className="font-semibold tabular-nums text-foreground">
          {formatCurrency(summary.subtotal)}
        </dd>
      </div>
      <div className="flex items-center justify-between">
        <dt className="font-medium text-muted-foreground">
          {isPickup ? "Retirada na loja" : "Taxa de entrega"}
        </dt>
        <dd
          className={cn(
            "font-semibold tabular-nums",
            summary.deliveryFee === 0
              ? "text-emerald-700 dark:text-emerald-400"
              : "text-foreground",
          )}
        >
          {summary.deliveryFee === 0 ? "Grátis" : formatCurrency(summary.deliveryFee)}
        </dd>
      </div>
      {summary.discount > 0 && (
        <div className="flex items-center justify-between">
          <dt className="font-medium text-muted-foreground">Desconto</dt>
          <dd className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            -{formatCurrency(summary.discount)}
          </dd>
        </div>
      )}
      {summary.other !== 0 && (
        <div className="flex items-start justify-between gap-3">
          <dt className="min-w-0 font-medium text-muted-foreground">
            Outros valores do pedido
            <span className="block text-xs font-normal">
              Opções e adicionais escolhidos que não vieram detalhados
            </span>
          </dt>
          <dd className="shrink-0 font-semibold tabular-nums text-foreground">
            {summary.other > 0 ? "" : "-"}
            {formatCurrency(Math.abs(summary.other))}
          </dd>
        </div>
      )}
    </dl>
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
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <Icon className="h-[18px] w-[18px]" aria-hidden />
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
  orderId,
  onPickedUp,
  orderNumber,
  storeName,
  addressLine,
  directionsUrl,
  storePhone,
}: {
  orderId: string;
  onPickedUp: () => void;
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

      {/* Pegou no balcão: o próprio cliente conclui o pedido (ML-03). */}
      <ConfirmPickupButton orderId={orderId} onConfirmed={onPickedUp} className="mt-4" />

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
  "inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40";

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
          ? "bg-gradient-to-r from-brand-500 to-brand-600 text-white shadow-[0_6px_18px_var(--tw-shadow-color)] shadow-brand-500/30 hover:-translate-y-0.5"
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
  not_charged: { icon: XCircle, className: "text-muted-foreground" },
};

/** Como o pedido foi (ou vai ser) pago, embaixo do total. */
function PaymentSummaryRow({ payment }: { payment: CustomerPaymentInfo }) {
  const { icon: Icon, className } = PAYMENT_TONES[payment.tone];
  return (
    <div className="mt-3 flex items-start gap-3 rounded-xl bg-muted px-4 py-3">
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
    <div className="rounded-xl border border-red-100 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/40 sm:p-5">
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
