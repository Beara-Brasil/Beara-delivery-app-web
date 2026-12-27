import type { PageGuide } from "@/components/bili-guide/types";

/**
 * Ajuda de Clientes. Cada `target` é o `data-guide` de um elemento
 * da tela: mudou o item, confira o texto dele aqui.
 */
export const customersGuide: PageGuide = {
  intro: {
    title: "Oi, eu sou o Bili!",
    what: "Aqui estão as pessoas que já compraram na sua loja. É uma tela só para consultar.",
  },
  items: [
    {
      target: "total-de-clientes",
      title: "Total de clientes",
      what: "Conta quem já teve um pedido concluído nesta loja.",
      why: "quem só começou um pedido, ou cancelou, ainda não aparece.",
    },
    {
      target: "busca",
      title: "Busca",
      what: "Procura por nome, e-mail ou telefone, mas só entre os clientes da página aberta.",
      why: "se não achar, passe para a próxima página e procure de novo.",
    },
    {
      target: "ativo-e-inativo",
      title: "Ativo e Inativo",
      what: "É a situação da conta da pessoa na Beara.",
      warning: "inativo não quer dizer que ela parou de comprar.",
    },
    {
      target: "cliente-desde",
      title: "Cliente desde",
      what: "É o dia em que a pessoa criou a conta na Beara. Não é o dia da primeira compra na sua loja.",
    },
  ],
};
