"use client";

import { Suspense, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  ChevronRight,
  Clock3,
  LoaderCircle,
  Package,
  RefreshCw,
  RotateCcw,
  Star,
  Navigation,
  Store,
  Wallet,
} from "lucide-react";

import { MainHeader } from "@/components/main-header";
import {
  MobilePageBar,
  MobilePageBarButton,
} from "@/components/mobile-page-bar";
import { PaymentReturnBanner } from "@/components/orders/payment-return-banner";
import { CancelOrderButton } from "@/components/orders/cancel-order-button";
import { PayOrderButton } from "@/components/payment/pay-order-button";
import { useCheckoutStatus } from "@/hooks/use-checkout-status";
import { getCheckoutStateCopy } from "@/lib/checkout-payment-state";
import { getStoreLocation, type StoreLocation } from "@/lib/store-location";
import { getCustomerPaymentInfo, type CustomerPaymentInfo } from "@/lib/customer-payment";
import ProtectedRoute from "@/components/protected-route";
import { CLIENT_ROLES } from "@/utils/role-helpers";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { AnimatedBackground } from "@/components/ui/animated-background";
import { OrderProgress } from "@/components/order-status-tracker/order-progress";
import { useCartActions } from "@/hooks/use-cart-actions";
import { useOrderHistory, type OrderHistoryFilter } from "@/hooks/use-order-history";
import { useRestaurants } from "@/hooks/use-restaurants";
import { useAuthStore } from "@/stores/auth-store";
import { useCartStore } from "@/stores/cart-store";
import { apiService } from "@/services/api";
import type { CustomerOrder } from "@/constants/order-management";
import { dayjs, getErrorMessage } from "@/utils";
import {
  getOrderStatusBadgeClass,
  getOrderStatusLabel,
  getOrderStatus,
  getOrderTimeline,
  getOrderTrackingStatus,
  canCustomerCancelOrder,
  isActiveOrder,
  isCanceledOrder,
  isInertOrder,
  isPaidOnlineOrder,
} from "@/lib/order-status";
import { formatCurrency } from "@/utils/format-currency";

type RestaurantBrand = { name: string; logo?: string; location?: StoreLocation | null };

/** "Pedido nº 12" quando o back manda o número; senão, o começo do id. */
function getOrderLabel(order: CustomerOrder) {
  return order.orderNumber
    ? `Pedido nº ${order.orderNumber}`
    : `Pedido ${String(getOrderId(order)).slice(0, 8)}`;
}

function getCompanyId(order: CustomerOrder) {
  return order.companyId || order.company?.id || null;
}

/**
 * O pedido nem sempre traz a empresa aninhada; o catalogo de lojas ja esta em
 * cache e completa nome e logo pelo companyId.
 */
function getRestaurantBrand(
  order: CustomerOrder,
  brandsByCompanyId: Map<string, RestaurantBrand>,
): RestaurantBrand {
  const companyId = getCompanyId(order);
  const fromCatalog = companyId ? brandsByCompanyId.get(companyId) : undefined;

  return {
    name: order.company?.tradeName || fromCatalog?.name || "Restaurante",
    logo: order.company?.logo_url || fromCatalog?.logo,
    location: fromCatalog?.location ?? null,
  };
}

/**
 * Tag de status. Fica sempre na mesma linha do nome da loja, encostada a
 * direita - `shrink-0` impede que ela estique quando o card empilha.
 */
function OrderStatusBadge({
  order,
  pulse,
}: {
  order: CustomerOrder;
  pulse?: boolean;
}) {
  return (
    <span
      className={`ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-[10px] font-bold sm:text-xs ${getOrderStatusBadgeClass(order)}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full bg-current ${pulse ? "animate-pulse" : ""}`}
      />
      {getOrderStatusLabel(order)}
    </span>
  );
}

