# LDMF-000: Tirar a bolinha do chat de cima dos botões fixos no celular

**Pronto quando:** no celular, a bolinha do chat não cobre nenhum botão no
Caixa, em Perfil da Empresa nem na loja que o cliente logado vê.

**Por quê:** a bolinha e as barras fixas dessas telas ocupam a mesma altura, e
a bolinha fica por cima. Quem toca na ponta do botão abre o chat.

| Tela | Botão | Largura do botão | Quanto a bolinha cobre |
| --- | --- | --- | --- |
| Caixa, com o caixa aberto | Saída | 160 px | 56 px |
| Perfil da Empresa, com alteração pendente | Salvar alterações | 144 px | 45 px |
| Loja, cliente logado com item no carrinho | Ver carrinho | 95 px | 47 px |

Medido numa cópia simples das telas, em 360 de largura.

![Caixa: a bolinha cobre parte do botão Saída](./print-caixa.png)

Print do Caixa em 412 de largura, com dados de exemplo.

![Cópia do Perfil da Empresa e da loja do cliente](./copia-perfil-da-empresa-e-loja.png)

**Como repetir:** no celular, entre como dono, abra o Caixa e olhe o botão
Saída. No Perfil da Empresa, mude um campo sem salvar. Como cliente logado, ponha
um item no carrinho e fique na página da loja.

**Causa:**

- Bolinha: `src/components/chat-widget/index.tsx:83`, a 5rem do rodapé, `z-50`.
- Caixa: `src/app/financial-management/cash-register/page.tsx:1300`, a 4,5rem
  do rodapé, `z-40`.
- Perfil da Empresa: `src/app/company-profile/page.tsx:1168`, mesma posição.
- Loja: `src/components/restaurant-info/index.tsx:414`, a 4,75rem do rodapé.

**O que fazer (sugestão):**

- Marcar as três barras com um atributo `data-*` e, no `globals.css`, subir a
  bolinha quando houver uma barra marcada na tela (`:has()`).
- Uns 10rem do rodapé passam por cima das três barras. Sem barra, a bolinha
  fica onde está hoje.
- Descontar a subida da altura da janela do chat.
- Aumentar o espaço no fim da página da loja.

**Como testar:**

1. Em 360 e em 412 de largura, repita os três casos acima: o botão aparece
   inteiro e o toque nele funciona.
2. Abra o chat em cada um: o topo da janela e o X aparecem inteiros, também em
   tela baixa.
3. Role até o fim de cada tela: a bolinha não fica parada em cima da última
   linha.
4. Numa tela sem barra (Dashboard) e no computador, a bolinha segue no lugar
   de hoje.

**Cuidado:**

- **Janela do chat:** hoje, numa tela de 680 de altura, o topo já passa 12 px
  para fora. Se a bolinha subir 56 px e a altura não mudar, passam a ser 68 px,
  e o X de fechar pode sumir.
- **Loja do cliente:** o fim da página reserva 176 px, e a bolinha a 10rem vai
  até 216 px. Caixa (224 px) e Perfil da Empresa (240 px) já têm espaço.
- O PR 362 também muda `company-profile/page.tsx`, em outras linhas.

**Em aberto (não verificado):**

- As medidas são da cópia simples. Falta conferir no site rodando e num
  celular de verdade.
- Lendo o código, "Ver carrinho" também parece ficar coberto no computador, em
  janela estreita, e "Continuar para pagamento", em tablet. Falta medir.
- Em Categorias (modo reordenar) e no checkout do celular, a bolinha encosta
  na barra, mas não cobriu botão na cópia.
