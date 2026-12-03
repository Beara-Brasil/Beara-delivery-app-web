---
name: investigar-e-relatar
description: Use quando o pedido for investigar um erro ou comportamento no front do Beara Delivery, ou quando achar um problema fora do escopo. Investiga e para, mede em vez de deduzir, separa o que é do front do que é do back e entrega no formato combinado.
---

# Investigar e relatar

Regra geral: sugira e peça confirmação antes de mudar qualquer coisa. Siga o
contrato da API que existe e nunca o mude por conta própria.

1. **Investigue e pare.** Não altere nada até a pessoa confirmar.
2. **Meça em vez de deduzir.** Reproduza no navegador (Playwright ou o app
   rodando contra o back de teste), olhe a requisição que sai e a resposta que
   chega, escreva um teste que falha. Ler código é pista, não prova: neste
   projeto, a leitura já levou ao diagnóstico errado mais de uma vez. Nunca
   meça contra a produção sem o ok explícito da pessoa.
3. **Confira se é de propósito.** Procure em `docs/decisoes.md` e na tabela de
   divergências de `docs/dados-e-backend.md` antes de chamar algo de erro.
4. **Separe** o que foi medido, o que foi lido no código e o que é suposição.
5. **Front ou back?** Diga onde o problema aparece e por quê. Se a requisição
   sai certa e a resposta vem errada, o relato do back é feito como observação
   (abaixo), sem a correção. Se a requisição sai errada, o problema é do
   front.

## Formato da entrega

    Comportamento observado: o que acontece (e o que se esperava, se estiver
      escrito em algum lugar)
    Evidência: tela, passo a passo, requisição e resposta, arquivo e linha;
      diga se foi medido ou lido
    Impacto: quem é afetado e como (cliente, loja, cozinha, caixa, dinheiro)
    Descartado: hipóteses testadas e eliminadas
    Não verificado: o que ficou de fora e por quê
    Perguntas: decisões de produto ou do back e hipóteses não confirmadas

Correção do front pode ir junto, separada e marcada como proposta. Correção do
back nunca: regra de negócio e implementação do back são do time do back.

Se o comportamento vem de uma decisão que o time já tomou, relate o fato e
onde a decisão está registrada. Não proponha reabrir.
