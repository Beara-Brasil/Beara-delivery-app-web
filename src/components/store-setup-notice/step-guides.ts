import type { PageGuideItem } from "@/components/bili-guide/types";
import type { StoreSetupStepId } from "@/lib/store-setup";

/**
 * O que o Bili diz ao mostrar onde se faz cada passo do cadastro. O elemento
 * iluminado é o `target` do passo, em `src/lib/store-setup.ts`.
 */
export const stepGuides: Record<
  StoreSetupStepId,
  Omit<PageGuideItem, "target">
> = {
  menu: {
    title: "Adicionar Prato",
    what: "Toque no botão iluminado para abrir a janela do prato. Lá dentro também tem um botão Ajuda.",
  },
  address: {
    title: "Adicionar Endereço",
    what: "Toque no botão iluminado e preencha o endereço de onde a comida sai.",
    why: "é a partir dele que o app calcula o frete até o cliente.",
  },
  "mercado-pago": {
    title: "Conectar o Mercado Pago",
    what: "O botão iluminado abre o Mercado Pago. Entre na conta da loja e autorize a Beara.",
  },
  hours: {
    title: "Horário de Funcionamento",
    what: "Comece por aqui: marque cada dia em que a loja abre e ponha a hora. O botão de salvar aparece embaixo.",
    warning:
      "depois de salvar, a loja passa a aceitar pedidos nesses horários. Deixe para quando estiver tudo pronto.",
  },
};
