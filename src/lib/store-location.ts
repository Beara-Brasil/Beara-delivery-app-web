import type { Restaurant } from "@/types/restaurant";

export type StoreLocation = {
  /** Endereço em uma linha, para mostrar ao cliente. */
  addressLine: string;
  /** Rota até a loja no Google Maps (abre o app no celular). */
  directionsUrl: string;
};

/**
 * Onde retirar o pedido: o primeiro endereço ativo da loja (DELETE de
 * endereço é soft delete, `isActive: false`; ausente conta como ativo).
 *
 * A rota usa o endereço em texto, como o link do entregador
 * (`buildMapsLink` em lib/delivery.ts): o Maps geocodifica na hora e não
 * depende de a loja ter cadastrado a coordenada certa.
 */
export function getStoreLocation(store: Pick<Restaurant, "Address"> | null | undefined): StoreLocation | null {
  const address = (store?.Address ?? []).find((item) => item.isActive !== false);
  if (!address) return null;

  const streetLine = [address.street, address.number].map((part) => part?.trim()).filter(Boolean).join(", ");
  const parts = [streetLine, address.neighborhood, address.city, address.state]
    .map((part) => part?.trim())
    .filter(Boolean);
  if (parts.length === 0) return null;

  const addressLine = parts.join(", ");
  const query = `${addressLine}, Brasil`;

  return {
    addressLine,
    directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`,
  };
}
