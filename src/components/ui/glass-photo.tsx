"use client";

import Image from "next/image";

import { cn } from "@/lib/utils";

/**
 * Foto inteira (object-contain) sobre ela mesma em tela cheia, atrás de um
 * vidro fosco: as sobras dos lados ficam com as cores da foto, em vez de
 * faixas cinza (ML-03). Usada no modal do produto e na lista de pratos da
 * loja.
 *
 * `inset`: folga em volta e cantos arredondados na foto da frente, para ela
 * "flutuar" sobre o vidro (no modal, que tem espaço). Sem `inset`, a foto da
 * frente ocupa a altura toda (miniaturas).
 */
export function GlassPhoto({
  src,
  alt,
  width,
  height,
  inset = false,
  className,
  imageClassName,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  inset?: boolean;
  className?: string;
  imageClassName?: string;
}) {
  return (
    <div className={cn("relative h-full w-full overflow-hidden", className)}>
      <Image
        width={width}
        height={height}
        src={src}
        alt=""
        aria-hidden
        className="absolute inset-0 h-full w-full object-cover"
      />
      {/* Vidro fosco, sem clarear: só desfoca a foto de trás. */}
      <div aria-hidden className="absolute inset-0 backdrop-blur-md" />
      <div
        className={cn(
          "relative flex h-full items-center justify-center",
          inset && "py-2",
        )}
      >
        <Image
          width={width}
          height={height}
          src={src}
          alt={alt}
          className={cn(
            "h-full w-auto max-w-full object-contain",
            inset && "rounded-lg",
            imageClassName,
          )}
        />
      </div>
    </div>
  );
}
