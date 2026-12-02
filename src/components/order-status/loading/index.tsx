import { MainHeader } from "@/components/main-header";
import { AnimatedBackground } from "@/components/ui/animated-background";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useCartActions } from "@/hooks/use-cart-actions";
import { useRouter } from "next/navigation";

/** Esqueleto com o mesmo desenho da tela pronta, para nada pular ao carregar. */
export function LoadingPage() {
  const router = useRouter();
  const { totalItems } = useCartActions();

  return (
    <AnimatedBackground showBlobs={false} className="min-h-screen bg-muted py-0">
      <MainHeader
        cartItems={totalItems}
        onCartClick={() => router.push("/cart")}
        showSearch={false}
        showLocation
        showCart
        showOrders
        showNotifications
      />
      <main
        className="px-3 pb-20 pt-24 sm:px-5 sm:pt-28 md:pb-10"
        aria-busy="true"
        aria-label="Carregando o pedido"
      >
        <div className="mx-auto w-full max-w-[1000px]">
          <div className="mb-5 flex items-center gap-2">
            <Skeleton className="h-9 w-9 rounded-lg" />
            <div className="space-y-1.5">
              <Skeleton className="h-6 w-52" />
              <Skeleton className="h-4 w-24" />
            </div>
          </div>

          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
            <div className="flex flex-col gap-3">
              <Card className="space-y-5 border-border p-4 shadow-sm sm:p-5">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-6 w-full" />
                <div className="grid grid-cols-4 gap-3">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <Skeleton key={index} className="h-4" />
                  ))}
                </div>
                <div className="flex flex-col items-center gap-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 w-64 max-w-full" />
                </div>
              </Card>
              <Card className="space-y-3 border-border p-4 shadow-sm sm:p-5">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-2/3" />
              </Card>
            </div>
            <Card className="space-y-3 border-border p-4 shadow-sm sm:p-5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-4/5" />
              <Skeleton className="h-6 w-full" />
            </Card>
          </div>
        </div>
      </main>
    </AnimatedBackground>
  );
}
