/**
 * Pedidos em aberto da loja, guardados no aparelho da equipe.
 *
 * Serve para a página `/saved-orders`: quando o back cai, o site continua no
 * ar (Vercel), mas a Cozinha e o Financeiro perdem a lista de pedidos. Com a
 * cópia, a loja ainda sabe o que preparar e quanto vai receber de cada forma
 * de pagamento.
 *
 * Quem salva: a tela da Cozinha (Novos, Em preparo e Prontos) e a tela de
 * Pedidos do Financeiro, a cada vez que a lista chega inteira do back. A
 * última que salvou vale.
 *
 * O que NÃO entra (LDMF-424): nome, telefone, CPF, e-mail e endereço do
 * cliente, a observação da entrega (costuma ter ponto de referência do
 * endereço) e qualquer dado do entregador. O que entra é o pedido em si:
 * número, horário, itens com tamanho, sabores, adicionais e observações,
 * entrega ou retirada, forma de pagamento com troco e total.
 *
 * Fica 12 horas. Sai antes disso quando entra no aparelho uma conta que não
 * é da mesma loja (`readTeamOrders`). Sem conta logada ainda mostra: com o
 * back fora, a checagem de sessão do boot desloga a equipe no front, e é
 * justamente aí que a página precisa funcionar.
 */

import { getPaymentMethodLabel } from "@/constants/order-management";
import { isBackendDown } from "@/lib/backend-status";
import { getCustomerPaymentInfo } from "@/lib/customer-payment";
import {
  toOrderLine,
  type OrderLineExtra,
  type RawOrderLine,
} from "@/lib/order-breakdown";
import { isCompanyStaffRole } from "@/utils/role-helpers";
import { STORAGE_KEYS, storageManager } from "@/utils/storage-manager";

export const TEAM_ORDERS_MAX_AGE_MS = 12 * 60 * 60 * 1000;

/** Teto de pedidos guardados: o `localStorage` tem pouco espaço. */
export const TEAM_ORDERS_LIMIT = 200;

/** Status em aberto: o que a cozinha ainda tem que preparar ou entregar. */
export const TEAM_OPEN_STATUSES = [
  "ORDERED",
  "IN_PRODUCTION",
  "READY_FOR_PICKUP",
] as const;

export type TeamOpenStatus = (typeof TEAM_OPEN_STATUSES)[number];

export interface TeamOrderLine {
  /** Id do produto, para o caixa conferir com o cardápio. */
  productId: string | null;
  name: string;
  quantity: number;
  unitPrice: number;
  /** Tamanho, adicionais e observações dos sabores, com o que somam. */
  extras: OrderLineExtra[];
  lineTotal: number;
  /** Observação do prato (ex.: "sem cebola"). */
  note: string | null;
}

export interface TeamOrderPayment {
  /** Ex.: "Pago online", "Pagar na entrega". */
  title: string;
  /** Ex.: "Dinheiro · troco para R$ 50,00 (R$ 14,10 de troco)". */
  detail: string | null;
  /** Grupo para o caixa somar (ex.: "Pagar na entrega · Dinheiro"). */
  group: string;
}

export interface TeamOrder {
  id: string;
  /** Número do pedido na loja, o que o cliente fala no balcão. */
  orderNumber: string | null;
  status: TeamOpenStatus;
  /** Quando o pedido foi feito, em ISO. */
  createdAt: string;
  fulfillmentType: "DELIVERY" | "PICKUP";
  lines: TeamOrderLine[];
  /** Observação geral do pedido. */
  note: string | null;
  total: number;
  payment: TeamOrderPayment;
}

export type TeamOrdersSource = "kitchen" | "financial";

export interface TeamOrdersSnapshot {
  version: 1;
  /** Quando foi salvo, em ISO. */
  savedAt: string;
  /** Loja dona dos pedidos. */
  companyId: string;
  source: TeamOrdersSource;
  orders: TeamOrder[];
}

/**
 * Pedido como a Cozinha (`/order/company/status/:status`) e o Financeiro
 * (`/order/company`) recebem: só os campos que a cópia lê. O cliente e a
 * entrega ficam de fora do tipo de propósito.
 */
export interface TeamSourceOrder {
  id: string;
  orderNumber?: number | string | null;
  status: string;
  created_at: string;
  fulfillmentType?: string | null;
  totalValue?: number | null;
  changeFor?: number | string | null;
  mercadoPagoOrderId?: string | null;
  observations?: string | null;
  orderedItems?: Array<
    RawOrderLine & { productId?: string | null; observations?: string | null }
  > | null;
  payments?: Array<{
    status?: string | null;
    paymentMethod?: string | null;
    paymentTiming?: string | null;
  } | null> | null;
}

function cleanText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

function isOpenStatus(status: string): status is TeamOpenStatus {
  return (TEAM_OPEN_STATUSES as readonly string[]).includes(status);
}