/** Logo da loja com fallback para o icone generico. */
function RestaurantLogo({
  brand,
  fallbackTone = "bg-brand-50 dark:bg-brand-950/40 text-brand-500",
}: {
  brand: RestaurantBrand;
  fallbackTone?: string;
}) {
  if (!brand.logo) {
    return (
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] ${fallbackTone}`}
      >
        <Package className="h-5 w-5" />
      </div>
    );
  }

  return (
    <Image
      src={brand.logo}
      alt={brand.name}
      width={40}
      height={40}
      className="h-10 w-10 shrink-0 rounded-[10px] border border-border bg-card object-cover"
    />
  );
}

function getOrderId(order: CustomerOrder) {
  return order.id;
}

function getOrderTotal(order: CustomerOrder) {
  return Number(order.totalValue ?? 0);
}

function getItemCount(order: CustomerOrder) {
  const items = order.orderedItems || [];
  const quantity = items.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0,
  );

  return quantity > 0 ? quantity : null;
}

function getOrderDate(order: CustomerOrder) {
  const value = order.created_at;
  if (!value) return "Data não disponível";

  const parsed = dayjs(value);
  if (!parsed.isValid()) return "Data não disponível";

  return parsed.format("DD [de] MMM · HH:mm");
}

export default function OrderHistoryPage() {
  return (
    <ProtectedRoute allowedRoles={[...CLIENT_ROLES]}>
      <OrderHistoryContent />
    </ProtectedRoute>
  );
}

function OrderHistoryContent() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { orders, allOrders, counts, filter, setFilter, loading, error, refreshHistory } =
    useOrderHistory();
  // Status de um pedido da lista, para o aviso de volta do Mercado Pago. Olha
  // todos os pedidos, não só os da aba aberta.
  const findOrderStatus = (orderId: string) =>
    allOrders.find((order) => getOrderId(order) === orderId)?.status ?? null;
  const { totalItems, handleAddToCart } = useCartActions();
  const [repeatingOrderId, setRepeatingOrderId] = useState<string | null>(null);

  // O pedido nem sempre traz a empresa aninhada; o catálogo de lojas já está
  // em cache e resolve o nome pelo companyId.
  const { data: restaurants = [] } = useRestaurants();

  const restaurantBrandsById = useMemo(
    () =>
      new Map<string, RestaurantBrand>(
        restaurants.map((restaurant) => [
          restaurant.id,
          {
            name: restaurant.tradeName,
            logo: restaurant.logo_url,
            location: getStoreLocation(restaurant),
          },
        ]),
      ),
    [restaurants],
  );

  const handleRepeatOrder = async (order: CustomerOrder) => {
    const orderId = getOrderId(order);
    if (!orderId || !user?.id) {
      toast.error("Não foi possível carregar esse pedido");
      return;
    }

    setRepeatingOrderId(orderId);

    try {
      // Itens pelo próprio pedido. GET /order-item/order/:id devolve os itens
      // do carrinho aberto, e não os do pedido, quando há carrinho (medido em
      // 16/10; correção no back: LDMF-356) - o "Repetir" repetia o carrinho
      // de outra loja em vez do pedido (LDMF-317).
      const orderResponse = await apiService.orders.getCustomerOrder(orderId);
      const orderItems = orderResponse.data?.orderedItems || [];
      const companyId = getCompanyId(order);
      const restaurantName = getRestaurantBrand(
        order,
        restaurantBrandsById,
      ).name;

      if (!companyId || orderItems.length === 0) {
        throw new Error("Itens indisponíveis para repetir");
      }

      let addedItems = 0;
      // Itens que chegaram ao carrinho e foram recusados por ele. Cada recusa
      // já sai com o motivo em toast (loja fechada, estoque, limite...).
      let refusedItems = 0;

      for (const item of orderItems) {
        const embeddedProduct = item.product;
        const productResponse = embeddedProduct
          ? { success: true, data: embeddedProduct }
          : await apiService.getProduct(item.productId);
        const product = productResponse.success ? productResponse.data : null;

        if (!product) continue;

        const added = await handleAddToCart({
          id: item.productId,
          name: product.name,
          price: Number(item.unitPrice || product.salePrice || 0),
          quantity: Number(item.quantity || 1),
          restaurantId: companyId,
          restaurantName,
          image: product.imageURL?.[0]?.url,
        });

        if (added) {
          addedItems += 1;
          continue;
        }

        refusedItems += 1;
        // Carrinho fora desta loja depois da recusa: o motivo vale para o
        // pedido inteiro (loja fechada, troca de loja recusada, carrinho que
        // não abriu). Seguir repetiria o mesmo aviso, ou a mesma pergunta,
        // a cada item.
        if (useCartStore.getState().restaurant?.id !== companyId) break;
      }

      if (addedItems === 0) {
        // O carrinho já explicou cada recusa; um segundo aviso aqui
        // empilhava duas mensagens de erro para a mesma tentativa.
        if (refusedItems > 0) return;
        throw new Error("Nenhum item disponível para repetir");
      }

      toast.success("Itens adicionados ao carrinho");
      router.push("/cart");
    } catch (repeatError) {
      toast.error(
        getErrorMessage(repeatError, "Não foi possível repetir o pedido"),
      );
    } finally {
      setRepeatingOrderId(null);
    }
  };

  if (loading) return <OrdersPageSkeleton />;

  if (error) {
    return (
      <OrdersShell cartItems={totalItems} onRefresh={refreshHistory}>
        <div className="mx-auto flex min-h-[65vh] max-w-md items-center justify-center px-4">
          <Card className="w-full border-border bg-card p-6 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-red-50 dark:bg-red-950/40 text-red-500 dark:text-red-400">
              <Package className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-lg font-extrabold text-foreground">
              Não foi possível carregar seus pedidos
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">{error}</p>
            <Button
              type="button"
              onClick={refreshHistory}
              className="mt-5 h-10 rounded-lg bg-brand-500 px-5 font-bold hover:bg-brand-600"
            >
              Tentar novamente
            </Button>
          </Card>
        </div>
      </OrdersShell>
    );
  }

  return (
    <OrdersShell cartItems={totalItems} onRefresh={refreshHistory}>
      <main className="px-3 pb-20 pt-[72px] sm:px-5 md:pb-10 md:pt-28">
        <div className="mx-auto max-w-[1160px]">
          {/* No celular o título fica na `MobilePageBar`. */}
          <div className="mb-5 hidden items-center justify-between gap-3 md:flex">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => router.back()}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground transition hover:border-border"
                aria-label="Voltar"
                title="Voltar"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-[20px] font-extrabold tracking-[-0.02em] text-foreground sm:text-[22px]">
                  Meus pedidos
                </h1>
                <p className="mt-0.5 text-xs font-medium text-muted-foreground sm:text-sm">
                  Acompanhe suas compras e repita seus favoritos.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={refreshHistory}
              className="h-8 w-8 shrink-0 rounded-lg border-border bg-card"
              aria-label="Atualizar pedidos"
              title="Atualizar pedidos"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </div>

          {/* Volta do checkout do Mercado Pago (?orderId=&payment=), ML-01. */}
          <Suspense fallback={null}>
            <PaymentReturnBanner
              findOrderStatus={findOrderStatus}
              onRefresh={refreshHistory}
            />
          </Suspense>

          {allOrders.length > 0 && (
            <OrderFilterTabs value={filter} counts={counts} onChange={setFilter} />
          )}

          {allOrders.length === 0 ? (
            <EmptyOrdersState onExplore={() => router.push("/")} />
          ) : orders.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border bg-card px-4 py-10 text-center text-sm font-medium text-muted-foreground">
              {filter === "active"
                ? "Nenhum pedido em andamento agora."
                : "Nenhum pedido finalizado ainda."}
            </p>
          ) : (
            <div className="space-y-3">
              {orders.map((order) =>
                isActiveOrder(order) ? (
                  <ActiveOrderCard
                    key={getOrderId(order)}
                    order={order}
                    brand={getRestaurantBrand(order, restaurantBrandsById)}
                    onTrack={() =>
                      router.push(`/order-status?orderId=${getOrderId(order)}`)
                    }
                    onCancelled={refreshHistory}
                  />
                ) : (
                  <CompletedOrderCard
                    key={getOrderId(order)}
                    order={order}
                    brand={getRestaurantBrand(order, restaurantBrandsById)}
                    isRepeating={repeatingOrderId === getOrderId(order)}
                    onView={() =>
                      router.push(`/order-status?orderId=${getOrderId(order)}`)
                    }
                    onRepeat={() => handleRepeatOrder(order)}
                    onRate={() =>
                      router.push(`/order-status?orderId=${getOrderId(order)}#avaliar`)
                    }
                  />
                ),
              )}
            </div>
          )}
        </div>
      </main>
    </OrdersShell>
  );
}

