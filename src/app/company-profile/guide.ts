import type { PageGuide } from "@/components/bili-guide/types";

/**
 * Ajuda do Perfil da Empresa. Cada `target` é o `data-guide` de um elemento
 * da tela: mudou o item, confira o texto dele aqui.
 *
 * O horário é sempre o último item: salvar o horário é o que faz a loja
 * aceitar pedidos, então ninguém deve ser levado a preencher antes da hora.
 */
export const companyProfileGuide: PageGuide = {
  intro: {
    title: "Oi, eu sou o Bili!",
    what: "Aqui ficam os dados da loja, os que o cliente vê e os da empresa. Deixe o horário por último: no fim eu explico por quê.",
  },
  items: [
    {
      target: "pagina-publica",
      title: "Ver página pública",
      what: "Abre a página da loja do jeito que o cliente vê.",
      why: "é bom conferir depois de cada mudança.",
    },
    {
      target: "capa-e-logo",
      title: "Capa e logo",
      what: "São as imagens da página da loja. Toque nelas para trocar. A troca vale assim que você salva a foto.",
    },
    {
      target: "aberto-ou-fechado",
      title: "Aberto ou Fechado",
      what: "Mostra se a loja está aceitando pedidos agora.",
    },
    {
      target: "segue-o-caixa",
      title: "Segue o caixa",
      what: "A loja abre e fecha junto com o caixa, e não pelo horário.",
      warning: "com o caixa fechado, o cliente vê a loja fechada.",
    },
    {
      target: "informacoes",
      title: "Informações da Empresa",
      what: "Toque em Editar para mudar e em Salvar, aqui mesmo, para guardar.",
    },
    {
      target: "nome-fantasia",
      title: "Nome Fantasia",
      what: "É o nome que o cliente conhece, o da placa.",
    },
    {
      target: "razao-social",
      title: "Razão Social",
      what: "É o nome oficial da empresa, o que está no CNPJ.",
    },
    {
      target: "tipo-de-restaurante",
      title: "Tipo de restaurante",
      what: "Diz o que a loja serve, como pizza ou lanche. Escolha até 3.",
      why: "ajuda o cliente a achar você.",
    },
    {
      target: "formas-de-pagamento",
      title: "Formas de Pagamento",
      what: "Marque só o que você aceita na entrega ou na retirada. O cliente só vê as marcadas.",
      why: "o pagamento online é à parte e se liga em Configurações.",
    },
    {
      target: "endereco",
      title: "Endereço da Empresa",
      what: "É de onde a comida sai.",
      why: "a distância até o cliente é medida a partir daqui. Endereço errado muda quem consegue pedir.",
    },
    {
      target: "salvar-alteracoes",
      title: "Salvar alterações",
      what: "Guarda de uma vez o que você mudou em tipo, formas de pagamento e horário.",
      warning: "se você mexeu no horário, ele vai junto e a loja pode começar a receber pedidos.",
    },
    {
      target: "horario",
      title: "Horário de Funcionamento",
      what: "São os dias e as horas em que a loja aceita pedidos.",
      warning:
        "depois de salvar, a loja passa a aceitar pedidos nesses horários. Deixe para quando estiver tudo pronto. Um dia salvo não dá para apagar por aqui.",
    },
  ],
};
