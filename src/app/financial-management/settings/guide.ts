import type { PageGuide } from "@/components/bili-guide/types";

/**
 * Ajuda de Configurações. Cada `target` é o `data-guide` de um elemento
 * da tela: mudou o item, confira o texto dele aqui.
 */
export const settingsGuide: PageGuide = {
  intro: {
    title: "Oi, eu sou o Bili!",
    what: "Aqui você ajusta como o Caixa trabalha. O que você muda já fica salvo, sem botão de salvar.",
  },
  items: [
    {
      target: "preferencias-locais",
      title: "Preferências locais",
      what: "As escolhas do Caixa valem só neste aparelho. Em outro celular ou computador, é preciso escolher de novo.",
      why: "cada caixa pode trabalhar do seu jeito.",
    },
    {
      target: "metodo-padrao",
      title: "Método de pagamento padrão",
      what: "É a forma que já vem marcada quando você anota algo no Caixa.",
      why: "se quase tudo é em dinheiro, você toca uma vez a menos.",
      warning: "confira a forma antes de salvar cada anotação.",
    },
    {
      target: "por-operacao",
      title: "Customização por operação",
      what: "Escolhe uma forma diferente para suprimento, venda, reembolso ou sangria.",
      why: "a sangria vem sem forma marcada, para você dizer de onde o dinheiro sai.",
    },
    {
      target: "confirmar-fechamento",
      title: "Confirmar antes de fechar o caixa",
      what: "Ligado, o Caixa pergunta mais uma vez antes de fechar.",
      why: "fechar o caixa não tem volta.",
    },
    {
      target: "mercado-pago",
      title: "Pagamento Online (Mercado Pago)",
      what: "Conecte a conta Mercado Pago da loja para o cliente pagar com Pix ou cartão pelo site.",
      why: "o pedido fica pago sozinho, sem ninguém confirmar.",
      warning:
        "a conexão vence de tempos em tempos. Se aparecer Conexão expirada, toque em Reconectar.",
    },
  ],
};
