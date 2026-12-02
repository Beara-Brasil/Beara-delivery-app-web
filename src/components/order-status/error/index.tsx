import { MainHeader } from "@/components/main-header";
import { AnimatedBackground } from "@/components/ui/animated-background";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, PackageSearch } from "lucide-react";
import { useRouter } from "next/navigation";

type Props = {
  data: {
    totalItems: number;
    error: string | null;
  };
};

/**
 * Pedido que não carregou (link sem orderId, pedido de outra conta, falha
 * do back). Leva de volta para Meus pedidos, que é de onde a pessoa veio
 * quase sempre, e deixa a lista de lojas como segunda opção.
 */
export function ErrorPage({ data }: Props) {
  const router = useRouter();

  return (
    <AnimatedBackground showBlobs={false} className="min-h-screen bg-muted py-0">
      <MainHeader
        cartItems={data.totalItems}
        onCartClick={() => router.push("/cart")}
        showSearch={false}
        showLocation
        showCart
        showOrders
        showNotifications
      />
      <main className="px-3 pb-20 pt-24 sm:px-5 sm:pt-28 md:pb-10">
        <div className="mx-auto w-full max-w-[1000px]">
          <div className="mb-5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.push("/orders")}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
              aria-label="Voltar para Meus pedidos"
              title="Voltar para Meus pedidos"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <h1 className="text-[20px] font-extrabold tracking-[-0.02em] text-foreground sm:text-[22px]">
              Acompanhe seu pedido
            </h1>
          </div>

          <Card className="mx-auto flex max-w-md flex-col items-center border-border px-6 py-10 text-center shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <PackageSearch className="h-6 w-6" aria-hidden />
            </div>
            <h2 className="mt-4 text-base font-extrabold text-foreground">
              Pedido não encontrado
            </h2>
            <p className="mt-1 text-sm text-muted-foreground" role="alert">
              {data.error && data.error !== "Pedido não encontrado"
                ? data.error
                : "Não achamos este pedido. Confira na sua lista de pedidos."}
            </p>
            <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
              <Button
                type="button"
                onClick={() => router.push("/orders")}
                className="h-10 rounded-lg bg-brand-500 font-bold text-white hover:bg-brand-600"
              >
                Ver meus pedidos
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/#lojas")}
                className="h-10 rounded-lg border-border bg-card font-semibold"
              >
                Voltar para restaurantes
              </Button>
            </div>
          </Card>
        </div>
      </main>
    </AnimatedBackground>
  );
}
