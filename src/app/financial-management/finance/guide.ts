import type { PageGuide } from "@/components/bili-guide/types";

/**
 * Ajuda de Pagamentos. Cada `target` é o `data-guide` de um elemento
 * da tela: mudou o item, confira o texto dele aqui.
 *
 * "Reprocessar" fica sem explicação por enquanto.
 */
export const financeGuide: PageGuide = {
  intro: {
    title: "Oi, eu sou o Bili!",
    what: "Aqui ficam os pagamentos dos pedidos. É onde você confirma o que recebeu e devolve o que for preciso.",
  },
  items: [
    {
      target: "total-em-pagamentos",
      title: "Total em pagamentos",
      what: "Soma os pagamentos que estão na lista agora.",
      warning:
        "entram também os pendentes e os reembolsados. Não é o quanto a loja faturou.",
    },
    {
      target: "quando-paga",
      title: "Na entrega/retirada e No pedido",
      what: "Diz quando o cliente paga. Na entrega/retirada é ao receber a comida. No pedido é na hora de pedir.",
    },
    {
      target: "pendente",
      title: "Pendente",
      what: "O pagamento ainda não foi confirmado. Enquanto estiver assim, ele não entra no caixa.",
    },
    {
      target: "alterar-forma",
      title: "Alterar",
      what: "Troca a forma de um pagamento pendente. Exemplo: o cliente disse cartão e pagou em dinheiro.",
      why: "a venda entra no caixa na forma que está aqui. Se estiver errada, a gaveta não bate.",
      warning: "troque antes de confirmar. Depois não dá mais.",
    },
    {
      target: "confirmar",
      title: "Confirmar",
      what: "Toque quando o dinheiro entrou de verdade.",
      why: "é a confirmação que leva a venda para o caixa, se ele estiver aberto.",
    },
    {
      target: "confirmar",
      title: "Código da Transação / NSU",
      what: "Em Confirmar, a tela pede esse número. Ele sai no comprovante da maquininha e é opcional.",
      why: "ajuda a achar o pagamento se houver dúvida.",
    },
    {
      target: "rejeitar",
      title: "Rejeitar",
      what: "Use quando o dinheiro não entrou. O pagamento passa para Falhou.",
      warning: "confira antes. Depois de rejeitar, ele não volta a ser pendente.",
    },
    {
      target: "reembolsar",
      title: "Reembolsar",
      what: "Pago online, o dinheiro volta ao cliente pelo Mercado Pago. Pago na entrega, quem devolve é você.",
      warning: "se o pedido ainda não foi concluído, ele é cancelado.",
    },
  ],
};
