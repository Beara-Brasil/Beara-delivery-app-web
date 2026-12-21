import type { Metadata } from "next";

import { SavedOrdersView } from "@/components/saved-orders-view";

export const metadata: Metadata = {
  title: "Pedidos salvos da loja",
  robots: { index: false, follow: false },
};

/**
 * Página da equipe para quando o back cair: os pedidos em aberto da loja
 * salvos neste aparelho, sem chamar o back (src/lib/team-offline-orders.ts).
 * Fica fora do middleware de propósito: com o back fora, a equipe é
 * deslogada no front e a página precisa abrir assim mesmo. A cópia não tem
 * dado pessoal do cliente.
 */
export default function SavedOrdersPage() {
  return <SavedOrdersView />;
}
