"use client";

import { soundManager } from "@/lib/sound";
import { VolumeX } from "lucide-react";
import { usePathname } from "next/navigation";
import { type SyntheticEvent, useEffect, useSyncExternalStore } from "react";

const subscribe = (cb: () => void) => soundManager.subscribe(cb);

function stopEarlyUnlock(e: SyntheticEvent) {
  e.stopPropagation();
  // No App Router do Next.js a raiz delegada do React é o próprio `document`,
  // o mesmo alvo onde `installUnlockHandlers()` escuta pointerdown/touchstart;
  // sem stopImmediatePropagation(), esse listener irmão ainda dispararia.
  e.nativeEvent.stopImmediatePropagation();
}

/**
 * Aviso de som bloqueado (LDMF-458). O Chrome só libera áudio depois de um
 * toque na página: o tablet da cozinha que recarregou e ninguém tocou ficava
 * mudo sem avisar, e o pedido chegava em silêncio. O aviso some no primeiro
 * toque (em qualquer lugar da página, não só nele) ou se o som for desligado.
 *
 * LDMF-606: `pointerdown` e `touchstart` no próprio aviso não podem propagar
 * até o handler global no `document`, senão o áudio destrava no meio do toque,
 * o aviso desmonta antes de o dedo levantar e o `click` cai no botão de baixo.
 * O destravamento ao tocar no aviso fica só no `onClick`.
 */
export function SoundUnlockNotice() {
  const pathname = usePathname();
  const blocked = useSyncExternalStore(
    subscribe,
    () => soundManager.isAudioBlocked(),
    () => false,
  );
  const muted = useSyncExternalStore(
    subscribe,
    () => soundManager.isMuted(),
    () => true,
  );

  useEffect(() => {
    soundManager.installUnlockHandlers();
    soundManager.watchAudioState();
  }, []);

  // Em /saved-orders (servidor fora do ar) não chega pedido nem toca som, e o
  // botão tampava a lista.
  if (!blocked || muted || pathname === "/saved-orders") return null;

  return (
    <button
      type="button"
      onPointerDown={stopEarlyUnlock}
      onTouchStart={stopEarlyUnlock}
      onClick={(e) => {
        e.stopPropagation();
        soundManager.unlock();
      }}
      className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-brand-500 px-4 py-2.5 text-sm font-bold text-white shadow-lg transition-colors hover:bg-brand-600 md:bottom-6 print:hidden"
    >
      <VolumeX className="h-4 w-4 shrink-0" />
      Toque para ativar o som dos pedidos
    </button>
  );
}
