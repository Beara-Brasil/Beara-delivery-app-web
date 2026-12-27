import type { PageGuide } from "@/components/bili-guide/types";

/**
 * Ajuda do Controle de Caixa. Cada `target` é o `data-guide` de um elemento
 * da page.tsx: mudou o item na tela, confira o texto dele aqui.
 *
 * Os textos só prometem o que a tela faz. Antes de mudar um deles, confira na
 * tela o que ela mostra.
 */
export const cashRegisterGuide: PageGuide = {
  intro: {
    title: "Oi, eu sou o Bili!",
    what: "Este é o Caixa, o controle do dinheiro do turno. Posso explicar tudo ou só o que você escolher.",
  },
  items: [
    // Caixa fechado
    {
      target: "caixa-fechado",
      title: "Caixa fechado",
      what: "O turno ainda não começou. Venda, sangria e suprimento só podem ser anotados com o caixa aberto.",
      warning:
        "pagamento confirmado com o caixa fechado não entra no caixa depois. Abra antes de começar a vender.",
    },
    {
      target: "abrir-fundo-de-troco",
      title: "Fundo de troco",
      what: "Digite quanto dinheiro vai ficar na gaveta para dar troco.",
      why: "esse dinheiro já estava lá e não pode ser contado como venda.",
    },
    {
      target: "abrir-caixa",
      title: "Abrir caixa",
      what: "Começa o turno. O botão libera depois que você digita o fundo de troco. Quem abre fica responsável e é quem vê os totais.",
    },
    // Caixa aberto
    {
      target: "caixa-aberto",
      title: "Caixa aberto",
      what: "O turno começou. Aqui aparece quem abriu e a que horas. Só quem abriu vê os totais e anota entrada ou saída.",
      why: "fica claro quem responde pelo dinheiro do turno.",
    },
    {
      target: "fundo-de-troco",
      title: "Fundo de troco",
      what: "É o dinheiro que já estava na gaveta quando o caixa abriu.",
      why: "serve para dar troco e não pode ser contado como venda.",
    },
    {
      target: "entrada",
      title: "Venda",
      what: "Em Entrada, anote só a venda feita fora do sistema.",
      warning:
        "pagamento confirmado no sistema entra sozinho. Se anotar de novo, conta duas vezes.",
    },
    {
      target: "entrada",
      title: "Suprimento",
      what: "É colocar dinheiro na gaveta sem ser venda. Exemplo: faltou troco e você trouxe R$ 50.",
      why: "sem anotar, sobra dinheiro na gaveta e ninguém sabe de onde veio.",
    },
    {
      target: "saida",
      title: "Sangria",
      what: "É tirar dinheiro da gaveta no meio do turno, para guardar ou pagar uma conta.",
      why: "fica menos dinheiro à mão. Sem anotar, parece que faltou dinheiro.",
    },
    {
      target: "saida",
      title: "Reembolso",
      what: "É devolver o dinheiro a um cliente.",
      warning:
        "o que você reembolsa em Pagamentos, com o caixa aberto, já aparece aqui.",
    },
    {
      target: "entradas-e-saidas",
      title: "Entradas e Saídas",
      what: "É quanto entrou e quanto saiu no turno. Entradas somam vendas e suprimentos. Saídas somam sangrias e reembolsos.",
    },
    {
      target: "por-forma-de-pagamento",
      title: "Valor líquido",
      what: "É o que entrou menos o que saiu, em cada forma de pagamento.",
      why: "Pix e cartão não ficam na gaveta, então cada forma é conferida separada.",
    },
    {
      target: "esperado-na-gaveta",
      title: "Esperado na gaveta",
      what: "É o fundo de troco, mais o dinheiro que entrou, menos o que saiu.",
      why: "comparando com as notas que você contou, dá para ver se sobrou ou faltou.",
    },
    {
      target: "fechar-caixa",
      title: "Fechar caixa",
      what: "Encerra o turno. Conte o dinheiro da gaveta e digite em Valor contado. A tela mostra se sobrou ou faltou antes de você confirmar.",
      warning: "confira nessa hora. Depois de fechar, não dá para desfazer.",
    },
    {
      target: "extrato",
      title: "Extrato de movimentos",
      what: "É a lista do que entrou e saiu. Automático veio de um pagamento. Manual foi alguém que anotou.",
      why: "se a conta não bater, é aqui que dá para achar o erro.",
    },
  ],
};