const PAYMENT_LINE_TONES: Record<CustomerPaymentInfo["tone"], string> = {
  paid: "text-emerald-700 dark:text-emerald-400",
  pending: "text-amber-700 dark:text-amber-400",
  refunded: "text-sky-700 dark:text-sky-400",
  on_fulfillment: "text-muted-foreground",
  not_charged: "text-muted-foreground",
};

/** "Pago online · Pix", "Pagar na entrega · Dinheiro · troco para..." */
function OrderPaymentLine({ order, className }: { order: CustomerOrder; className?: string }) {
  const payment = getCustomerPaymentInfo({
    payments: order.payments,
    changeFor: order.changeFor,
    totalValue: getOrderTotal(order),
    mercadoPagoOrderId: order.mercadoPagoOrderId,
    fulfillmentType: order.fulfillmentType,
    isCanceled: isCanceledOrder(order),
  });
  if (!payment) return null;

  return (
    <p className={cn("flex items-center gap-1.5 text-xs font-semibold", PAYMENT_LINE_TONES[payment.tone], className)}>
      <Wallet className="h-3.5 w-3.5 shrink-0" aria-hidden />
      <span className="min-w-0">
        {payment.title}
        {payment.detail ? <span className="font-medium"> · {payment.detail}</span> : null}
      </span>
    </p>
  );
}

