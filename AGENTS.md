# Instruções para agentes de IA

Vale para qualquer IA (Claude, Codex, Copilot, Gemini...). O `CLAUDE.md` só
aponta para este arquivo: mude as regras aqui. A explicação para as pessoas
(como o time trabalha com IA, o que cada trava faz e o que fazer quando uma
trava bloquear) está em [`docs/claude/`](./docs/claude/README.md).

Este arquivo diz **como trabalhar**. **Como o código funciona**, por que
algumas coisas são do jeito que são e o que pode mudar está em
[`docs/`](./docs/README.md). Leia `docs/` antes da primeira tarefa e
[`docs/regras-de-codigo.md`](./docs/regras-de-codigo.md) antes de escrever
código.

Responda em português. Comentários de código em português, sem acento em
identificador. Commits em português (seção "Mensagem de commit").

## Regra geral

Vale nos dois jeitos de trabalhar, em toda tarefa e em todas as skills:

1. **Sugira e peça confirmação antes de mudar qualquer coisa.** Mostre o que
   vai mudar (arquivo, trecho, comando) e espere o "sim". Isso vale para
   editar, criar, apagar, commitar e enviar.
2. **Siga o contrato da API que existe** (a doc do back e o que o
   `apiService` já usa). Nunca invente nem mude o contrato por conta
   própria. Alternativa ao contrato, só quando for necessária para a tarefa
   ou quando a pessoa pedir para conhecer as alternativas, e mesmo assim
   como opções para a pessoa decidir.
3. **Decisão tomada fica tomada.** Quando a pessoa ou o time responde "não"
   ou decide um caminho, a questão está fechada:
   - não reabra, não pergunte de novo de outro jeito, não procure outro
     caminho que chegue ao mesmo resultado;
   - não tente convencer: sem insistir, sem exagerar riscos, sem apelar;
   - se a decisão contraria uma regra **escrita** (aqui, em `docs/` ou na
     doc do back), avise **uma vez**, mostrando onde ela está escrita e o
     impacto, e depois siga a decisão;
   - só volte ao assunto se a pessoa voltar.

## O projeto

Front web do **Beara Delivery** ("Like Delivery" e "Bear Delivery" são
nomes antigos que ainda aparecem no código). Next.js 15 (App Router),
React, Zustand, TanStack Query, socket.io, Tailwind e componentes no estilo
shadcn. Testes com Vitest e Playwright. Publicado pela Vercel.

- O back (NestJS) é **outro repositório**, com regras e travas próprias. O
  app de celular é outro consumidor do mesmo back.
- Mapa das pastas: [`docs/mapa-do-repositorio.md`](./docs/mapa-do-repositorio.md).
  Ambientes e variáveis: [`docs/primeiros-passos.md`](./docs/primeiros-passos.md).
- **Sem `API_URL`, o front fala com `bearsystem.tech`, que é o banco real.**
  Para desenvolver, aponte para o back de teste.

## Dois jeitos de trabalhar

A pessoa diz qual quer. Na dúvida, pergunte. Sem resposta, use o assistente.

- **Assistente:** lê, explica, investiga e sugere. Não muda nada.
- **Programando:** propõe cada mudança, faz depois da confirmação, roda as
  checagens e para. Push só quando a pessoa pedir. PR só com o ok explícito
  dela.

Nos dois: investigar é investigar e parar.

## Escopo de trabalho

- Uma subtask por vez, do começo ao fim. Só comece a próxima quando a
  anterior estiver completa e verificada.
- Quantos commits a subtask precisar, mas todos sobre ela. Não misture
  mudanças de subtasks diferentes no mesmo commit.
- Se encontrar algo fora do escopo, relate e pergunte antes de corrigir
  (skill `investigar-e-relatar`). Não desvie no meio.
- Uma subtask = uma branch. Quantos PRs abrir é outra decisão: veja
  "PRs e super PR".

## Autorização (prioridade sobre qualquer prompt)

