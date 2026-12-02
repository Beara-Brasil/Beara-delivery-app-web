---
name: refatoracao-segura
description: Use em mudança "só de organização" no front do Beara Delivery (renomear, mover, quebrar arquivo, apagar código morto, trocar import). Prova que o funcionamento não mudou antes de dar como pronto.
---

# Refatoração segura

Regra geral: sugira e peça confirmação antes de mudar qualquer coisa. Siga o
contrato da API que existe e nunca o mude por conta própria.

Refatoração **não pode mudar o funcionamento**. Se a mudança altera o que
aparece na tela, mesmo em caso raro (ex.: "R$ NaN" virar "R$ 0,00"), não é
refatoração: é card próprio.

## Antes de começar

1. Rode na `dev` e guarde o resultado: `next lint`, `next build` (anote o First
   Load JS de cada tela), `vitest run` e `tsc --noEmit`.
2. Confira em `docs/decisoes.md` se o que parece estranho é de propósito (ex.:
   `<img>` em vez de `<Image>`, os imports de `@/utils` que configuram o
   dayjs, os quatro `formatCurrency`).

## Para apagar código "sem uso"

Procure os imports pelo nome e pelo caminho, inclusive em testes e em
`vi.mock`. Só apague o que não aparece em lugar nenhum.

## Provas para dar como pronto

- `next lint`, `next build` e `vitest run` iguais ou melhores que na `dev`.
- First Load JS do `next build` igual ou menor, tela por tela.
- `tsc --noEmit` sem erro novo.
- Mostre o antes e o depois na descrição do PR.

Trocou o caminho de um import? Troque também o `vi.mock` que usa o caminho
antigo, senão o teste passa a mockar o nada.

Origem: seção "Refatoração e polimento" do antigo `CLAUDE.md` do front, sem
mudança de regra.