function toTeamPayment(order: TeamSourceOrder): TeamOrderPayment {
  const info = getCustomerPaymentInfo({
    payments: order.payments,
    changeFor: order.changeFor,
    totalValue: order.totalValue,
    mercadoPagoOrderId: order.mercadoPagoOrderId,
    fulfillmentType: order.fulfillmentType,
  });

  if (!info) {
    return {
      title: "Pagamento não registrado",
      detail: null,
      group: "Pagamento não registrado",
    };
  }

  if (info.tone !== "on_fulfillment") {
    return { title: info.title, detail: info.detail, group: info.title };
  }

  // A receber na entrega ou na retirada: o caixa soma por forma.
  const method = (order.payments ?? []).find(
    (payment) => payment && cleanText(payment.paymentMethod),
  )?.paymentMethod;
  return {
    title: info.title,
    detail: info.detail,
    group: `${info.title} · ${getPaymentMethodLabel(method ?? undefined)}`,
  };
}

/** Um pedido do back no formato da cópia, sem dado pessoal do cliente. */
export function toTeamOrder(order: TeamSourceOrder): TeamOrder | null {
  if (!isOpenStatus(order.status)) return null;

  const lines = (order.orderedItems ?? []).map((item) => ({
    ...toOrderLine(item),
    productId: cleanText(item.productId),
    note: cleanText(item.observations),
  }));

  const total = Number(order.totalValue);
  const orderNumber =
    order.orderNumber === null || order.orderNumber === undefined
      ? null
      : String(order.orderNumber);

  return {
    id: order.id,
    orderNumber,
    status: order.status,
    createdAt: order.created_at,
    fulfillmentType: order.fulfillmentType === "PICKUP" ? "PICKUP" : "DELIVERY",
    lines,
    note: cleanText(order.observations),
    total: Number.isFinite(total) ? total : 0,
    payment: toTeamPayment(order),
  };
}

/**
 * Guarda os pedidos em aberto da loja. A lista tem que ser a inteira: a cópia
 * troca a anterior. Com o back fora do ar não salva nada, para uma resposta
 * vazia da queda não apagar a cópia boa.
 */
export function saveTeamOrders(
  {
    companyId,
    source,
    orders,
  }: { companyId: string; source: TeamOrdersSource; orders: TeamSourceOrder[] },
  now = Date.now(),
) {
  if (isBackendDown()) return;

  const teamOrders = orders
    .map(toTeamOrder)
    .filter((order): order is TeamOrder => order !== null)
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
    .slice(-TEAM_ORDERS_LIMIT);

  const record: TeamOrdersSnapshot = {
    version: 1,
    savedAt: new Date(now).toISOString(),
    companyId,
    source,
    orders: teamOrders,
  };
  storageManager.local.set(STORAGE_KEYS.TEAM_OPEN_ORDERS, record);
}

export function clearTeamOrders() {
  storageManager.local.remove(STORAGE_KEYS.TEAM_OPEN_ORDERS);
}

function isSnapshot(value: unknown): value is TeamOrdersSnapshot {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<TeamOrdersSnapshot>;
  return (
    record.version === 1 &&
    typeof record.savedAt === "string" &&
    typeof record.companyId === "string" &&
    Array.isArray(record.orders)
  );
}

/** Quem está usando o aparelho, do jeito que o `auth-store` guarda. */
export interface TeamOrdersViewer {
  role?: string;
  companyId?: string | null;
}

/**
 * Cópia para quem está usando o aparelho, ou null.
 *
 * Null (sem conta) ainda mostra. Conta da equipe da mesma loja mostra. Outra
 * conta (cliente ou outra loja) apaga a cópia. Vencida (12 h) ou ilegível
 * também apaga.
 */
export function readTeamOrders(
  viewer: TeamOrdersViewer | null,
  now = Date.now(),
): TeamOrdersSnapshot | null {
  const stored = storageManager.local.get<unknown>(STORAGE_KEYS.TEAM_OPEN_ORDERS);
  if (stored === null) return null;

  if (!isSnapshot(stored)) {
    clearTeamOrders();
    return null;
  }

  const savedAt = Date.parse(stored.savedAt);
  const expired =
    !Number.isFinite(savedAt) ||
    now - savedAt > TEAM_ORDERS_MAX_AGE_MS ||
    savedAt > now + 60_000;
  const otherAccount =
    viewer !== null &&
    (!isCompanyStaffRole(viewer.role) || viewer.companyId !== stored.companyId);

  if (expired || otherAccount) {
    clearTeamOrders();
    return null;
  }

  return stored;
}

export interface TeamPaymentTotal {
  group: string;
  count: number;
  total: number;
}

/** Soma do caixa por grupo de pagamento, na ordem em que aparecem. */
export function summarizeTeamPayments(orders: TeamOrder[]): TeamPaymentTotal[] {
  const totals = new Map<string, TeamPaymentTotal>();
  for (const order of orders) {
    const current = totals.get(order.payment.group) ?? {
      group: order.payment.group,
      count: 0,
      total: 0,
    };
    current.count += 1;
    current.total = Math.round((current.total + order.total) * 100) / 100;
    totals.set(order.payment.group, current);
  }
  return [...totals.values()];
}
