# Como o time trabalha com o Claude (ou outra IA) no front

Este guia é para as pessoas. As regras que a IA lê estão no
[`AGENTS.md`](../../AGENTS.md) da raiz; o `CLAUDE.md` só aponta para ele.

## A regra geral

Nos dois jeitos de uso, a IA:

- **sugere e pede confirmação antes de mudar qualquer coisa** (editar, criar,
  apagar, commitar, enviar);
- **segue o contrato da API que existe:** não inventa campo nem formato que a
  doc do back não cobre, e pergunta quando falta;
- **respeita a decisão tomada:** se você ou o time disse "não", a questão está
  fechada. Ela pode avisar uma vez que a decisão contraria uma regra escrita,
  mostrando onde, e depois segue o que foi decidido. Não insiste, não tenta
  convencer, não procura outro caminho.

## Os dois jeitos

| Jeito | O que a IA faz |
| --- | --- |
| **Assistente** | Lê o código, explica, investiga um erro, sugere uma mudança. Não muda nada |
| **Programando** | Propõe cada mudança, faz depois do seu "sim", roda lint, build e testes. Não envia sem você pedir, não abre PR sem o seu ok, não junta PR |

Diga no começo da conversa qual dos dois você quer. Se não disser, ela
pergunta.

## O que continua sendo de pessoas

- **Decisão de produto:** o que a tela mostra, os textos para o cliente.
- **Contrato e regra de negócio do back:** são do time do back. Quando o
  front precisa de algo que o back não tem, a IA relata o que a tela precisa,
  sem dizer como o back deve fazer.
- **Publicar na produção, variáveis da Vercel, Jenkins.**
- **Revisão, merge e "pronto e testado"**, que exige alguém usando a tela no
  preview.
- **Jira:** a IA não cria card, não muda status e não edita descrição sem
  pedido.

## Como começar

1. Abra o Claude Code na raiz do repositório (terminal, extensão do VS Code ou
   sessão na nuvem pelo app). Ele lê o `CLAUDE.md` e o `AGENTS.md` sozinho, e
   as travas de `.claude/` passam a valer.
2. Diga o jeito (assistente ou programando) e a tarefa, com o número do card
   (`LDMF-000`). Sem card, ela pergunta antes de criar a branch.
3. Para algo grande, peça a skill `entrevista-do-front`: ela faz as perguntas
   antes de propor a solução.
4. No fim, confira o resumo: o que mudou, o resultado de lint, build e testes e
   o que não deu para verificar. Depois, teste no preview da Vercel.

### Para desenvolver no computador

Configure o `API_URL` (e o `NEXT_PUBLIC_API_URL`) para o back de teste antes
de subir o front ([`primeiros-passos.md`](../primeiros-passos.md)). Sem isso o
front fala com o banco real, e a trava pergunta antes de subir.

### Se você quer que ela só leia (modo de planejamento)

A confirmação antes de mudar já vale em todo lugar. Se quiser que a sessão
nem proponha edição até você liberar:

- **Extensão do VS Code:** nas configurações **de usuário** do VS Code, ponha
  `"claudeCode.initialPermissionMode": "plan"`. A extensão não lê esse modo
  do projeto; é escolha de cada pessoa.
- **App do celular ou web (nuvem):** escolha "Plan" no seletor de modo da
  sessão.
- **Terminal:** `Shift+Tab` até aparecer o modo de planejamento.

## Skills

Procedimentos em `.claude/skills/`. A tabela de quando usar cada uma está no
`AGENTS.md`. Elas dizem **como** trabalhar, nunca **qual** é a decisão de
produto ou a regra do back.

## Travas

O que é barrado, por quê, o que uma configuração pessoal consegue desligar e o
que fazer quando uma trava bloquear o seu trabalho: [`travas.md`](./travas.md).

## Revisão

- Antes de juntar, quem quiser pode pedir uma sessão de revisão separada: uma
  conversa nova do Claude com "Sessão de revisão do PR nº N". Ela usa a skill
  `revisao-de-pr`, só comenta e não aprova.
- O que se espera do código e da doc: [`boas-praticas.md`](./boas-praticas.md).

## Arquivos do ambiente

| Arquivo | Para quê |
| --- | --- |
| `AGENTS.md` | Regras para qualquer IA |
| `CLAUDE.md` | Aponta para o `AGENTS.md` e lista o que é só do Claude |
| `docs/regras-de-codigo.md` | Regras de código (antes no `CLAUDE.md`) |
| `.claude/settings.json` | Regras `deny` e `ask` (camada 1) e o hook |
| `.claude/hooks/guarda.mjs` | O hook (camada 2), com teste em `guarda.test.mjs` |
| `.claude/skills/` | As skills |
| `.claude/settings.local.json` | Configuração pessoal de cada um (fora do git) |
| `.github/pull_request_template.md` | Modelo de PR |
| `.env.example` | Nomes das variáveis de ambiente, sem valores |
