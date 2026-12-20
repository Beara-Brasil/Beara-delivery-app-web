/**
 * Último pedido do cliente, guardado no próprio aparelho.
 *
 * Serve para a página de emergência (`/last-order`): quando o back cai, o
 * site continua no ar (Vercel), mas o restaurante perde a lista de pedidos.
 * O cliente ainda consegue mostrar o que pediu para a loja ou para quem
 * entrega, e ligar para a loja.
 *
 * O que NÃO entra (LDMF-424): nome, telefone, CPF, e-mail e endereço do
 * cliente, observações escritas por ele e qualquer dado de pagamento além da
 * forma escolhida. O telefone guardado é o da loja.
 *
 * Fica 12 horas. Sai antes disso no "Sair" do menu (auth-provider) e quando
 * outra conta entra no aparelho (`readLastOrder`).
 */

import { ONLINE_PAYMENT_OPTION } from "@/lib/online-payment";
import { STORAGE_KEYS, storageManager } from "@/utils/storage-manager";

export const LAST_ORDER_MAX_AGE_MS = 12 * 60 * 60 * 1000;

export interface LastOrderItem {
  name: string;
  quantity: number;
  /** Preço da linha por unidade, como estava no carrinho. */
  unitPrice: number;
  /** Tamanho, complementos e sabores, já em texto. */
  details: string[];
}

export interface LastOrder {
  version: 1;
  /** Quando foi salvo, em ISO. */
  savedAt: string;
  /** Conta que fez o pedido (id interno, não é dado pessoal). */
  ownerId: string;
  orderId: string | null;
  /** Número do pedido na loja, o que o cliente fala no balcão. */
  orderNumber: number | null;
  store: { id: string; name: string; phone: string | null };
  fulfillmentType: "DELIVERY" | "PICKUP";
  paymentLabel: string;
  items: LastOrderItem[];
  /**
   * Taxa de entrega cobrada (0 em retirada). Null quando não deu para saber.
   * Ausente em pedido salvo antes deste campo existir.
   */
  deliveryFee?: number | null;
  /** Desconto do pedido (cupom/frete), quando houve. */
  discount?: number;
  /** Total cobrado, já com entrega e desconto. */
  total: number;
}

/** Item do carrinho como o checkout tem (só o que a página usa). */
export interface LastOrderCartItem {
  name: string;
  quantity: number;
  price: number;
  variationLabel?: string;
  addOnLabels?: string[];
  flavorSummary?: string;
}

/**
 * Linhas do pedido sem nada que o cliente escreveu à mão: as observações dos
 * sabores (`flavorObservations`) ficam de fora de propósito.
 */
export function toLastOrderItems(items: LastOrderCartItem[]): LastOrderItem[] {
  return items.map((item) => {
    const details = [
      item.variationLabel,
      item.flavorSummary,
      ...(item.addOnLabels ?? []),
    ].filter(
      (text): text is string => typeof text === "string" && text.trim() !== "",
    );

    return {
      name: item.name,
      quantity: item.quantity,
      unitPrice: item.price,
      details,
    };
  });
}

const PAYMENT_LABELS: Record<string, string> = {
  cash: "Dinheiro",
  credit_card_machine: "Cartão de crédito",
  debit_card_machine: "Cartão de débito",
  pix_on_delivery: "Pix",
};

/**
 * Forma de pagamento em texto. Nas formas pagas na hora, diz se é na entrega
 * ou na retirada; o online diz só a forma, porque a página não sabe se o
 * pagamento foi aprovado.
 */
export function lastOrderPaymentLabel(
  option: string,
  fulfillmentType: LastOrder["fulfillmentType"],
): string {
  if (option === ONLINE_PAYMENT_OPTION) {
    return "Pix ou cartão online (Mercado Pago)";
  }
  const label = PAYMENT_LABELS[option];
  if (!label) return "Não informado";
  return `${label} na ${fulfillmentType === "PICKUP" ? "retirada" : "entrega"}`;
}

export function saveLastOrder(
  order: Omit<LastOrder, "version" | "savedAt">,
  now = Date.now(),
) {
  const record: LastOrder = {
    version: 1,
    savedAt: new Date(now).toISOString(),
    ...order,
  };
  storageManager.local.set(STORAGE_KEYS.LAST_ORDER, record);
}

export function clearLastOrder() {
  storageManager.local.remove(STORAGE_KEYS.LAST_ORDER);
}

function isLastOrder(value: unknown): value is LastOrder {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<LastOrder>;
  return (
    record.version === 1 &&
    typeof record.savedAt === "string" &&
    typeof record.ownerId === "string" &&
    typeof record.store?.name === "string" &&
    Array.isArray(record.items) &&
    typeof record.total === "number"
  );
}

/**
 * Último pedido para quem está usando o aparelho, ou null.
 *
 * `viewerId` é a conta logada. Null (sem conta) ainda mostra: quando o back
 * cai, a checagem de sessão do boot deixa o cliente deslogado no front, e é
 * justamente aí que a página precisa funcionar. Outra conta logada apaga o
 * pedido. Vencido (12 h) ou ilegível também apaga.
 */
export function readLastOrder(
  viewerId: string | null,
  now = Date.now(),
): LastOrder | null {
  const stored = storageManager.local.get<unknown>(STORAGE_KEYS.LAST_ORDER);
  if (stored === null) return null;

  if (!isLastOrder(stored)) {
    clearLastOrder();
    return null;
  }

  const savedAt = Date.parse(stored.savedAt);
  const expired =
    !Number.isFinite(savedAt) ||
    now - savedAt > LAST_ORDER_MAX_AGE_MS ||
    savedAt > now + 60_000;
  const otherAccount = viewerId !== null && viewerId !== stored.ownerId;

  if (expired || otherAccount) {
    clearLastOrder();
    return null;
  }

  return stored;
}
