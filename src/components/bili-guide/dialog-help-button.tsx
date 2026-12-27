"use client";

import { CircleHelp } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

import { BiliGuide, loadBiliGuide } from "./lazy";
import type { PageGuide, PageGuideLoader } from "./types";

interface DialogHelpButtonProps {
  /** Função do topo do arquivo, com `import()` dentro, como na tela. */
  guide: PageGuideLoader;
  /** O que a ajuda explica, para o leitor de tela: "Ajuda sobre o prato". */
  label: string;
  className?: string;
}

/**
 * Botão Ajuda para dentro de uma janela (`DialogContent`). O Bili entra por
 * cima e a janela continua aberta embaixo, com o que a pessoa digitou.
 *
 * Ponha depois do conteúdo, no fim do `DialogContent`: o primeiro botão da
 * janela recebe o foco quando ela abre, e não deve ser este.
 */
export function DialogHelpButton({
  guide,
  label,
  className,
}: DialogHelpButtonProps) {
  const [openGuide, setOpenGuide] = useState<PageGuide | null>(null);
  const [loading, setLoading] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const handleHelp = async () => {
    if (loading) return;
    // Tira o foco do campo, para o teclado do celular fechar: no iPhone,
    // tocar num botão não faz isso.
    buttonRef.current?.focus({ preventScroll: true });
    setLoading(true);
    try {
      const [content] = await Promise.all([guide(), loadBiliGuide()]);
      // Enquanto baixava, a janela fechou ou outra abriu por cima dela.
      const own = buttonRef.current?.closest('[role="dialog"]');
      if (!own || own.getAttribute("data-state") === "closed") return;
      const modals = document.querySelectorAll(
        '[role="dialog"], [role="alertdialog"]',
      );
      if (Array.from(modals).some((modal) => modal !== own)) return;
      setOpenGuide(content);
    } catch {
      toast.error(
        "Não foi possível abrir a ajuda. Confira a internet e tente de novo.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* No celular fica no canto oposto ao X: um toque errado fecharia a
          janela e perderia o que foi digitado. */}
      <button
        ref={buttonRef}
        type="button"
        onClick={handleHelp}
        aria-busy={loading || undefined}
        aria-label={label}
        title="Ajuda"
        className={cn(
          "absolute top-1.5 left-2.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-[9px] border border-border bg-card text-brand-500 transition-colors before:absolute before:-inset-1.5 hover:bg-brand-50 sm:top-2 sm:right-10 sm:left-auto dark:hover:bg-brand-950/40",
          className,
        )}
      >
        <CircleHelp className="h-4 w-4" />
      </button>
      {openGuide && (
        <BiliGuide
          guide={openGuide}
          onClose={() => setOpenGuide(null)}
          returnFocusRef={buttonRef}
        />
      )}
    </>
  );
}
