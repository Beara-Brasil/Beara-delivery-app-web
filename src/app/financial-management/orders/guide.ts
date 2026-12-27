import type { PageGuide } from "@/components/bili-guide/types";

/**
 * Ajuda de Pedidos. Cada `target` é o `data-guide` de um elemento
 * da tela: mudou o item, confira o texto dele aqui.
 */
export const ordersGuide: PageGuide = {
  intro: {
    title: "Oi, eu sou o Bili!",
    what: "Esta tela é para consultar os pedidos da loja. Quem muda a etapa de um pedido é a Cozinha.",
  },
  items: [
    {
      target: "total",
      title: "Total",
      what: "Conta todos os pedidos da loja, de qualquer data.",
    },
    {
      target: "em-andamento",
      title: "Em andamento",
      what: "Junta os pedidos recebidos, os que aguardam pagamento, os que estão em produção e os prontos.",
      why: "são os que ainda não terminaram.",
    },
    {
      target: "concluidos",
      title: "Concluídos",
      what: "São os que já foram entregues ou retirados.",
      why: "só pedido concluído conta como receita no Dashboard.",
    },
    {
      target: "cancelados",
      title: "Cancelados",
      what: "São os que não vão mais ser feitos.",
    },
    {
      target: "filtro-de-status",
      title: "Filtro de status",
      what: "Mostra só os pedidos de uma etapa. As próximas explicações são sobre cada uma.",
    },
    {
      target: "filtro-de-status",
      title: "Aguard. Pagamento",
      what: "O cliente escolheu pagar online e o pagamento ainda não foi aprovado.",
      why: "o pedido só vai para a cozinha depois da aprovação.",
    },
    {
      target: "filtro-de-status",
      title: "Recebido",
      what: "O pedido chegou e ainda não começou a ser feito.",
    },
    {
      target: "filtro-de-status",
      title: "Pronto p/ Retirada",
      what: "A comida está pronta. Vale para quem vem buscar e para o que vai sair para entrega.",
    },
  ],
};
