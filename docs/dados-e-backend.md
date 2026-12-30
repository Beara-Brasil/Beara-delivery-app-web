# Dados e backend

O back é um NestJS em repositório separado (`like-delivery-backend`). A
documentação dos contratos fica lá, na pasta `docs/`. **Não invente
contrato:** se a doc do back não cobre, pergunte (regra do `AGENTS.md`).

## O caminho de um dado

```
Tela (page.tsx / componente)
  └─ hook (src/hooks/use-*.ts)          TanStack Query: cache, loading, refetch
       └─ apiService.x()  (src/services/api.ts)
            └─ apiRequest() → fetch("/api/proxy/...")       navegador
                 └─ /api/proxy/[...path]  (route.ts)        servidor do Next
                      └─ NestJS (API_URL)                    back
```

### 1. `apiRequest` nunca lança erro (quase)

Toda chamada devolve um `ApiResponse<T>`:

```ts
const res = await apiService.companies.getById(id);
if (res.success && res.data) {
  // usa res.data
} else {
  // res.message já vem em português, pronta para o toast
  // res.status traz o código HTTP quando houver
}
```

- Erro de rede, 4xx e 5xx viram `{ success: false, message }`, não exceção.
  Por isso `try/catch` em volta de `apiService` quase nunca pega nada.
- A única exceção que sobe é o `AbortError`, para quem cancela de propósito
  (debounce) não confundir com falha.
- 401 numa chamada autenticada dispara o evento `auth:unauthorized`, que
  abre o login. Com `silentUnauthorized`, não abre (usado em GETs que
  visitante também faz).

### 2. Autenticação: cookie, não token no navegador

- O login passa pelas rotas do próprio Next (`/api/auth/login`, `register`,
  `session`, `logout`, `reset-password`). O token do back fica no cookie
  `like_session`, `httpOnly`: o JavaScript da página **não consegue ler**.
- **O "Sair" invalida o token no back** (LDMF-553). O `/api/auth/logout`
  chama `POST /auth/logout` do back com o token e só depois apaga o cookie.
  O back grava o `jti` do token como revogado até ele expirar e recusa token
  revogado em toda requisição. Se o back falhar ou passar de 3 s, o cookie
  sai do mesmo jeito. A rota foi conferida no código do back
  (`auth.controller.ts`); a doc do back ainda não citava.
- `login`, `register` e `reset-password` aceitam só `Content-Type:
  application/json` (415 se não for) e respondem 400 para corpo inválido
  (LDMF-554, `src/lib/read-json-body.ts`). Sem isso, um formulário de outro
  site mandava `text/plain` montado como JSON e logava a vítima na conta do
  atacante.
- O proxy só põe o `Authorization: Bearer` quando a chamada pede, com o
  cabeçalho `X-Auth-Required: 1`. No `apiService`, isso é o parâmetro
  `requiresAuth`.
- **Por que não mandar o token sempre?** O back responde diferente com token
  em algumas rotas públicas. Exemplo: `GET /company` com token tenta usar o
  endereço do usuário em vez da posição da busca, e quebra para quem não tem
  endereço salvo.
- O socket precisa de token, e o navegador não lê o cookie. Por isso existe
  `/api/auth/socket-token`, chamado a **cada** conexão e reconexão
  (`src/lib/socket-auth.ts`). Um token fixo travava a reconexão depois de
  expirar.
- **O papel (`role`) da sessão vem do token, não do banco.** A
  `/api/auth/session` lê o `role` e o `companyId` do JWT do cookie. Se o
  papel mudar no banco, a sessão só muda com um login novo.
- Por isso, o cadastro de restaurante **sai da sessão** depois de criar a
  empresa. A conta nasce `client` e vira `owner` no `POST /company`, que
  não devolve token novo. Antes, o cadastro sem login deixava o cookie de
  client, e a pessoa entrava como cliente comum mesmo já sendo dona.
  Sem login, sai também em timeout, queda ou erro 5xx do `POST /company`: a
  empresa pode ter sido gravada mesmo assim, e a mensagem pede login. Em
  recusa clara (400, 409 ou 422, ex.: CNPJ de outra empresa), nada foi
  gravado: a pessoa continua logada como cliente, com os dados na tela, e o
  próximo envio cria só a empresa.
- **O cadastro de restaurante sem login pede o código do e-mail**
  (LDMF-570). O back cria toda conta nova como `pending` e recusa o login
  até o `POST /user/complet`. O `/api/auth/register` avisa com
  `sessionCreated: false` quando o login logo depois do cadastro não
  aconteceu; aí a tela pede o código, confirma a conta, faz o login e só
  então chama o `POST /company`. Sem isso, o `POST /company` saía sem token
  ("Token inválido ou ausente") e a conta ficava de cliente, sem empresa.
- **O cadastro de restaurante confere os dados antes da primeira chamada**
  (`src/lib/restaurant-registration-rules.ts`). A conta vem antes da empresa,
  então um dado que só o `POST /company` recusa deixava uma conta sem
  restaurante. As regras copiam as do back (lidas no código): mudou lá, muda
  aqui. O que depende do banco (e-mail, telefone ou CNPJ já usado) continua
  chegando como recusa, e a pessoa corrige na mesma tela.

