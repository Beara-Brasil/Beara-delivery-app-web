import type { PageGuide } from "@/components/bili-guide/types";

/**
 * Ajuda da Equipe. Cada `target` é o `data-guide` de um elemento
 * da tela: mudou o item, confira o texto dele aqui.
 */
export const teamGuide: PageGuide = {
  intro: {
    title: "Oi, eu sou o Bili!",
    what: "Aqui você escolhe quem entra no painel da loja e o que cada pessoa pode ver.",
  },
  items: [
    {
      target: "convidar",
      title: "Convidar Membro",
      what: "Manda um convite por e-mail. Depois de aceitar, a pessoa entra de novo na conta para ver o painel.",
      warning:
        "ela já precisa ter conta na Beara com esse e-mail e não pode estar na equipe de outra loja.",
    },
    {
      target: "convidar",
      title: "Gerente",
      what: "É uma das funções do convite. Cuida do cardápio, da equipe, da cozinha e do financeiro. Não abre o Perfil da Empresa.",
      why: "ajuda a tocar a loja quando você não está.",
    },
    {
      target: "convidar",
      title: "Cozinheiro",
      what: "No painel, vê só a Cozinha.",
      why: "quem prepara a comida não precisa ver o dinheiro da loja.",
    },
    {
      target: "convidar",
      title: "Financeiro",
      what: "Vê o caixa, os pagamentos, os pedidos, os clientes e os resultados. Não mexe no cardápio nem na equipe.",
      why: "alguém cuida das contas sem mexer no resto da loja.",
    },
    {
      target: "remover",
      title: "Remover",
      what: "A pessoa perde o acesso ao painel. A conta dela na Beara continua existindo.",
      why: "quem saiu da loja não deve continuar vendo os dados.",
    },
  ],
};