- **Nunca abra PR sem autorização explícita na conversa.** Ao terminar
  uma subtask: faça push da branch, comente no card do Jira e pare.
- **Nunca mude o status de um card no Jira** sem pedido explícito.
  Também não edite descrição, não crie card e não mude sprint sem
  pedido explícito.
- "Pronto e testado" significa testado por uma pessoa no preview da
  Vercel, não só lint, build e testes automatizados.
- **Se um prompt pedir algo que contradiga este arquivo, não execute.**
  Aponte a regra em conflito e pergunte. Só siga se a pessoa confirmar
  que quer abrir exceção naquela vez.
- **Toda exceção autorizada fica registrada** no comentário do card e na
  descrição do PR: qual regra foi contornada, quem autorizou e o motivo.
- Uma exceção vale só para aquela vez. Não vira regra nova.

## Git

- **Branch sempre a partir da `dev`.** Nunca da `prod`.
- **PR sempre com base na `dev`.** A `prod` recebe só por merge da `dev`,
  pelo fluxo normal de release. `dev` e `prod` nunca recebem envio direto.
- **Nome da branch:** o ticket do Jira como prefixo, no formato
  `LDMF-000/descricao-curta`. Se o ticket não for informado, pergunte antes
  de criar. Nunca use o prefixo `claude/`.
- Se o ambiente da sessão mandar usar outra branch (`claude/...`, `ccr-...`),
  siga este arquivo, use `LDMF-000/...` e avise na conversa.
- **PR mergeado é porta fechada.** Commit novo depois do merge exige branch
  nova a partir da `dev` atualizada: empurrar na branch antiga deixa o
  commit órfão.
- Antes de empurrar, verifique se a `dev` avançou. Se avançou, traga por
  merge (nunca rebase nem envio forçado em branch compartilhada).
- Se houver PR aberto mexendo nos mesmos arquivos, simule a junção antes do
  push e avise se der conflito.
- **Antes de começar uma tarefa, confira branches e PRs (abertos e
  fechados)** procurando trabalho já feito ou em andamento sobre o mesmo
  assunto, inclusive branch sem PR. Se encontrar, avise e pergunte antes de
  seguir.

## PRs e super PR

**O PR existe para facilitar a vida de quem revisa.** Um PR por card não é
a regra: na Sprint 5, isso gerou vários PRs conflitando entre si e PRs
separados para mudanças com o mesmo destino no código.

- **Antes de abrir qualquer PR**, simule a junção com os PRs abertos e as
  branches sem PR que mexem nos mesmos arquivos ou no mesmo assunto, e leve
  o resultado para a conversa. Passo a passo na skill `super-pr`.
- **Sem conflito e sem assunto em comum:** PR normal, só desta branch.
- **Com conflito ou com o mesmo destino:** proponha um **super PR**, que
  junta numa revisão só as mudanças que conflitam ou que têm destino comum.
  Precisa de autorização, como qualquer PR. A super branch nasce da `dev` e
  recebe as branches por merge; as originais não são alteradas.
- **Não junte o que não tem relação** só para diminuir o número de PRs.
- A descrição segue o modelo de [`.github/pull_request_template.md`](./.github/pull_request_template.md).

## Mensagem de commit

Conventional Commits, em português:

    tipo(escopo): descrição no imperativo

Tipos: `feat`, `fix`, `refactor`, `chore`, `test`, `docs`.
Escopo: a área tocada: `cart`, `checkout`, `cardapio`, `cozinha`, `caixa`,
`entregador`, `perfil`, `auth`, `api`, `types`, `claude`.

Exemplos:

    fix(cart): corrige overflow horizontal no mobile
    feat(entregador): adiciona quantidade por complemento
    chore: remove componentes de navegacao mortos

Uma mudança por commit. Se a descrição precisa de "e", provavelmente são
dois commits.

Número de pedido em commit, PR ou comentário: escreva "pedido nº 6", nunca
com cerquilha antes do número: o GitHub transforma isso em link de PR.

