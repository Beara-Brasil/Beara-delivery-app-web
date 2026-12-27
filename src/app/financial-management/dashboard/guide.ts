import type { PageGuide } from "@/components/bili-guide/types";

/**
 * Ajuda do Dashboard. Cada `target` é o `data-guide` de um elemento
 * da tela: mudou o item, confira o texto dele aqui.
 *
 * "Ticket médio" e "Capital em estoque" ficam sem explicação por enquanto.
 */
export const dashboardGuide: PageGuide = {
  intro: {
    title: "Oi, eu sou o Bili!",
    what: "Este é o Dashboard, o resumo do dinheiro da loja. Ele só mostra: nada aqui muda um pedido ou um pagamento.",
  },
  items: [
    {
      target: "periodo",
      title: "Período",
      what: "Escolha de quando são os números: hoje, 7 dias, o mês ou as datas que você quiser.",
      why: "olhar só um dia engana. Um dia fraco pode estar em uma semana boa.",
    },
    {
      target: "precisa-de-atencao",
      title: "Precisa de atenção",
      what: "Mostra pagamentos que ninguém confirmou e o caixa que está aberto. Toque para ir até lá. Caixa aberto há mais de 12 horas fica em destaque.",
      why: "esquecidos, eles bagunçam a conta do dia.",
    },
    {
      target: "comparacao",
      title: "Comparação",
      what: "A porcentagem ao lado do número compara com o período anterior do mesmo tamanho. Um traço quer dizer que não há com o que comparar.",
      why: "o número sozinho não diz se a loja melhorou ou piorou.",
    },
    {
      target: "margem",
      title: "Margem",
      what: "É a parte da receita que sobra depois das despesas. Com 40%, de cada R$ 100 sobram R$ 40.",
      why: "vender muito não adianta se sobra pouco.",
    },
    {
      target: "receita",
      title: "Receita",
      what: "É a soma dos pedidos concluídos no período.",
      why: "pedido em andamento ainda pode ser cancelado, por isso não entra.",
    },
    {
      target: "despesas",
      title: "Despesas",
      what: "É o custo dos pratos e ingredientes vendidos, mais entregas e descontos. O custo vem do que você preencheu no Cardápio.",
      warning: "aluguel, salário e luz não entram.",
    },
    {
      target: "cancelamento",
      title: "Taxa de cancelamento",
      what: "Mostra quantos pedidos foram cancelados no período. Se subir, procure o motivo: item em falta, demora, endereço errado.",
      why: "pedido cancelado é venda perdida.",
    },
    {
      target: "receita-presa",
      title: "Receita presa",
      what: "É o valor dos pedidos feitos que ainda não foram concluídos.",
      why: "enquanto o pedido não é concluído, a venda não conta como receita.",
    },
    {
      target: "composicao-das-despesas",
      title: "Composição das despesas",
      what: "Divide as despesas por tipo, da maior para a menor.",
      why: "mostra onde vale a pena economizar primeiro.",
    },
    {
      target: "receita-por-dia",
      title: "Receita por dia",
      what: "Mostra quanto entrou de pedidos concluídos em cada dia.",
      why: "ajuda a saber em quais dias preparar mais comida e chamar mais gente.",
    },
    {
      target: "top-produtos",
      title: "Top produtos",
      what: "São os 5 produtos mais vendidos no período, com a quantidade de cada um.",
      why: "são os que mais saem, então não podem faltar.",
    },
  ],
};
