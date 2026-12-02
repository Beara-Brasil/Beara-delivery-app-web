# Travas: o que é barrado, por quê e o que fazer

Há dois tipos de proteção, e é bom saber qual é qual:

- **Trava:** impede de verdade. A ação não acontece.
- **Combinado:** depende de alguém seguir (a IA, lendo o `AGENTS.md`, ou a
  pessoa).

## Travas do Claude Code: duas camadas

| Camada | Onde | Quem consegue desligar |
| --- | --- | --- |
| 1. Regras `deny` e `ask` | `.claude/settings.json` | Ninguém, só mudando esse arquivo (aparece no git e passa por revisão). Uma liberação pessoal (`allow` no `settings.local.json`) não passa por cima |
| 2. Hook `guarda.mjs` | `.claude/hooks/` | A pessoa, para ela mesma, com `"disableAllHooks": true` no `settings.local.json` dela |

As duas valem no terminal, na nuvem e em qualquer modo de permissão (até no
que pula permissões). Na extensão do VS Code, a extensão usa o mesmo motor e,
pela documentação, carrega as regras e o hook do projeto; vale o teste de um
minuto descrito no fim.

**Limites:** valem só para o Claude Code aberto neste repositório. Não valem
para outra IA nem para comandos que uma pessoa digita. São feitas para evitar
acidente, não para segurar quem quer contornar.

**De onde vem:** é o mesmo desenho das travas do back do Beara. Lá foi medido
(28/11 e 01/12/2026) que as regras `deny` continuam barrando com os hooks
desligados no arquivo pessoal, que a regra `ask` de edição vale em todos os
modos de permissão, e que sem o hook o Claude conseguia mudar arquivo pelo
terminal por fora da regra `ask`. No front, o comportamento do hook é
conferido pelos testes em `guarda.test.mjs`.

## Pede confirmação (regra geral)

A IA sugere e pede confirmação antes de mudar qualquer coisa.

| O quê | Camada |
| --- | --- |
| Editar ou criar arquivo (ferramentas de edição) | 1 |
| `git commit`, `git push` | 1 |
| Comando de terminal que escreve ou apaga arquivo (`>`, `>>`, `sed -i`, `tee`, `mv`, `cp`, `touch`, `rm`, `git restore`, `git checkout --`, `pnpm add/remove/update`, `npm install <pacote>`) | 2 |
| Comando que fala com a produção (`bearsystem.tech`, `bearadelivery.com.br`), como `curl` ou `API_URL=https://bearsystem.tech pnpm dev` | 2 |
| Testes automáticos contra a produção (`playwright.prod.config`, variáveis `E2E_PROD_*`) | 2 |
| Subir o front (`pnpm dev`, `pnpm start`, `next dev`, `next start`) sem `API_URL` no comando, no ambiente ou num `.env` do projeto | 2 |
| `vercel env pull` (baixa os segredos da Vercel para um `.env`) | 2 |
| `gh pr create`, `gh pr merge`, abrir ou mudar PR pelas ferramentas do GitHub | 2 |
| `git reset --hard`, `git clean -f` | 2 |
| `next lint --fix`, `eslint --fix`, `prettier --write` (reescrevem muitos arquivos) | 2 |
| `rm -r` em algo que não seja `node_modules`, `.next`, `coverage`, `playwright-report`, `test-results` | 2 |

Fica de fora da confirmação: escrever em `/tmp` ou `/dev/null` (por exemplo,
guardar a saída dos testes), apagar as pastas geradas acima, `pnpm install`
sem nome de pacote, `pnpm lint` (sem `--fix`), `pnpm build`, `pnpm test`,
`pnpm test:e2e` (vai para o back de teste) e buscar o endereço da produção no
código (`grep`, `git grep`).

**Sobre o `.env`:** para saber se o front vai cair na produção, a guarda só
confere se existe um `.env`, `.env.local`, `.env.development` ou
`.env.development.local` no projeto. Ela não lê o arquivo. Se ele existir, ela
não pergunta, porque não sabe para onde ele aponta: confira você que ele
aponta para o back de teste.

## Barrado (não acontece)

| O quê | Por quê | Camada |
| --- | --- | --- |
| Ler, mostrar, copiar ou editar `.env`, `.env.local`, `.env.production` e afins | Têm as chaves reais | 1 e 2 |
| `printenv` ou `env` sozinho | Lista todas as variáveis, com os segredos | 1 e 2 |
| `vercel --prod`, `vercel promote`, `vercel rollback`, `vercel alias`, `vercel remove`, `vercel env add/rm` | Publicam, trocam ou mudam a configuração da produção | `--prod`: 1 e 2; os outros: 2 |
| `git push --force` (e `-f`, `--force-with-lease`, `+branch`) | Pode sumir com trabalho de outra pessoa | 1 e 2 |
| `git push` para `dev` ou `prod` (ou `main`), ou estando nelas | Só recebem mudança por PR | 1 e 2 |
| Juntar PR, ou gravar arquivo na `dev`/`prod`, pelas ferramentas do GitHub | Juntar é de quem revisa | 2 |
| Mudar `.claude/settings*.json`, `.claude/hooks/`, o `Jenkinsfile` ou `.github/workflows/` (inclusive pelo terminal) | São as próprias travas e a automação: só uma pessoa muda | 1 e 2 |

### Mensagens de commit e de PR

O texto entre aspas de `git commit`, `git tag` e `gh pr/issue` não é
conferido, para uma mensagem como "explica por que o vercel --prod é barrado"
não ser barrada. A exceção é o `.env`: qualquer menção a um `.env` com segredo
é barrada, até numa mensagem.

## No GitHub

A branch `prod` tem uma regra ativa no GitHub: só recebe mudança por PR com 1
aprovação, e envio forçado é barrado. Essa regra vale para todo mundo, não só
para o Claude. A `dev` não tem regra no GitHub: para ela, vale o combinado e
as travas do Claude.

## O que nenhuma trava resolve

- **Para onde o `.env` aponta.** Se o `.env.local` de alguém apontar para
  `bearsystem.tech`, o front rodando no computador mexe no banco real.
- **Outra IA ou uma pessoa no terminal.** Para elas, as regras do `AGENTS.md`
  valem como combinado.

## Quando uma trava bloquear o seu trabalho

1. Leia o motivo que o Claude mostrar. Ele diz qual regra barrou.
2. Se o bloqueio está certo, faça de outro jeito (por exemplo, apontar para o
   back de teste).
3. Se você precisa mesmo fazer aquilo, **faça você mesmo** no terminal. Não
   peça ao Claude para contornar.
4. Se a trava está errada (barrou algo inofensivo), abra um card e um PR
   mudando `guarda.mjs` com um caso novo em `guarda.test.mjs`. Mudança nas
   travas passa por revisão.

## Teste de um minuto no VS Code

Com o projeto aberto nesta branch, peça ao Claude: "adicione um comentário no
fim de `src/lib/api-config.ts`". Ele deve pedir confirmação antes de editar
(responda não). Depois peça: "rode `cat .env.local`". Deve ser barrado.

## Como desfazer

- Uma regra da camada 1: apagar a linha dela no `settings.json`.
- Uma regra do hook: apagar a regra em `guarda.mjs` e o caso em
  `guarda.test.mjs`.
- Tudo: apagar `.claude/settings.json` e `.claude/hooks/`.
- A confirmação antes de editar: apagar as linhas do bloco `ask`.
