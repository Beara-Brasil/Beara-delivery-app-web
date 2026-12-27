import type { PageGuide } from "@/components/bili-guide/types";

/**
 * Ajuda de Categorias. Cada `target` é o `data-guide` de um elemento
 * da tela: mudou o item, confira o texto dele aqui.
 */
export const categoriesGuide: PageGuide = {
  intro: {
    title: "Oi, eu sou o Bili!",
    what: "Aqui você organiza o cardápio em grupos. Cada um vira uma aba para o cliente.",
  },
  items: [
    {
      target: "adicionar-categoria",
      title: "Categoria",
      what: "É um grupo do cardápio, como Pizzas ou Bebidas. O nome precisa de pelo menos 5 letras.",
      why: "o cliente acha mais rápido o que quer.",
    },
    {
      target: "ordenar",
      title: "Ordenar",
      what: "Muda a ordem das abas. Use as setas e toque em Salvar ordem.",
      why: "o que você mais quer vender pode aparecer primeiro.",
      warning: "sem salvar, nada muda para o cliente.",
    },
    {
      target: "ativa-ou-oculta",
      title: "Ativa e Oculta",
      what: "Ocultar tira a categoria da loja e deixa todos os pratos dela indisponíveis.",
      warning: "se um prato também estiver em outra categoria, ele para de vender lá também.",
    },
    {
      target: "sem-itens",
      title: "Sem itens",
      what: "A categoria ainda não tem prato, então o cliente não vê.",
      why: "para ela aparecer, escolha essa categoria em um prato do Cardápio.",
    },
    {
      target: "remover-categoria",
      title: "Remover",
      what: "Apaga a categoria, mas não apaga os pratos.",
      warning: "não dá para desfazer. Prato que ficar sem categoria vai para a aba Outros.",
    },
    {
      target: "previa",
      title: "Prévia no app",
      what: "Mostra as abas e os pratos como o cliente vê. Toque nas abas para testar.",
    },
  ],
};
