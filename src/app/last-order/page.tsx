import type { Metadata } from "next";

import { LastOrderView } from "@/components/last-order-view";

export const metadata: Metadata = {
  title: "Seu último pedido",
  robots: { index: false, follow: false },
};

/**
 * Página de emergência para quando o back cair: mostra o último pedido salvo
 * neste aparelho, sem chamar o back (src/lib/last-order.ts).
 */
export default function LastOrderPage() {
  return <LastOrderView />;
}
