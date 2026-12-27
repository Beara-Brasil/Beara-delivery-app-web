# Primeiros passos

## Rodar na sua máquina

Precisa de Node 20 ou mais novo e do `pnpm`.

```bash
pnpm install
cp .env.example .env.local   # depois ajuste a URL do back (veja abaixo)
pnpm dev                     # http://localhost:3000
```

| Comando | Para quê |
| --- | --- |
| `pnpm dev` | Servidor de desenvolvimento |
| `pnpm lint` | `next lint` (ESLint) |
| `pnpm build` | Build de produção. Também mostra o tamanho de cada tela |
| `pnpm test` | Testes unitários (`vitest run`) |
| `pnpm test:watch` | Testes em modo observação |
| `pnpm test:e2e` | Testes de ponta a ponta (Playwright). Veja [testes-e-qualidade.md](./testes-e-qualidade.md) |
| `pnpm mock:notificacoes` + `pnpm mock:front` | Back de teste das notificações da cozinha ([scripts/mock-notificacoes](../scripts/mock-notificacoes/README.md)) |

Antes de todo commit, rode `next lint`, `next build` e `vitest run`
(regra do [`AGENTS.md`](../AGENTS.md)).

## Variáveis de ambiente

| Variável | Onde é usada | Observação |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Navegador (sockets) e servidor (proxy) | URL do back NestJS |
| `API_URL` | Só servidor (proxy e rotas `/api/auth/*`) | Se existir, vence a de cima no servidor |
| `NEXT_PUBLIC_SENTRY_DSN` | Navegador, servidor e edge | Sem ele o Sentry fica desligado |
| `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN` | Só no build | Sobem os source maps. O token é segredo |
| `CSP_ENFORCE`, `CSP_REPORT_URI` | `next.config.mjs` | A CSP roda em modo "só relata" por padrão (LDMF-426) |
| `NEXT_PUBLIC_KITCHEN_MOCK` | Cozinha | Enche a cozinha com pedidos falsos, para medir desempenho. Não liga quando `NEXT_PUBLIC_VERCEL_ENV` é `production` (LDMF-556) |
| `NEXT_PUBLIC_DELIVERY_TRACKING_DEBUG` | Rastreio da entrega | Liga os logs do socket de rastreio |

> ⚠️ **Sem nenhuma URL configurada** (`API_URL` e `NEXT_PUBLIC_API_URL`), o
> back depende de onde o app roda (LDMF-557, `src/lib/api-defaults.mjs`):
>
> - **fora da Vercel** (computador, Jenkins, e2e local): back de teste
>   (`like-delivery-backend.onrender.com`);
> - **na Vercel**: `https://bearsystem.tech`, o back com o **banco real**.
>
> O padrão é calculado no build pelo `next.config.mjs`
> (`NEXT_PUBLIC_DEFAULT_API_URL`). Até o LDMF-557, era sempre o banco real:
> quem rodava `pnpm dev` sem `.env` escrevia em produção.

Regras de segurança (do `AGENTS.md`): nunca coloque token ou senha no
código; `NEXT_PUBLIC_` vai para o navegador, então nunca use esse prefixo em
segredo; senha de conta de teste só em variável de ambiente; nunca use a
conta DeCasa para teste.

## Ambientes

Registrado nos cards LDMF-477, LDMF-479 e LDMF-481 (novembro de 2026).
Confira na Vercel antes de confiar, porque isso muda.

| Site | Projeto na Vercel | Back | Para quê |
| --- | --- | --- | --- |
| `beardelivery.vercel.app` | `beardelivery`, na conta `matheus-projects` da Vercel (não no time "Bear System") | banco real | Produção. Pelo fluxo, recebe a branch `prod` (não conferido na Vercel) |
| `teste.beara.com.br` | `likedeliveryapp` | back de teste (`like-delivery-backend.onrender.com`) | Teste integrado. Recebe a branch `kauan/teste-integrado` |
| `likedeliveryapp-kitchen.vercel.app` | `likedeliveryapp-kitchen` | `bearsystem.tech` | Projeto descrito como "de teste", mas, na última medição, apontava para o banco real. Ver [estado-da-passagem.md](./estado-da-passagem.md) |

### Deploy e preview

- **O preview automático já falhou e já funcionou.** Em 07/11/2026 a Vercel
  não gerava preview dos PRs ("private GitHub organization repository on the
  Hobby plan", LDMF-472) e os deploys eram disparados à mão. Em 09/11/2026 o
  PR 278 ganhou preview sozinho nos três projetos. Confira no comentário do
  bot da Vercel no PR: se ele não aparecer, dispare o deploy à mão.
- **O deploy do `teste.beara.com.br` hoje é automático.** Era manual
  (LDMF-481). Em 26 e 27/11/2026, cada push na `kauan/teste-integrado` foi
  publicado sozinho, sem ninguém disparar: conferido pelo texto novo da
  prévia do link, que apareceu no site logo depois do push.
  - **Por quê, provavelmente:** o bloqueio de 07/11 era da Vercel para
    "private GitHub organization repository on the Hobby plan". Em 27/11 o
    repositório está **público** no GitHub; com isso o bloqueio não se
    aplica. Não foi conferido quando a visibilidade mudou.
  - **Não é Playwright nem GitHub Actions:** o repositório não tem
    `.github/workflows` nem `vercel.json`; o Playwright só roda os testes
    e2e. Quem publica é a integração da Vercel com o GitHub.
  - Se o repositório voltar a ser privado, o deploy volta a ser manual.
- Já aconteceu de alguém testar um deploy antigo achando que era o novo
  (LDMF-481). Antes de testar, confira **qual commit** está publicado.
- "Pronto e testado" no `AGENTS.md` significa testado por uma pessoa no
  preview. Sem preview, o teste vai para o `teste.beara.com.br`.

### Fluxo das branches

```
LDMF-000/descricao  ──PR──▶  dev  ──PR (release)──▶  prod
```

- Toda branch nasce da `dev` e todo PR vai para a `dev`.
- A `prod` só recebe merge da `dev` (os PRs 270 a 275 são exemplos).
- A `kauan/teste-integrado` junta branches ainda sem merge para testar no
  `teste.beara.com.br`. Não abra PR a partir dela.
