---
name: entrevista-do-front
description: Faz perguntas antes de propor a solução de algo grande no front do Beara Delivery (fluxo novo, várias telas, checkout e pagamento, sessão e login, dado que muda em tempo real, mudança que depende do back). Use quando a pessoa pedir (/entrevista-do-front) ou quando uma escolha grande estiver aberta. Decisão de produto ou do back sem resposta faz PARAR.
---

# Entrevista do front

Regra geral: sugira e peça confirmação antes de mudar qualquer coisa. Siga o
contrato da API que existe e nunca o mude por conta própria.

## Dois tipos de pergunta

- **Técnica e fácil de desfazer** (nome de componente, onde fica o arquivo,
  qual hook usar): leva um padrão proposto; "ok" basta, e sem resposta você
  segue com o padrão, anotando. Mesmo assim, mostre a mudança e peça
  confirmação antes de editar.
- **Produto, dinheiro ou back** (o que a tela mostra, texto para o cliente,
  regra de preço, frete ou pagamento, o que o back aceita): **não leva
  padrão**. Descreva as opções e o custo de cada uma. Sem resposta, PARE essa
  parte.

Marque em cada pergunta para quem ela é: **[pessoa]**, **[produto]** ou
**[time do back]**. Quem está na conversa leva a pergunta; se não souber, não
responda por eles.

## Pergunta respondida fica respondida

Quando a resposta vier (inclusive "não"), a questão está fechada. Não pergunte
de novo de outro jeito, não procure outro caminho para chegar ao que foi
recusado e não tente convencer. Se a resposta contraria uma regra escrita,
avise uma vez, mostrando onde ela está, e siga a resposta.

## Como

1. Tamanho: pequeno (um campo) 3 perguntas; médio (uma tela) 5; grande (fluxo
   inteiro, pagamento, sessão) rodadas de 5.
2. Perguntas numeradas, uma ou duas linhas cada, com o tipo e o destino.
3. A rodada seguinte nasce das respostas. Pare quando elas pararem de mudar a
   solução.
4. Antes de programar, escreva o que foi decidido e por quem. O que alguém pode
   querer desfazer depois vai para `docs/decisoes.md`, com o card.

## O que cobrir

- **Contrato:** a doc do back cobre tudo o que a tela precisa? (use
  `consumo-do-contrato`)
- **Estados da tela:** carregando, vazio, erro, sem internet, loja fechada,
  item indisponível.
- **Quem pode abrir:** quais papéis veem a tela (`src/middleware.ts`) e o que
  cada um pode fazer.
- **Dado que muda sozinho:** precisa de socket ou `refetchInterval`? O TanStack
  Query não busca de novo sozinho.
- **Celular:** teclado cobrindo campo, tela pequena, Galaxy simples.
- **Desempenho:** pesa no First Load JS? Usa blur ou animação infinita?
- **Teste por pessoa:** o que alguém precisa clicar no preview para dar como
  testado.

## Sem ninguém para responder

Não decida produto nem regra do back. Escreva as perguntas na resposta e no
PR, implemente só o que não depende delas e diga o que ficou parado.

Origem: skill `grill-me` do Lego Zombies e `entrevista-do-back` do back do
Beara, reescritas para o front.
