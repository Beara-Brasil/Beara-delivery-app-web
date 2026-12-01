---
name: token-saver
description: Opcional. Ler e responder com o mínimo que a tarefa pede no front do Beara Delivery.
---

# Economia de leitura

Regra geral: sugira e peça confirmação antes de mudar qualquer coisa. Siga o
contrato da API que existe e nunca o mude por conta própria.

- Procure antes de ler (grep pelo nome do componente, hook ou rota) e leia só
  as linhas em volta. Arquivo inteiro só se for mudar a maior parte.
- `src/services/api.ts` é grande: procure pelo nome da rota em vez de ler tudo.
- Só quando a tarefa pedir: `pnpm-lock.yaml`, `public/`, `e2e/`,
  `docs/levantamento-do-codigo.md` e `docs/estado-da-passagem.md` (fotos de
  novembro de 2026).
- Resposta curta: o que mudou, resultado do lint, do build e dos testes, o que
  faltou.

Esta skill nunca proíbe ler um arquivo que a tarefa precisa.

Origem: skill `token-saver` do Wardlight, em português, com a lista de leitura
pesada do front.
