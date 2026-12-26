// Textos da landing de restaurantes num lugar só (LDMF-538). Só entra aqui o
// que o app faz hoje: frete estimado por endereço (o tempo de entrega está
// escondido, LDMF-534), entrega feita pelo próprio restaurante e nenhuma
// promoção ativa. Prometer o que não existe já virou problema antes.
//
// Texto da inauguração: as frases marcadas com "ABERTURA" vencem no dia em que
// a Beara abrir. O que entra no lugar está em docs/decisoes.md.

export const REGISTER_HREF = "/restaurant-register";
export const LOGIN_HREF = "/?openAuth=true";

export const NAV_LINKS = [
  { href: "#como-funciona", label: "Como funciona" },
  { href: "#vantagens", label: "Vantagens" },
  { href: "#duvidas", label: "Dúvidas" },
] as const;

export const HERO = {
  kicker: ">_ SEJA UM PARCEIRO BEARA",
  // ABERTURA: título e a última frase do texto.
  title: "A Beara está em inauguração. Venha abrir com a gente.",
  text: "Pedidos online para o seu restaurante: você cozinha e entrega, o painel organiza os pedidos. Começamos por Castelo e região, e o cadastro é aberto para todo o Brasil.",
} as const;

// Os passos aparecem também no cadastro (/restaurant-register), no computador.
export const STEPS = [
  {
    title: "Cadastre a loja",
    text: "Envie os dados do restaurante e o raio de entrega. A conta fica pronta na hora.",
  },
  {
    title: "Monte o cardápio",
    text: "Categorias, preços e fotos reais dos seus pratos.",
  },
  {
    title: "Deixe a loja pronta",
    // ABERTURA: a frase do horário. Preencher o horário abre a loja para pedidos.
    text: "Preencha o endereço e conecte o Mercado Pago para receber online. O horário de funcionamento fica por último: é ele que abre a loja para pedidos, e a gente combina o dia com você.",
  },
].map((step, i) => ({ ...step, n: String(i + 1).padStart(2, "0") }));

export const ADVANTAGES = [
  {
    // Mesma regra da seção de comissão dos Termos (/terms). Mudou lá, muda aqui,
    // na pergunta "Quanto custa para participar?" e no cadastro (/restaurant-register).
    title: "5% por pedido, sem mensalidade",
    text: "A comissão é sobre o valor total do pedido, com a taxa de entrega. Não tem taxa de adesão. Nos pagamentos online, a taxa do Mercado Pago é à parte.",
  },
  {
    title: "Frete calculado por endereço",
    text: "O sistema calcula o frete pelo endereço do cliente, sem você precisar fazer a conta.",
  },
  {
    title: "Cozinha organizada",
    text: "Os pedidos ficam separados por etapa: novos, em preparo e prontos.",
  },
  {
    title: "Painel simples",
    text: "Atualize o status dos pedidos e edite o cardápio pelo celular ou pelo computador.",
  },
].map((item, i) => ({ ...item, n: String(i + 1).padStart(2, "0") }));

export const FAQ = [
  {
    question: "Preciso ter entregador próprio?",
    answer:
      "Sim, a entrega é por conta do restaurante. Pode ser entregador seu ou contratado por você.",
  },
  {
    question: "Quanto custa para participar?",
    answer:
      "A Beara cobra 5% sobre o valor total de cada pedido, incluindo a taxa de entrega. Não tem mensalidade nem taxa de adesão: você cadastra a loja sem pagar nada. Para receber pagamentos online, conecte a conta Mercado Pago do restaurante no painel. Nesses pedidos, o Mercado Pago cobra a própria taxa, separada dos 5%.",
  },
  {
    // Sem prometer que a loja aparece na hora: a lista do app não mostra toda
    // loja recém-cadastrada (Kauan, 28/11).
    // ABERTURA: a frase dos pedidos.
    question: "Em quanto tempo consigo começar?",
    answer:
      "O cadastro é imediato: você confirma o e-mail e já entra no painel para montar o cardápio. Os pedidos começam na abertura, e a gente combina o dia com você.",
  },
  {
    // ABERTURA: a última frase sai.
    question: "Como abro e fecho a loja?",
    answer:
      "A loja abre e fecha sozinha, pelo horário de funcionamento que você define no painel. Até a abertura, deixe o horário em branco.",
  },
  {
    question: "Já tenho conta de cliente. Preciso criar outra?",
    answer:
      "Não. Entre com a sua conta e cadastre o restaurante nela mesma.",
  },
] as const;

// Mensagens do Bili no painel de demonstração, na ordem do fluxo da cozinha.
export const BILI_MESSAGES = {
  start: "Pedido novo chegando! Bora aceitar?",
  preparing: "Tá saindo do forno! Cheirinho bom daqui.",
  ready: "Pedido pronto! Agora é só entregar.",
  completed: "Concluído! E já chegou outro pedido.",
} as const;

export const DEMO_ORDERS = [
  { id: "#1042", customer: "Mariana Souza", items: "2× X-Burguer, 1× Refri lata", payment: "Pix", total: 58.9, minutes: 2 },
  { id: "#1041", customer: "Carlos Lima", items: "1× Pizza calabresa G, 1× Guaraná 2L", payment: "Cartão", total: 74, minutes: 9 },
  { id: "#1040", customer: "Ana Ribeiro", items: "1× Açaí 500ml + granola", payment: "Dinheiro", total: 22.5, minutes: 15 },
] as const;
