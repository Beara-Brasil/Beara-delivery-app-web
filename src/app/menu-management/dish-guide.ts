import type { PageGuide } from "@/components/bili-guide/types";

/**
 * Ajuda da janela do prato (Adicionar e Editar). Cada `target` é o
 * `data-guide` de um elemento da janela: mudou o campo, confira o texto aqui.
 *
 * As três abas usam o mesmo guia: a aba fechada não está na tela, então os
 * itens dela saem da lista sozinhos.
 */
export const dishGuide: PageGuide = {
  intro: {
    title: "Oi, eu sou o Bili!",
    what: "Eu explico a aba que está aberta. Para ver outra, troque de aba e toque em Ajuda de novo. Abrir a Ajuda não apaga o que você digitou.",
  },
  items: [
    {
      target: "prato-abas",
      title: "Dados, Tamanhos e Complementos",
      what: "Dados do Prato é a parte obrigatória. Tamanhos e Complementos são opcionais: dá para vender sem eles.",
    },
    // Aba Dados do Prato
    {
      target: "prato-fotos",
      title: "Fotos do Prato",
      what: "Pode pôr mais de uma. A primeira é a que aparece no cardápio.",
      why: "o cliente vê o prato antes de pedir.",
    },
    {
      target: "prato-categoria",
      title: "Categoria",
      what: "É o grupo em que o prato aparece, como Pizzas ou Bebidas. Se a categoria tem pizza no nome, a aba Tamanhos já abre com as opções de sabores.",
      why: "o cliente acha mais rápido o que quer.",
    },
    {
      target: "prato-descricao",
      title: "Descrição",
      what: "Conte o que vem no prato. Escreva também o que pode dar alergia, como glúten ou amendoim.",
      why: "o cliente não vê a marca de alergênico dos ingredientes.",
    },
    {
      target: "prato-custo",
      title: "Custo",
      what: "É quanto você gasta para fazer o prato.",
      why: "é com o custo que o Dashboard calcula a margem.",
      warning: "o custo é obrigatório, mesmo sem o asterisco.",
    },
    {
      target: "prato-venda",
      title: "Venda",
      what: "É o que o cliente paga. Se o prato tem tamanhos, é o menor preço que um tamanho pode ter.",
    },
    {
      target: "prato-estoque",
      title: "Qtd. Estoque",
      what: "É quantos você tem para vender. Cada pedido desconta sozinho. Se você faz na hora, marque Não controlo estoque deste prato.",
      why: "evita vender o que acabou.",
    },
    {
      target: "prato-disponivel",
      title: "Disponível para venda",
      what: "Desmarcado, o prato fica salvo, mas o cliente não consegue pedir.",
      why: "dá para montar o prato com calma antes de vender.",
    },
    {
      target: "prato-receita",
      title: "Receita e baixa de ingredientes",
      what: "Liga o prato aos ingredientes. Baixa é descontar do estoque a cada venda. É opcional.",
      warning: "ingrediente sem saldo impede o cliente de fechar o pedido.",
    },
    // Aba Tamanhos
    {
      target: "tamanho-sugestoes",
      title: "Usar um tamanho que já existe",
      what: "São os tamanhos que outros pratos desta categoria já têm. Tocar em um preenche o nome, os sabores, a receita e a massa.",
      why: "poupa tempo e deixa o nome igual nas pizzas.",
    },
    {
      target: "tamanho-nome",
      title: "Nome do tamanho",
      what: "É o que o cliente escolhe, como Broto ou Grande. Nas pizzas da mesma categoria, repita o mesmo nome.",
      why: "só dá para dividir pizzas que têm um tamanho com nome igual.",
    },
    {
      target: "tamanho-preco",
      title: "Preço",
      what: "É o preço inteiro deste tamanho, e não um valor que soma na Venda.",
      warning:
        "Mín. é o menor preço aceito: um tamanho não pode custar menos que a Venda do prato.",
    },
    {
      target: "tamanho-estoque",
      title: "Estoque",
      what: "É quantos você tem deste tamanho. Com tamanhos, vale este estoque, e não o do prato. Se você faz na hora, marque Não controlar estoque.",
      why: "um tamanho pode acabar antes do outro.",
    },
    {
      target: "tamanho-e-pizza",
      title: "É pizza?",
      what: "Abre as opções de sabores, receita e massa. Se for pizza, abra e toque em Ajuda de novo, que eu explico cada uma.",
    },
    {
      target: "tamanho-sabores",
      title: "Sabores por pizza",
      what: "É quantos sabores o cliente pode escolher. Para dividir, as outras pizzas da categoria precisam de um tamanho com o mesmo nome.",
    },
    {
      target: "tamanho-receita",
      title: "Proporção da receita",
      what: "É quanto da receita inteira este tamanho gasta. Só importa para quem controla ingredientes.",
      why: "a pizza pequena gasta menos que a grande.",
    },
    {
      target: "tamanho-massa",
      title: "Baixar massa do estoque",
      what: "Desconta uma massa por pizza, mesmo meio a meio. Só para quem controla ingredientes.",
      why: "a pizza dividida usa uma massa só.",
    },
    {
      target: "tamanho-adicionar",
      title: "Adicionar tamanho",
      what: "Põe o tamanho na lista. Se o primeiro custar mais que a Venda, entra junto um Pequeno com o preço dela.",
      warning: "trocar de aba sem tocar aqui apaga o que você digitou.",
    },
    // Aba Complementos
    {
      target: "complemento-campos",
      title: "Nome e Preço extra",
      what: "Complemento é um extra cobrado à parte, como queijo a mais. O Preço extra soma no valor do prato.",
    },
    {
      target: "complemento-disponivel",
      title: "Disponível",
      what: "Desmarque quando o extra faltar e marque quando voltar.",
      why: "ele para de ser vendido sem você apagar nada.",
    },
    {
      target: "complemento-adicionar",
      title: "Adicionar complemento",
      what: "Põe o extra na lista do prato.",
      warning: "trocar de aba sem tocar aqui apaga o que você digitou.",
    },
    // Rodapé, em todas as abas
    {
      target: "prato-salvar",
      title: "Criar ou Atualizar Prato",
      what: "Prato novo só é salvo aqui, com tudo junto. Em prato já criado, tamanhos, complementos e receita salvam no botão de cada um, e o resto salva aqui.",
      warning: "o botão voltar do celular sai sem salvar.",
    },
  ],
};
