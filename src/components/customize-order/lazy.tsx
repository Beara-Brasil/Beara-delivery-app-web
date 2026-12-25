"use client";

import dynamic from "next/dynamic";

/** Mesmo `import()` do componente abaixo, para adiantar com `useIdlePreload`. */
export const loadCustomizeOrder = () =>
  import("@/components/customize-order/customize-order");

/** Modal do prato fora do carregamento inicial: so aparece depois de um toque. */
export const CustomizeOrder = dynamic(
  () => loadCustomizeOrder().then((mod) => mod.CustomizeOrder),
  { ssr: false },
);
