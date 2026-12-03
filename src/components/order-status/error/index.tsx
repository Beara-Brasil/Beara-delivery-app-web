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
      <main className="min-h-screen bg-gradient-to-b from-brand-50/70 via-muted to-muted px-3 pb-20 pt-24 dark:from-brand-950/20 sm:px-5 sm:pt-28 md:pb-10">
        <div className="mx-auto w-full max-w-[1120px]">
          <div className="mb-6 flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => router.push("/orders")}
              className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border/70 bg-card text-foreground shadow-[0_4px_14px_rgba(16,18,22,.08)] transition-all hover:-translate-x-0.5 hover:border-brand-300 hover:text-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 sm:h-12 sm:w-12"
              aria-label="Voltar para Meus pedidos"
              title="Voltar para Meus pedidos"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h1 className="text-xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Acompanhe seu pedido
            </h1>
          </div>

          <Card className="mx-auto flex max-w-md flex-col items-center rounded-2xl border-border/70 px-6 py-10 text-center shadow-[0_8px_30px_rgba(16,18,22,.05)]">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950/40 dark:text-brand-400">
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
                className="h-11 rounded-xl bg-gradient-to-r from-brand-500 to-brand-600 font-bold text-white shadow-[0_6px_18px_var(--tw-shadow-color)] shadow-brand-500/30 hover:from-brand-500 hover:to-brand-600"
              >
                Ver meus pedidos
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/#lojas")}
                className="h-11 rounded-xl border-border bg-card font-semibold"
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
