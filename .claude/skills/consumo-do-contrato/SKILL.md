---
name: consumo-do-contrato
description: Use quando uma tarefa do front do Beara Delivery chamar uma rota do back, mudar um tipo do contrato (api-types.ts), mandar um campo novo ou depender do formato de uma resposta. Segue o contrato que existe, sem inventar campo nem comportamento.
---

# Consumo do contrato do back

Regra geral: sugira e peça confirmação antes de mudar qualquer coisa. Decisão
tomada pelo time fica tomada: não reabra nem contorne.

O contrato vale como está na doc do back (`docs/<modulo>.md` no repositório do
back) e no que o `apiService` já usa e funciona. O front não muda o contrato:
ele consome.

## Antes de chamar ou mudar

1. Ache a rota na doc do back. Se a doc não cobre o que a tarefa precisa (campo,
   formato, erro, vazio, decimal), **diga que não cobre e pergunte**. Não
   deduza.
2. Se o código do back estiver na sessão, pode ler para entender, mas diga que
   foi lido, não medido. O que o código mostra e a doc não diz vai como
   pergunta ao time do back.
3. Confira se a rota já existe no `apiService` (`src/services/api.ts`). Chamada
   nova entra lá, com o tipo em `src/services/api-types.ts`.

## Ao escrever

- Campo opcional de fato fica opcional no tipo. Campo obrigatório que o back
  não devolve compila limpo e quebra em produção.
- Lista paginada passa por `toPaginated`.
- Vazio não vira 0 (`docs/regras-de-codigo.md`, "Campos numéricos e vazios").
- **O campo que a tela promete tem que sair na requisição.** Já falhou quatro
  vezes aqui. Prove com um teste ou olhando a requisição no navegador.
- Nunca mande ao back um valor que só o back pode decidir: `role`, preço total,
  status. O back já ignora vários deles; não conte com isso nem dependa do
  contrário.

## Quando o back diverge da doc

Relate a divergência (skill `investigar-e-relatar`) em vez de escolher um dos
dois em silêncio. Se a pessoa decidir contornar no front, o contorno entra na
tabela de divergências de `docs/dados-e-backend.md`.

## Quando a tarefa parece pedir contrato novo

Pare e diga isso à pessoa. Mudança de contrato é tarefa do back, com card
próprio, e não se faz junto com a tarefa do front. O relato descreve o que a
tela precisa e por quê, não como o back deve implementar.
