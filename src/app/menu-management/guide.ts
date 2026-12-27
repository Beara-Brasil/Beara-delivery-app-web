import type { PageGuide } from "@/components/bili-guide/types";

/**
 * Ajuda do Cardápio. Cada `target` é o `data-guide` de um elemento
 * da tela: mudou o item, confira o texto dele aqui.
 *
 * As duas abas usam o mesmo guia: só entra o que está na aba aberta. O que
 * fica dentro das janelas (custo, tamanhos, lote) é explicado no botão que
 * abre a janela, porque com ela aberta não dá para tocar em Ajuda.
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
      title: "Custo e Venda",
      what: "Na janela do prato, Custo é quanto você gasta para fazer. Venda é o que o cliente paga.",
      why: "é com o custo que o Dashboard calcula a margem.",
      warning: "o custo é obrigatório, mesmo sem o asterisco.",
    },
    {
      target: "adicionar-prato",
      title: "Qtd. Estoque",
      what: "É quantos você tem para vender. Cada pedido desconta sozinho, e pedido cancelado devolve. Se você faz na hora, marque Não controlo estoque deste prato.",
      why: "evita vender o que acabou.",
    },
    {
      target: "adicionar-prato",
      title: "Tamanhos",
      what: "É a segunda aba da janela do prato. Cada tamanho tem seu preço e seu estoque.",
      warning:
        "Mín. é o menor preço aceito: um tamanho não pode custar menos que a Venda do prato.",
    },
    {
      target: "adicionar-prato",
      title: "Sabores por pizza",
      what: "Em Tamanhos, diz quantos sabores o cliente pode escolher naquela pizza. Para dividir, as outras pizzas da categoria precisam ter um tamanho com o mesmo nome.",
    },
    {
      target: "adicionar-prato",
      title: "Proporção da receita e massa",
      what: "Em Tamanhos, a proporção é quanto da receita inteira aquele tamanho gasta. Baixar massa desconta uma massa por pizza, mesmo meio a meio. Só importa para quem controla ingredientes.",
      why: "a pizza pequena gasta menos que a grande.",
    },
    {
      target: "adicionar-prato",
      title: "Complementos",
      what: "É a terceira aba da janela do prato. São extras cobrados à parte, como queijo a mais.",
    },
    {
      target: "disponivel",
      title: "Disponível",
      what: "Desligue quando o prato faltar hoje e ligue quando voltar.",
      why: "ele para de ser vendido sem você apagar nada.",
    },
    {
      target: "editar-prato",
      title: "Receita e baixa de ingredientes",
      what: "Em Editar, liga o prato aos ingredientes. Baixa é descontar do estoque a cada venda. É opcional.",
      warning: "ingrediente sem saldo impede o cliente de fechar o pedido.",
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
