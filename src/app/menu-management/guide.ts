import type { PageGuide } from "@/components/bili-guide/types";

/**
 * Ajuda do Cardápio. Cada `target` é o `data-guide` de um elemento
 * da tela: mudou o item, confira o texto dele aqui.
 *
 * As duas abas usam o mesmo guia: só entra o que está na aba aberta. A janela
 * do prato tem a própria Ajuda (`dish-guide.ts`). A do ingrediente ainda não:
 * os campos dela são explicados no botão que a abre.
 */
export const menuGuide: PageGuide = {
  intro: {
    title: "Oi, eu sou o Bili!",
    what: "Aqui você monta o que a loja vende. Eu explico a aba que está aberta. Para ver a outra, troque de aba e toque em Ajuda de novo.",
  },
  items: [
    {
      target: "abas",
      title: "Pratos e Ingredientes",
      what: "Pratos é o que o cliente compra. Ingredientes é o que você gasta para fazer. Controlar ingredientes é opcional: dá para vender só com os pratos.",
    },
    // Aba Pratos
    {
      target: "previa",
      title: "Prévia",
      what: "Mostra o cardápio como o cliente vê.",
    },
    {
      target: "duplicar",
      title: "Duplicar",
      what: "Copia um prato com tamanhos, complementos e foto. Toque aqui e depois no prato. A cópia já vem indisponível, para você trocar o nome antes de vender.",
      why: "poupa tempo quando um prato é parecido com outro.",
    },
    {
      target: "adicionar-prato",
      title: "Adicionar Prato",
      what: "Abre a janela do prato, com preço, estoque, tamanhos e complementos. Lá dentro também tem um botão Ajuda, e eu explico cada campo.",
    },
    {
      target: "disponivel",
      title: "Disponível",
      what: "Desligue quando o prato faltar hoje e ligue quando voltar.",
      why: "ele para de ser vendido sem você apagar nada.",
    },
    {
      target: "editar-prato",
      title: "Editar",
      what: "Abre a mesma janela, com o que já está salvo e a mesma Ajuda. A receita de ingredientes fica aqui, porque só aparece em prato já criado.",
    },
    // Aba Ingredientes
    {
      target: "adicionar-ingrediente",
      title: "Unidade e Saldo em estoque",
      what: "Saldo é quanto você tem agora, em gramas, mililitros ou unidades. Exemplo: 5 kg são 5000 g.",
      why: "é dele que sai o que cada prato gasta.",
    },
    {
      target: "adicionar-ingrediente",
      title: "Custo e Fornecedor",
      what: "É quanto você paga e de quem compra.",
      why: "ajuda a comparar preço na próxima compra.",
    },
    {
      target: "adicionar-ingrediente",
      title: "Lote",
      what: "É o número que vem na embalagem.",
      why: "se o fornecedor avisar de um problema, você sabe qual separar.",
    },
    {
      target: "adicionar-ingrediente",
      title: "Validade",
      what: "É a data que vem na embalagem, para você consultar aqui.",
      warning: "o sistema não avisa quando vence. Continue conferindo na prateleira.",
    },
    {
      target: "adicionar-ingrediente",
      title: "Alergênico",
      what: "Marca o que pode dar alergia, como glúten ou amendoim.",
      warning: "o cliente não vê essa marca. Escreva também na descrição do prato.",
    },
    {
      target: "saldo-do-ingrediente",
      title: "Saldo do ingrediente",
      what: "É o que ainda resta. Diminui sozinho quando vende um prato ligado a ele. Quando chegar compra nova, toque em Editar e atualize o número.",
      why: "dá para ver o que está acabando antes de faltar.",
    },
  ],
};
