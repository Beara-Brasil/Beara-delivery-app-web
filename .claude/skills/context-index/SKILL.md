---
name: context-index
description: Use o docs/mapa-do-repositorio.md (pastas, telas, quem abre cada tela) para ir direto ao lugar certo no front do Beara Delivery, em vez de varrer pastas. Use no começo de qualquer tarefa.
---

# Mapa do repositório

Regra geral: sugira e peça confirmação antes de mudar qualquer coisa. Siga o
contrato da API que existe e nunca o mude por conta própria.

1. Antes de explorar, leia [`docs/mapa-do-repositorio.md`](../../../docs/mapa-do-repositorio.md)
   e vá direto à pasta indicada. Tela: `src/app/<rota>/`. Lógica da tela:
   `src/hooks/`. Chamada ao back: `src/services/api.ts`, com os tipos em
   `src/services/api-types.ts`.
2. Antes de mudar algo que parece estranho, procure o motivo em
   [`docs/decisoes.md`](../../../docs/decisoes.md).
3. Criou, moveu ou apagou uma pasta ou tela: proponha a atualização do mapa
   junto com a mudança, no mesmo commit.

O mapa é guia, não trava: nada listado ali é proibido de ler. Este projeto
não tem um `.claude/INDEX.md` separado de propósito: o mapa é um só, em
`docs/`, para não ter duas fontes da mesma informação.

Origem: skill `context-index` do Wardlight e do Lego Zombies, apontando para o
mapa que o front já mantém.
