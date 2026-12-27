"use client";

import dynamic from "next/dynamic";

/** Mesmo `import()` do componente abaixo, para esperar junto com o texto. */
export const loadBiliGuide = () => import("./index");

/** O Bili fora do carregamento inicial: só baixa no toque em Ajuda. */
export const BiliGuide = dynamic(
  () => loadBiliGuide().then((mod) => mod.BiliGuide),
  { ssr: false },
);