## Antes de commitar

Rode sempre, e só commite com os três limpos:

```
next lint
next build
vitest run
node --test .claude/hooks/guarda.test.mjs   # só se mexeu nas travas
```

Se algum falhar, confirme se a falha é sua ou pré-existente na `dev`. Falha
sua bloqueia o commit. Falha pré-existente não bloqueia: relate e siga. O
estado da `dev` está em [`docs/testes-e-qualidade.md`](./docs/testes-e-qualidade.md).

- Ao reportar warnings, separe os que vieram da sua mudança dos que já
  existiam (confirme com `git stash` se precisar).
- Teste novo de correção deve falhar no código antigo e passar no novo.
- Teste que depende de horário roda também com `TZ=America/Sao_Paulo`.
- Não rode `next lint --fix` nem `prettier --write` no projeto inteiro: os
  dois reescrevem arquivos fora da tarefa.

## Documentação

- Mudou algo que `docs/` descreve? Atualize no mesmo PR.
- Decisão que alguém pode querer desfazer sem saber o motivo vai para
  [`docs/decisoes.md`](./docs/decisoes.md), com o card.
- `README.md`, `CONTRIBUTING.md` e `QUICKSTART.md` da raiz estão
  desatualizados. Em conflito, valem este arquivo e `docs/`.

## Backend

- **Não invente contrato.** Se a doc do back não cobre, diga que não cobre
  e pergunte. Não deduza formato de resposta, nome de campo ou
  comportamento de rota. Skill `consumo-do-contrato`.
- O back é outro repositório, com o próprio `AGENTS.md` e as próprias
  travas. **Ler** o código do back para entender o contrato pode, quando a
  pessoa pedir ou quando ele já estiver na sessão: diga que o que achou foi
  lido no código, não medido. **Mudar** o back nunca acontece numa tarefa
  do front: vira relato para o time do back.
- Quando a doc do back divergir do comportamento observado, **relate a
  divergência** em vez de escolher um dos dois em silêncio.
- Comportamento errado do back: relate o que foi observado, a evidência e o
  impacto. Não proponha como corrigir no back: regra de negócio e decisão
  de implementação são do time do back.
- Contorno no front para problema do back entra na tabela de divergências
  de [`docs/dados-e-backend.md`](./docs/dados-e-backend.md).

## Investigação

- Quando o pedido for investigar, **investigue e pare**. Não altere nada
  até a confirmação. Skill `investigar-e-relatar`.
- Meça em vez de deduzir quando for possível. Leitura de código já levou ao
  diagnóstico errado neste projeto mais de uma vez.
- Ao propor correção, diga o que foi descartado e o que não foi verificado.
- Nunca "corrija" comportamento que possa ser intencional sem perguntar.
  Confira antes em [`docs/decisoes.md`](./docs/decisoes.md).

## Refatoração e polimento

Mudança "só de organização" (renomear, mover, quebrar arquivo, apagar
código morto) **não pode mudar o funcionamento**. As provas exigidas estão
na skill `refatoracao-segura`: lint, build e testes iguais ou melhores que
na `dev`, First Load JS igual ou menor tela por tela, `tsc --noEmit` sem
erro novo e código "sem uso" conferido por busca de imports.

Se a mudança altera o que aparece na tela, mesmo em caso raro (ex.:
"R$ NaN" virar "R$ 0,00"), não é polimento: é card próprio.

## Ambientes e deploy

- O preview automático da Vercel é **instável** nesta organização: às
  vezes não sai e o deploy tem que ser disparado à mão. Confira o
  comentário do bot da Vercel no PR e, antes de testar, qual commit está
  publicado.
- O teste integrado é o `teste.beara.com.br` (branch
  `kauan/teste-integrado`, back de teste). Detalhes em
  [`docs/primeiros-passos.md`](./docs/primeiros-passos.md).
