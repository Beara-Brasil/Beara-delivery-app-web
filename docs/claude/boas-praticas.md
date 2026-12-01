# Boas práticas de código e documentação

O objetivo é que qualquer pessoa do time, com ou sem IA, entenda e altere o
código sem quebrar o que já funciona. Vale para código escrito por pessoas e
por IA.

## 1. Uma fonte para cada informação

Cada informação tem um lugar oficial. Os outros lugares apontam para ele, sem
copiar.

| Informação | Fonte |
| --- | --- |
| Regras de trabalho (branch, commit, PR, Jira) | `AGENTS.md` |
| Regras de código | `docs/regras-de-codigo.md` |
| Por que algo é do jeito que é | `docs/decisoes.md` |
| Pastas e telas | `docs/mapa-do-repositorio.md` |
| Como o dado vem do back e as divergências | `docs/dados-e-backend.md` |
| Estado de lint, build e testes da `dev` | `docs/testes-e-qualidade.md` |
| Contrato da API | A doc do back (`docs/<modulo>.md` no repositório do back) |
| Nomes das variáveis de ambiente | `.env.example` |

## 2. Documentação acompanha o código

- Mudou algo que `docs/` descreve: muda a doc **no mesmo PR**.
- Decisão que alguém pode querer desfazer vai para `docs/decisoes.md`, com o
  card.
- Escreva o que foi **medido** separado do que foi **lido no código**.
- Exemplos usam dados inventados, nunca de cliente real.

## 3. Comentários

- Em português, sem acento em identificador.
- Explicam **o porquê** (a decisão, o caso que quebrou), não o que o código já
  diz.
- Quando a explicação completa está em outro lugar, apontam para ela (o card,
  a doc).
- Mudou o código, o comentário muda no mesmo commit.

## 4. Decisões

- Decisão tomada fica tomada: o que o time decidiu não é reaberto pela IA nem
  contornado por outro caminho.
- Antes de "corrigir" algo estranho, procure em `docs/decisoes.md`.

## 5. Conferido pela máquina

| Regra | Como é verificado |
| --- | --- |
| Lint limpo | `next lint` antes de commitar |
| Compila | `next build` antes de commitar e no deploy da Vercel |
| Testes unitários passam | `vitest run` antes de commitar |
| Travas do Claude funcionam | `node --test .claude/hooks/guarda.test.mjs` |
| Nenhum segredo lido pela IA | Travas do Claude Code |
| IA pede confirmação antes de mudar | Regras `ask` e hook do Claude Code |
| `prod` só recebe por PR aprovado | Regra da branch no GitHub |

Ainda não conferido pela máquina a cada PR: não há checagem automática no
GitHub, e não foi confirmado se o Jenkins está ativo. Hoje, as três checagens
dependem de quem abre o PR rodar e colar o resultado.

## 6. Conferido na revisão

A skill `revisao-de-pr` usa esta lista e a completa com contrato, decisões e
regras de código.

- O PR faz só o que o card pede.
- Comentários e docs estão certos e atualizados.
- Nomes dizem o que a coisa é.
- Nenhum código sem uso deixado para trás.
- O checklist do preview diz o que uma pessoa precisa clicar.

Origem: adaptado do contrato de boas práticas do projeto ViewHub e do back do
Beara, trocando as fontes pelas que este repositório já usa.