### 3. Cache do proxy

- GET **sem** auth sai com `private, max-age=20, stale-while-revalidate=100`:
  o navegador usa a resposta guardada por 20 segundos e, até 2 min, ainda
  entrega a guardada enquanto busca outra por trás.
- O navegador só descarta essa resposta depois de um POST/PUT/PATCH **na
  mesma URL**. Quando a tela muda o dado por outra URL e depois lê uma rota
  pública, a leitura volta com o dado de antes. Exemplo: `POST /reviews` e
  `GET /reviews?targetType=COMPANY&targetId=...` (LDMF-597). Nesses casos,
  leia de novo com `cache: "reload"` (parâmetro `cache` do `apiRequest`;
  nas avaliações, `getByCompany(id, { fresh: true })`). O `invalidateQueries`
  sozinho não resolve: ele refaz a chamada, e o navegador devolve a resposta
  guardada.
- Todo o resto sai com `no-store`.
- Era `public` até o LDMF-348. Com `public`, o CDN da Vercel guardava a
  resposta e a tela mostrava dado velho por até ~2 min depois de salvar.
  **Não volte para `public`.**

### 3.1. O que o proxy repassa (LDMF-555)

- Do navegador para o back, só passam `accept`, `accept-language`,
  `content-type`, `user-agent` e `x-forwarded-for`. O back lê o
  `user-agent` na prova de aceite dos termos e o IP pelo `x-forwarded-for`.
  Cabeçalho novo que o back precisar tem que entrar nessa lista
  (`FORWARDED_HEADERS` em `src/app/api/proxy/[...path]/route.ts`).
- Cada chamada ganha um `x-request-id` novo, que vai ao back e volta na
  resposta. O que vier do navegador é descartado.
- Tempo limite de 90 s (folga para o back de teste acordar no Render):
  passou disso, 504. Falha de rede vira 502.
- Toda resposta sai com `Content-Security-Policy: default-src 'none';
  sandbox` e `nosniff`: aberta direto na barra, não vira página com script.

### 4. Listas paginadas: use `toPaginated`

Algumas rotas devolvem `{ data, meta }` e outras devolvem um array cru, às
vezes a mesma rota em versões diferentes do back. O `apiRequest` não
desembrulha nada. Passe a resposta por `toPaginated(res.data)`, que aceita
os dois formatos e devolve sempre `{ items, meta }`.

## TanStack Query (dados do servidor)

Configurado em `src/providers/index.tsx`:

| Opção | Valor | Efeito |
| --- | --- | --- |
| `staleTime` | 5 min | O dado é considerado fresco por 5 min |
| `refetchOnWindowFocus` | `false` | Voltar para a aba não busca de novo |
| `refetchOnMount` | `false` | Abrir a tela de novo usa o cache |
| `retry` | até 3, nunca em 4xx | |

Consequência: **dado que muda sozinho precisa pedir atualização**. A cozinha
usa socket + `refetchInterval`; o selo "Aberta/Fechada" busca a cada
minuto (LDMF-374). Quem não fizer isso mostra dado de até 5 min atrás.

Ao sair ou trocar de conta, o cache é limpo (`bindQueryCacheToUser`, em
`src/lib/query-cache-session.ts`), para a conta nova não ver dado da
anterior.

O "Sair" do menu também apaga o cookie `userLocation` (ponto da home, com
endereço e coordenada), para a próxima pessoa no aparelho não ver o
endereço da anterior (LDMF-556). O cookie sai com `Secure` em https.

## Zustand (estado global)

| Store | O que guarda | Vai para o `localStorage`? |
| --- | --- | --- |
| `auth-store` | Usuário logado | Sim, **sem** e-mail, telefone e nascimento (LDMF-424). Eles voltam para a memória pela `/api/auth/session` |
| `cart-store` | Carrinho | Só `orderId` e `ownerId`. Os itens vêm do back. O carrinho de verdade é o do back |
| `preferences-store` | Preferências do usuário | Sim |
| `financial-preferences-store` | Método de pagamento padrão do caixa | Sim, **só neste navegador** |
| `notifications-store` | Sino de notificações, por usuário | Sim |
| `favorites-store` | Favoritos, por usuário | Sim |
| `courier-position-store` (em `src/features/courier/stores/`) | Última posição do entregador | Não |
| `ui-store` | Estado de interface | Não |

Fora do Zustand, o `last-order` (`src/lib/last-order.ts`) guarda no
`localStorage` os pedidos recentes do cliente (até 10, cada um por 12 horas), sem dado pessoal,
para a página `/last-order` funcionar com o back fora do ar. O aviso que
leva até ela aparece quando o proxy responde 502, 503 ou 504
(`src/lib/backend-status.ts`).

Regra de bolso: dado do servidor vai no TanStack Query; o Zustand guarda o
que é do navegador (sessão, preferências, ids). Nunca grave dado pessoal no
`localStorage`.