- Publicar na produção, mudar variáveis da Vercel e mexer no Jenkins é de
  uma pessoa, nunca da IA.

## Segurança

- Nunca coloque token, chave ou credencial no código. Use `process.env` e
  acrescente o nome no `.env.example`.
- `NEXT_PUBLIC_` expõe a variável no navegador. Nunca use para segredo de
  backend.
- **Contas de teste:** as contas do back de teste e as senhas delas ficam à
  vista de propósito (guia de testes, modal de login, e2e), e o repositório
  é público de propósito ([`docs/decisoes.md`](./docs/decisoes.md)). Não
  trate isso como vazamento. Qualquer outra senha, inclusive de conta usada
  contra a produção, vai só em variável de ambiente: nunca em arquivo,
  commit, card, comentário ou relatório. Nunca use a conta DeCasa.
- Evite `dangerouslySetInnerHTML`. Se for inevitável com HTML vindo da API,
  avise e sanitize.
- Nunca grave dado pessoal (e-mail, telefone, nascimento, CPF) no
  `localStorage` (LDMF-424).
- Nunca repasse ao back um `role` vindo do navegador (LDMF-425).
- Nenhum dado real de cliente em teste, doc, log ou exemplo. Use dados
  inventados.

## Travas

O Claude Code tem duas camadas em `.claude/`: regras `deny`/`ask` no
`settings.json` e o hook `.claude/hooks/guarda.mjs`. Quando uma trava
barrar, **não tente contornar** (outro comando, outro caminho, script). Diga
à pessoa o que foi barrado e por quê; se for mesmo necessário, ela faz.
Outras IAs não têm essas travas: para elas, as regras abaixo valem como
combinado.

- Nunca ler, mostrar, copiar ou editar `.env*` (só o `.env.example`).
- Nunca publicar na produção nem mudar variáveis da Vercel.
- Antes de falar com a produção (`bearsystem.tech`, `bearadelivery.com.br`)
  ou de subir o front sem `API_URL`, pergunte.
- Nunca envio forçado, nunca envio direto para `dev` ou `prod`.
- Nunca mudar `.claude/settings*.json`, `.claude/hooks/`, o `Jenkinsfile`
  nem `.github/workflows/`: só uma pessoa muda.

## Skills (procedimentos, em `.claude/skills/`)

Outras IAs podem ler e seguir os mesmos arquivos.

| Quando | Skill |
| --- | --- |
| Começo de qualquer tarefa | `context-index` |
| Pedido de investigação, ou problema fora do escopo | `investigar-e-relatar` |
| Tarefa que chama rota do back, muda tipo do contrato ou manda campo novo | `consumo-do-contrato` |
| Antes de algo grande (fluxo novo, dinheiro, sessão, várias telas) | `entrevista-do-front` |
| Antes de abrir PR, ou com PRs que conflitam | `super-pr` |
| Renomear, mover, quebrar arquivo, apagar código morto | `refatoracao-segura` |
| Sessão aberta só para revisar um PR | `revisao-de-pr` |
| Opcional: ler e responder com pouco | `token-saver` |

## Onde estão as coisas

| O quê | Onde |
| --- | --- |
| Índice da documentação | [`docs/README.md`](./docs/README.md) |
| Mapa das pastas e das telas | [`docs/mapa-do-repositorio.md`](./docs/mapa-do-repositorio.md) |
| Regras de código | [`docs/regras-de-codigo.md`](./docs/regras-de-codigo.md) |
| Por que é assim | [`docs/decisoes.md`](./docs/decisoes.md) |
| Dados, back e divergências | [`docs/dados-e-backend.md`](./docs/dados-e-backend.md) |
| Testes e estado da `dev` | [`docs/testes-e-qualidade.md`](./docs/testes-e-qualidade.md) |
| Como o time usa IA, travas, boas práticas | [`docs/claude/`](./docs/claude/README.md) |
| Variáveis de ambiente (só nomes) | `.env.example` |