const FILTER_TABS: Array<{ value: OrderHistoryFilter; label: string }> = [
  { value: "all", label: "Todos" },
  { value: "active", label: "Em andamento" },
  { value: "completed", label: "Finalizados" },
];

/**
 * Separa os pedidos por situação. "Finalizados" junta entregues, retirados e
 * cancelados: tudo o que não anda mais. O número de cada aba aparece antes
 * de trocar, para o cliente saber se vale abrir.
 */
function OrderFilterTabs({
  value,
  counts,
  onChange,
}: {
  value: OrderHistoryFilter;
  counts: Record<OrderHistoryFilter, number>;
  onChange: (value: OrderHistoryFilter) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Filtrar pedidos"
      className="mb-4 grid grid-cols-3 gap-1 rounded-xl border border-border bg-card p-1 shadow-sm sm:inline-grid sm:w-auto"
    >
      {FILTER_TABS.map((tab) => {
        const selected = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(tab.value)}
            className={cn(
              "flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors sm:text-sm",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40",
              selected
                ? "bg-brand-500 text-white shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {tab.label}
            <span
              className={cn(
                "min-w-5 rounded-full px-1.5 text-[11px] tabular-nums",
                selected ? "bg-white/25 text-white" : "bg-muted text-muted-foreground",
              )}
            >
              {counts[tab.value]}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function OrdersShell({
  children,
  cartItems,
  onRefresh,
}: {
  children: React.ReactNode;
  cartItems: number;
  onRefresh: () => void;
}) {
  const router = useRouter();

  return (
    <AnimatedBackground
      showBlobs={false}
      className="min-h-screen bg-muted py-0"
    >
      {/* No celular, a barra "voltar + título" toma o lugar do cabeçalho
          principal; o atualizar só existe nesta tela. */}
      <MobilePageBar
        title="Meus pedidos"
        actions={
          <MobilePageBarButton label="Atualizar pedidos" onClick={onRefresh}>
            <RefreshCw className="h-[18px] w-[18px]" aria-hidden="true" />
          </MobilePageBarButton>
        }
      />
      <MainHeader
        className="max-md:hidden"
        cartItems={cartItems}
        onCartClick={() => router.push("/cart")}
        showSearch={false}
        showLocation
        showCart
        showOrders
        showNotifications
      />
      {children}
    </AnimatedBackground>
  );
}

/** Mesmo tamanho para os botões do card: 40px de toque no celular. */
const ACTION_BUTTON = "h-10 w-full rounded-lg px-3 text-sm sm:h-9 sm:w-auto sm:text-xs";

function ActiveOrderCard({
  order,
  brand,
  onTrack,
  onCancelled,
}: {
  order: CustomerOrder;
  brand: RestaurantBrand;
  onTrack: () => void;
  onCancelled: () => void;
}) {
  const { steps, step } = getOrderTimeline(order);
  const itemCount = getItemCount(order);
  const eta = order.delivery?.estimatedTime;
  const awaitingPayment = getOrderStatus(order) === "AWAITING_PAYMENT";
  const canCancel = canCustomerCancelOrder(order);
  // Retirada pronta: o caminho até a loja vira a ação principal.
  const isPickup = order.fulfillmentType === "PICKUP";
  const readyForPickup = isPickup && getOrderStatus(order) === "READY_FOR_PICKUP";
  const routeUrl = readyForPickup ? (brand.location?.directionsUrl ?? null) : null;
  // Pagamento já iniciado sem página para reabrir: o botão só daria erro.
  const { data: checkout } = useCheckoutStatus(getOrderId(order), awaitingPayment);
  const canPayNow = awaitingPayment && (checkout ? checkout.canPay : true);
  const payLabel = checkout
    ? getCheckoutStateCopy(checkout.state, checkout.canPay).payLabel
    : "Pagar agora";

  return (
    <Card className="border-border bg-card p-4 shadow-sm sm:p-5">
      <div className="flex items-start gap-3">
        <RestaurantLogo brand={brand} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-sm font-extrabold text-foreground sm:text-[15px]">
              {brand.name}
            </h2>
            <OrderStatusBadge order={order} pulse />
          </div>
          <p className="mt-1 text-xs font-medium text-muted-foreground">
            {getOrderLabel(order)}
            {itemCount
              ? ` · ${itemCount} ${itemCount === 1 ? "item" : "itens"}`
              : ""}
          </p>
        </div>
      </div>

      <div className="mt-5">
        <OrderProgress
          steps={steps.map((label) => {
            // Retirada: não tem entrega, o cliente busca na loja.
            if (isPickup && label === "Pronto") return "Pronto para retirada";
            if (isPickup && label === "Entregue") return "Retirado";
            // Saiu com o entregador: a etapa "Pronto" passa a dizer "A caminho".
            if (getOrderTrackingStatus(order) === "delivering" && label === "Pronto") {
              return "A caminho";
            }
            return label;
          })}
          step={step}
        />
      </div>

      {/* Retirada pronta: onde ir e o que falar no balcão, sem abrir o pedido. */}
      {readyForPickup && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100">
          <Store className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p className="text-xs font-medium leading-relaxed">
            <span className="font-bold">Pronto para retirada</span> na {brand.name}.
            {order.orderNumber ? (
              <>
                {" "}No balcão, informe o <span className="font-bold">nº {order.orderNumber}</span>.
              </>
            ) : null}
            {brand.location ? (
              <span className="block text-emerald-800/80 dark:text-emerald-200/80">
                {brand.location.addressLine}
              </span>
            ) : null}
          </p>
        </div>
      )}

      <div className="mt-4 border-t border-border pt-3">
        {/* Prazo e total numa linha só; os botões ganham a linha de baixo
            inteira, sem espremer o valor no celular. O prazo só aparece
            quando existe de verdade. */}
        <div className="flex items-center justify-between gap-3">
          {eta ? (
            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              <Clock3 className="h-3.5 w-3.5" />
              {eta}
            </div>
          ) : (
            <span className="text-xs font-semibold text-muted-foreground">Total</span>
          )}
          <span className="text-sm font-extrabold text-foreground">
            {formatCurrency(getOrderTotal(order))}
          </span>
        </div>
        <OrderPaymentLine order={order} className="mt-1.5" />

        {/* Hierarquia: uma ação principal por vez. Esperando pagamento é o
            "Pagar agora"; senão, "Acompanhar pedido". No celular a principal
            ocupa a linha de cima inteira e as outras dividem a de baixo; no
            computador ficam alinhadas à direita, da menos para a mais
            importante. O cancelar fica no canto oposto ao da principal,
            longe de um toque sem querer. */}
        <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:items-center sm:justify-end">
          {canCancel && (
            <CancelOrderButton
              orderId={getOrderId(order)}
              paidOnline={isPaidOnlineOrder(order)}
              onCancelled={onCancelled}
              className={cn(
                ACTION_BUTTON,
                "sm:mr-auto",
                !canPayNow && "col-span-2",
              )}
            />
          )}
          <Button
            type="button"
            onClick={onTrack}
            variant={canPayNow || routeUrl ? "outline" : "default"}
            className={cn(
              ACTION_BUTTON,
              "font-bold",
              canPayNow || routeUrl
                ? cn("border-border bg-card", routeUrl && "col-span-2")
                : "order-first col-span-2 bg-brand-500 text-white hover:bg-brand-600 sm:order-none",
            )}
          >
            Acompanhar pedido
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
          {routeUrl && (
            <a
              href={routeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                ACTION_BUTTON,
                "order-first col-span-2 inline-flex items-center justify-center gap-1.5 font-bold sm:order-none",
                "bg-brand-500 text-white shadow-sm hover:bg-brand-600",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40",
              )}
            >
              <Navigation className="h-3.5 w-3.5" aria-hidden />
              Como chegar
            </a>
          )}
          {/* Fechou o checkout sem pagar: volta para o Mercado Pago (ML-01). */}
          {canPayNow && (
            <PayOrderButton
              orderId={getOrderId(order)}
              label={payLabel}
              className={cn(ACTION_BUTTON, "order-first col-span-2 sm:order-none")}
            />
          )}
        </div>
      </div>
    </Card>
  );
}

function CompletedOrderCard({
  order,
  brand,
  isRepeating,
  onView,
  onRepeat,
  onRate,
}: {
  order: CustomerOrder;
  brand: RestaurantBrand;
  isRepeating: boolean;
  onView: () => void;
  onRepeat: () => void;
  /** Pedido concluído: abre o acompanhamento na avaliação (ML-03). */
  onRate: () => void;
}) {
  const isCancelled = isCanceledOrder(order);
  // Carrinho e abandonado não foram concluidos - o visual verde de "pedido
  // entregue" daria a entender que a compra aconteceu.
  const isInert = isInertOrder(order);
  const itemCount = getItemCount(order);
  const fallbackTone = isCancelled
    ? "bg-red-50 dark:bg-red-950/40 text-red-500 dark:text-red-400"
    : isInert
      ? "bg-muted text-muted-foreground"
      : "bg-green-50 dark:bg-green-950/40 text-green-600 dark:text-green-400";

  return (
    // O card inteiro abre o pedido - o botao "Ver pedido" saiu para compactar.
    <Card
      role="button"
      tabIndex={0}
      onClick={onView}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onView();
        }
      }}
      className="cursor-pointer border-border bg-card p-3 shadow-sm transition-colors hover:border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 sm:p-4"
    >
      <div className="flex items-start gap-3">
        <RestaurantLogo brand={brand} fallbackTone={fallbackTone} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-sm font-extrabold text-foreground sm:text-[15px]">
              {brand.name}
            </h2>
            <OrderStatusBadge order={order} />
          </div>
          <p className="mt-0.5 text-xs font-medium text-muted-foreground">
            {getOrderLabel(order)} ·{" "}
            {getOrderDate(order)}
            {itemCount
              ? ` · ${itemCount} ${itemCount === 1 ? "item" : "itens"}`
              : ""}
          </p>
          <OrderPaymentLine order={order} className="mt-1" />
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="text-base font-extrabold text-foreground">
              {formatCurrency(getOrderTotal(order))}
            </span>
            {!isCancelled && (
              <div className="flex shrink-0 items-center gap-2">
                {/* Concluído de verdade (não carrinho nem abandonado): avaliar. */}
                {!isInert && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={(event) => {
                      event.stopPropagation();
                      onRate();
                    }}
                    className="h-8 shrink-0 rounded-lg border-border bg-card px-3 text-xs font-bold"
                  >
                    <Star className="mr-1.5 h-3.5 w-3.5 text-amber-500" />
                    Avaliar
                  </Button>
                )}
                <Button
                  type="button"
                  onClick={(event) => {
                    // Sem isso o clique subiria para o card e abriria o pedido.
                    event.stopPropagation();
                    onRepeat();
                  }}
                  disabled={isRepeating}
                  className="h-8 shrink-0 rounded-lg bg-brand-500 px-3 text-xs font-bold hover:bg-brand-600"
                >
                  {isRepeating ? (
                    <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                  )}
                  Pedir novamente
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}

function EmptyOrdersState({ onExplore }: { onExplore: () => void }) {
  return (
    <div className="flex min-h-[55vh] items-center justify-center">
      <Card className="w-full max-w-md border-border bg-card p-8 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 dark:bg-brand-950/40 text-brand-500">
          <Package className="h-8 w-8" />
        </div>
        <h2 className="mt-5 text-xl font-extrabold text-foreground">
          Você ainda não fez pedidos
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Explore os restaurantes e encontre algo gostoso para pedir.
        </p>
        <Button
          type="button"
          onClick={onExplore}
          className="mt-5 h-10 rounded-lg bg-brand-500 px-5 font-bold hover:bg-brand-600"
        >
          Explorar restaurantes
        </Button>
      </Card>
    </div>
  );
}

function OrdersPageSkeleton() {
  return (
    <div className="min-h-screen bg-muted pt-[72px] md:pt-24">
      <MobilePageBar title="Meus pedidos" />
      <div className="mx-auto max-w-[1160px] space-y-4 px-3 sm:px-5">
        <div className="h-8 w-64 animate-pulse rounded bg-muted" />
        <div className="h-10 w-full animate-pulse rounded bg-muted" />
        {["a", "b"].map((item) => (
          <div key={item} className="h-52 animate-pulse rounded-lg bg-card" />
        ))}
      </div>
    </div>
  );
}