Também fora do Zustand, o `team-open-orders` (`src/lib/team-offline-orders.ts`)
guarda no `localStorage` da equipe os pedidos em aberto da loja por 12 horas,
sem dado pessoal do cliente, para a página `/saved-orders` funcionar com o
back fora do ar. Quem salva é a Cozinha (`use-kitchen-orders`) e a tela de
Pedidos do Financeiro. A faixa que leva até ela (`team-orders-notice`, no
`AppFrame`) aparece quando o proxy responde 502, 503 ou 504
(`src/lib/backend-status.ts`).

## Tempo real (socket.io)

Os sockets conectam **direto** do navegador ao back
(`NEXT_PUBLIC_API_URL`), sem passar pelo proxy.

| Onde | Namespace / uso | Arquivo |
| --- | --- | --- |
| Notificação de pedido novo (sino, som, toast) | `/orders` | `src/providers/notifications-provider.tsx` |
| Cozinha | `/orders`, com polling de reserva se o socket cair | `src/hooks/use-kitchen-orders.ts` |
| Entregador | rastreio da entrega | `src/features/courier/hooks/use-delivery-driver.ts` |
| Cliente acompanhando o pedido | rastreio da entrega | `src/components/order-status-tracker` |
| Chat de suporte (botão flutuante, logado, exceto atendente) | `/support`; histórico e abertura pelo `apiService.support` (contrato em `docs/support-chat.md` do back) | `src/hooks/use-chat.ts`, `src/components/chat-widget` |

Na cozinha abrem duas conexões (a das notificações e a da cozinha). Custo
pequeno, medido no LDMF-479.

## Serviços externos chamados pelo front

| Serviço | Para quê | Arquivo |
| --- | --- | --- |
| BrasilAPI, com ViaCEP de reserva | CEP → endereço | `src/lib/cep.ts` |
| ViaCEP (busca por UF, cidade e rua) | Rua → CEP, guardado na sessão por rua (LDMF-542) | `src/lib/cep.ts` (`findCepByStreet`) |
| IBGE | Estados e cidades; malha (contorno) do estado e da cidade para a câmera do mapa | `src/services/ibge.ts` |
| Nominatim (OpenStreetMap) | Endereço → posição no mapa, e posição do pino → endereço (`/reverse`, LDMF-542). Máximo de 1 chamada por segundo | `src/lib/nominatim.ts` |
| BigDataCloud | Posição do GPS → cidade, no header | `src/components/main-header/index.tsx` |
| R2 e S3 | Fotos (só leitura; o upload passa pelo back) | `next.config.mjs` (`remotePatterns`) |

## Divergências conhecidas com o back

Registre aqui quando o front contorna algo do back, para saber o que
apagar quando o back corrigir.

| Contorno no front | Por quê | Card |
| --- | --- | --- |
| 403 "Usuário sem empresa" vira mensagem leve | O guard do back barra rotas de cliente | LDMF-466 |
| Loja aberta/fechada calculada no front | O `isOpen` guardado no back fica desatualizado | LDMF-469 |
| Lê `speciality` e `specialty` | A doc e o código usam grafias diferentes | LDMF-395 |
| Tipos de restaurante com o mesmo nome aparecem uma vez no Perfil da loja (`src/lib/specialty-dedupe.ts`) | O back tem o mesmo tipo cadastrado mais de uma vez, com ids diferentes ("Hambúrgueres" 3x, "Bebidas"/"BeBidas") | LDMF-497 |
| Nota e total de avaliações da página da loja vêm do `GET /reviews`, não dos campos da loja | O back não atualiza `rating`/`totalReviews` da loja quando entra avaliação | LDMF-498 |
| Frete oculto fora do checkout (lista de lojas, Novidades, página da loja e carrinho); no checkout fica "Calculado na finalização" até o `POST /order/:id` (sem estimativa local no front). Tempo de entrega escondido quando a API não envia | O back só calcula o frete na finalização (`POST /order/:id`) com as configurações do banco. Evita exibir valores diferentes do cobrado | LDMF-534 / fix/remove-frete-fora-checkout |
| Login de conta que não confirmou o cadastro abre a etapa do código (`isInactiveAccountError` em `src/hooks/useAuthModal.ts`), reconhecido por 401 + texto "Conta inativa" | O back não manda `code` estável nessa recusa, só a frase. Se a frase mudar, a conta volta a ficar presa sem aviso. Também não há rota para reenviar o código do cadastro (vale 5 min) | LDMF-537 |
| `GET /product/recent` com reserva | A rota ainda não existe | ver `RecentProduct` em `api-types.ts` |
| Pedido do entregador à gerência desligado | A rota ainda não existe | LDMF-284 (`src/features/courier/services/manager-requests.ts`) |
| Cozinha mostra só "Entrega" no pedido de entrega, sem "aguardando entregador" (`src/components/kitchen/helpers.ts`), com a área do entregador desligada | O back cria uma entrega `PENDING` para todo pedido de entrega, e ela fica assim para sempre: ninguém mais a aceita. Os relatórios de entrega do back contam esses registros como pendentes | LDMF-539 |
