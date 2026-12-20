# Decisões: por que é assim

Coisas que parecem estranhas, ou que dá vontade de "consertar", mas que
foram decididas de propósito. Cada linha tem o card do Jira com o motivo.

**Antes de desfazer qualquer item daqui, pergunte.** A regra do `AGENTS.md`
vale: nunca "corrija" comportamento que pode ser intencional.

Legenda da última coluna:

- ✅ **Manter**: continua certo.
- 🔁 **Rever quando...**: é provisório e depende de algo externo.
- ⚠️ **Dívida**: funciona, mas vale melhorar num card próprio.

## Desempenho

| Decisão | Por quê | Card | Continuar? |
| --- | --- | --- | --- |
| Sem barrel `@/hooks`; importe cada hook pelo arquivo | O barrel levava os hooks do app inteiro e o zod para todas as telas. A home caiu de 450 para 369 kB | LDMF-478 | ✅ O lint dá erro se alguém importar `@/hooks` |
| Sem `backdrop-blur` no `Card`, no header e nos elementos fixos | Cada desfoque vira uma camada de GPU. No PC, o cardápio rolando caiu de 1823 para 338 ms de GPU a cada 3 s | LDMF-475 | ✅ Não use `backdrop-blur` em lista nem em elemento fixo |
| Manchas do fundo paradas (sem `animate-pulse`) | A animação contínua mantinha a GPU ocupada com a tela parada | LDMF-476 | ✅ Evite animação infinita, principalmente dentro de card |
| Sentry sem Session Replay | O Replay dobrava o travamento ao abrir a tela e somava 2 a 4 MB por aba | LDMF-477 | ✅ |
| Mudança visual pequena é aceita quando há ganho de desempenho | Ex.: o header ficou quase branco em vez de translúcido | LDMF-479 | ✅ |

## Repositório

| Decisão | Por quê | Card | Continuar? |
| --- | --- | --- | --- |
| O repositório é público, e as contas do back de teste ficam com e-mail e senha à vista (guia de testes, modal de login, e2e) | Decisão do time, de propósito. Auditoria automática costuma marcar isso como falha: não é. Senha de conta usada contra a produção continua só em variável de ambiente | LDMF-550 (registro) | 🔁 Em aberto: se o repositório continua público |

## Dados e back

| Decisão | Por quê | Card | Continuar? |
| --- | --- | --- | --- |
| Token só em cookie `httpOnly`; tudo passa por `/api/proxy` | O JavaScript da página não consegue ler o token | — | ✅ |
| Proxy só autentica quando a chamada pede (`X-Auth-Required`) | Algumas rotas públicas respondem diferente com token | — | ✅ |
| Cache do proxy `private`, nunca `public` | Com `public`, o CDN da Vercel mostrava dado velho por até 2 min | LDMF-348 | ✅ |
| Depois de criar ou editar avaliação, a lista da loja é lida com `cache: "reload"`, e o card usa a avaliação devolvida pelo envio até a lista chegar | O `GET /reviews` é público e fica guardado no navegador; o envio vai para outra URL e não o descarta. Com a lista velha, o card voltava a pedir avaliação e o segundo envio dava 409 | LDMF-597 | ✅ Não troque por só `invalidateQueries` |
| Loja aberta/fechada calculada no front pelo horário | O `isOpen` guardado no back fica desatualizado | LDMF-469 | 🔁 Quando o back calcular na hora, o front pode voltar a confiar nele |
| Horário sempre de Brasília (`America/Sao_Paulo`), sem fuso por loja | Decisão do responsável; o `timeZone` por empresa do back não é usado | LDMF-480 | ✅ Até existir loja fora do fuso |
| Loja ligada ao caixa usa o `isOpen` do back | Nenhuma loja usa isso hoje | LDMF-469, LDMF-480 | 🔁 Rever quando alguma loja usar |
| Listagem da home calcula Aberto/Fechado só pela grade (`openingHours` de `GET /company`), sem uma chamada por loja | `GET /company` não traz `linkedToCashRegister`; loja ligada ao caixa ficou fora do escopo. Sem o campo `openingHours` na resposta, a linha não mostra selo | LDMF-480 | 🔁 Rever quando alguma loja usar o caixa |
| Dado pessoal fora do `localStorage` | Privacidade: e-mail, telefone e nascimento ficam só em memória | LDMF-424 | ✅ |
| Pedidos recentes do cliente (até 10, cada um por 12 h) ficam no `localStorage` e aparecem em `/last-order` quando o proxy responde 502, 503 ou 504 | Com o back fora, o site continua no ar e o restaurante perde a lista de pedidos: o cliente mostra o pedido à loja ou liga para ela. Guarda só loja (com o telefone dela), número, itens, forma de pagamento e total; nada pessoal do cliente nem observação escrita por ele. Mostra também sem conta logada, porque com o back fora a checagem de sessão do boot desloga o cliente no front; outra conta entrando ou o "Sair" apagam | Sem card (exceção autorizada pelo Irlan, 18/12) | ✅ |
| "–" e lixeira do carrinho apagam pela linha (`DELETE /order-item/cart/:orderId/items/:orderItemId/:quantity`), lendo o carrinho do back antes para achar o id da linha; acima de 99 vai em partes; falha de escrita relê o carrinho do back | Pela rota antiga, por produto, com dois tamanhos do mesmo prato o back tirava da linha mais recente (o outro tamanho) e a quantidade voltava; e pedir mais de 99 numa chamada dá 400, então uma linha com 130 não saía. A rota por produto fica só para linha sem id | Sem card (pedido do Irlan, 20/12, junto da página de emergência) | ✅ |
| Carrinho salva só `orderId` e `ownerId` | O carrinho de verdade é o do back; o `ownerId` evita usar o carrinho de outra conta | LDMF-317 (contexto) | ✅ |
| `/api/auth/register` não repassa o `role` do corpo | Qualquer pessoa conseguia criar conta admin pelo site | LDMF-425 | ✅ Nunca repasse `role` vindo do navegador |
| Foto de prato baixada pelo servidor (`/api/product-image/download`) | R2 e S3 não liberam CORS | LDMF-489 | ✅ |
| O download de foto aceita só imagem comum (sem SVG) e responde como anexo | O back grava qualquer arquivo com o tipo que o navegador informou, e a rota responde no endereço do app: um SVG com script roubava a sessão | LDMF-552 | ✅ Não volte a aceitar `image/*` inteiro |
| "Transferência Bancária" fora das escolhas de método (Caixa e Finanças) | Decisão do responsável; não foi conferido na doc do back se ele recusa o método | LDMF-391 | ✅ |

## Telas e regras de negócio

| Decisão | Por quê | Card | Continuar? |
| --- | --- | --- | --- |
| No PC, menu lateral do cliente (`AppNavRail`) só nas telas com o `MainHeader` fixo (início, restaurante, carrinho, pedidos, acompanhamento, perfil); entre md e lg fica só com ícones; recolher vale para ele e para o menu da gestão | Pedido do produto: navegação à mão no PC, que até então tinha só o cabeçalho. O menu vai do topo ao fim da tela com o logo (nome aberto, só o ícone recolhido); o cabeçalho começa ao lado dele e, no PC, esconde o logo, o hambúrguer e os atalhos de Carrinho e Pedidos, que repetiriam o menu. Cadastrar restaurante, Termos e Sair, que só existiam no hambúrguer, ficam no rodapé do menu. Telas sem o `MainHeader` não foram ajustadas para isso. Os destinos são os da barra de baixo (`useAppNavItems`). A escolha de recolher fica no `localStorage` e um script no `<head>` aplica antes da primeira pintura | ML-03 | ✅ Tela nova do cliente com `MainHeader`: incluir em `app-rail-routes.ts` |
| Só o entregador abre `/delivery-dashboard` (quando a área está ligada) | A gerência troca pagamento em Finanças, não ali | LDMF-324 | ✅ Vale se a chave do LDMF-539 voltar para `true`; hoje a rota responde 404 para todo mundo |
| Área do entregador desligada (`COURIER_ENABLED = false` em `src/features/courier/config.ts`): `/delivery-dashboard` responde 404 e o entregador some de menus, convite de equipe, login de teste, cozinha e checkout | A entrega passou a ser do próprio restaurante; o gerenciamento de entregadores vai para o Beara Entregas. O código fica em `src/features/courier`, só fora de vista. No back, o pedido de entrega continua criando uma entrega `PENDING`, que fica assim quando a cozinha conclui o pedido | LDMF-539 | 🔁 Para religar, troque a chave para `true` |
| Cartão na entrega com nome curto: "Crédito" e "Débito", sem "maquininha", no checkout e nas formas aceitas do Perfil da loja; o "Pix na entrega" mantém o "na entrega" | Pedido do produto. O Pix precisa do complemento para não ser confundido com o Pix online do Mercado Pago (LDMF-545). Os termos e a privacidade continuam citando "maquininha" (texto jurídico) | LDMF-546 | ✅ |
| A tela `/unauthorized` é genérica: só "Não foi possível chegar ao destino" e "Por favor, entre em contato com o suporte.", igual para todo perfil. Não mostra nome nem tipo de conta, não diz por que foi barrado e não lista os perfis do sistema | Segurança da informação: a versão anterior confirmava que a página existia, dizia qual perfil faltava e expunha os papéis do sistema | sem card (pedido na conversa) | ✅ Não volte a mostrar perfil, motivo ou lista de papéis nessa tela |
| Conta de restaurante vê o cardápio de outra loja só para leitura | Staff não compra | LDMF-473 | ✅ |
| Staff não vê endereços nem histórico no perfil | O back não libera essas rotas para staff | LDMF-481 | ✅ |
| Entregador não aceita entrega a mais de 25 km | Regra de negócio; endereço sem coordenada também bloqueia | LDMF-321 | ✅ O filtro do front só esconde; a regra de verdade é do back |
| Comanda em duas vias (cozinha sem preço; entrega/balcão com valores e troco) | Referência do Plus Delivery | LDMF-471 | ✅ |
| Configurações do caixa salvam na hora, só neste navegador | Não existe rota no back para isso | LDMF-382, LDMF-463 | 🔁 Se o back ganhar a rota, migrar |
| Cópia de prato nasce indisponível e abre no modal de edição | Definido no card; a pessoa revisa antes de liberar | LDMF-489 | ✅ |
| Tema escuro desligado (`THEME_LOCKED_TO_LIGHT = true`) | O design escuro não foi revisado | — | 🔁 Os tokens já existem; falta revisar tela por tela |
| CSP em modo "só relata" | Observar o que quebraria antes de bloquear | LDMF-426 | 🔁 Ligar `CSP_ENFORCE` depois de conferir os relatos |
| Landing e cadastro de restaurantes com identidade própria (fontes Bricolage, Instrument Sans e JetBrains Mono; laranja `#F26B1D`), escopada em `.bd` pelo `BearaDeliveryShell` (`src/components/beara-delivery/`) | É a família da marca Beara (o site institucional usa as mesmas fontes, em azul e ciano). O logo é a cabeça do Bili, como no app, e não o símbolo da família Beara (pedido do produto); a prévia do link tem título e texto próprios. Só essas duas telas usam por enquanto; trocar o `brand-500` do app inteiro é decisão separada | LDMF-538 | 🔁 Rever quando decidirem levar a identidade para o resto do app |
| Landing de restaurantes sem números de vitrine, tempo de entrega nem promoções | "500+ restaurantes", "50k pedidos", "4.8★", "entrega em 30 min" e "repasse em 48h" não tinham fonte. O tempo de entrega está escondido no app (LDMF-534), não há promoção ativa e a entrega é do próprio restaurante | LDMF-538 | ✅ Só volte a citar quando existir de verdade; os textos ficam em `content.ts` |
| CPF opcional no checkout (desfaz o "CPF obrigatório no primeiro pedido" da LDMF-301). Em branco finaliza; preenchido, precisa ter 11 dígitos e fica salvo na conta | Pedido do responsável; o back já não exige CPF no pedido (`assertCustomerHasCpf` comentado) | ML-01 | 🔁 Se o back voltar a exigir, voltar a obrigar aqui |
| Pagamento online (Mercado Pago) só aparece no checkout quando a loja conectou a conta (`onlinePaymentEnabled` em GET /company/:id) | O POST /payment/checkout responde 404 sem conta conectada, e aí o pedido já foi criado | ML-01 | ✅ |
| Botão "Conectar Mercado Pago" das configurações usa as cores do kit oficial do Mercado Pago (marinho `#0A0080`) com o logo oficial completo numa pastilha branca (o kit só permite o logo colorido sobre branco), num `<button>` próprio, fora do `Button` do kit. A explicação longa saiu do bloco e foi para o "Como funciona?" | Pedido do produto. Botão próprio para a troca de tema do app não mudar as cores do Mercado Pago. Vale só para a tela do restaurante: no checkout do cliente o logo continua fora (LDMF-545) | sem card (pedido na conversa) | ✅ |
| Cliente cancela o próprio pedido em Meus pedidos e no acompanhamento, só em `ORDERED` ou `AWAITING_PAYMENT` (regra do `PATCH /order/:id/cancel`). Botão discreto, só texto; a confirmação pede um motivo com opções prontas ("Pedi errado", "Está demorando muito", "Mudei de ideia", "Outro motivo") e diz se o valor volta (pago online) ou se nada será cobrado | O back já aceitava o cliente, mas o front não tinha o botão. O motivo é obrigatório no back, e opções prontas evitam digitar no celular. Se a loja aceitar no meio do caminho, o 400 vira "fale com a loja" e o pedido recarrega. A doc do back (`order-cancellation.md`) ainda diz "somente em `ORDERED`"; o código aceita também `AWAITING_PAYMENT` (lido no código, não medido) | — | 🔁 Se o back mudar os status permitidos, mudar `canCustomerCancelOrder` |
| No checkout, a opção online vira um card próprio, verde, com "sem precisar de conta" e "Pagamento 100% seguro", ainda sem o logo do Mercado Pago (linha de baixo); o botão final diz "Pagar agora" no online e "Fazer pedido" no pagamento na entrega | Desenho do produto (ML-03). O logo chegou a entrar e saiu a pedido do produto. O botão dizia "Pagar R$ X" mesmo quando a pessoa paga só na entrega. O aviso "o pagamento online pode falhar" (LDMF-545) saiu a pedido do produto, porque tira a confiança; ficou só "Não concluiu agora? Seu pedido fica salvo e você paga depois em Meus pedidos" | ML-03 | ✅ |
| No checkout, a opção online chama "Pix ou cartão online", sem o logo do Mercado Pago, com uma linha visível dizendo que não precisa de conta lá | Com o logo e "Pagar agora", quem não tem conta no Mercado Pago achava que não podia usar e escolhia dinheiro. A explicação ficava só no `title`, que o celular não mostra. O Pix funciona sem conta (o Gustavo mostrou). O botão "Pagar agora" (Meus pedidos, acompanhamento e aviso de volta) também perdeu o logo: é laranja da loja com ícone de cartão e, esperando pagamento, é a ação principal (o "Acompanhar pedido" fica secundário). O logo continua só no selo "Pago online" e no card do entregador. Escolhida a opção, um aviso diz que o pagamento pode falhar e que dá para tentar de novo em Meus pedidos: o back de hoje não deixa o cliente trocar para pagamento na entrega depois da falha (LDMF-547) | LDMF-545 | ✅ Se o Mercado Pago passar a exigir conta, tirar o "sem precisar de conta" |
| Cor padrão do app (`--primary`) é o laranja da marca (`brand-500`), no claro e no escuro. Antes era o `brand-950` (marrom-vinho) e cada tela pintava o botão de laranja por cima; o `Button`, o `Badge`, o `Checkbox`, os links e as ações dos toasts sem cor própria saíam vinho. O skeleton ficou neutro (`bg-foreground/10`) | Pedido do produto: o vinho destoava do resto do app | sem card (pedido na conversa) | ✅ |
| Aviso "Cadastro incompleto" (`StoreSetupNotice`) para dono, gerente e admin, nas telas de gestão e na página da própria loja, com 4 passos: cardápio, endereço da loja, horário de funcionamento e conta Mercado Pago. Não diz que a loja está "oculta", como no design, e não tem o passo "área e taxa de entrega". Os passos são conferidos nos dados públicos da loja (`GET /company/:id`, produtos e horário públicos), não nas rotas `/me`. O gerente vê os passos de endereço e horário sem atalho, porque não abre o Perfil da Empresa | Pedido do produto (design "Checkout redesenhado"). O back mostra na home toda loja com status `active`, mesmo incompleta: dizer "oculta" seria falso. O restaurante não configura área nem taxa; o frete é a regra fixa do back, calculada a partir do endereço. Dados públicos dão o mesmo resultado para os três papéis. Horário conta só pela grade: loja que abre pelo caixa (`linkedToCashRegister`) não foi considerada | sem card (pedido na conversa) | 🔁 Se o back passar a esconder loja incompleta, voltar ao texto do design; se ganhar área e taxa configuráveis, voltar o passo |

## Código

| Decisão | Por quê | Continuar? |
| --- | --- | --- |
| Mapa do endereço no topo do formulário, preso ao rolar; encolhe para 110 px no celular com o foco num campo de digitação | Pedido do produto: embaixo dos campos ficava desconexo. O teclado já ocupa metade da tela. Ver [mapa-do-endereco.md](./mapa-do-endereco.md) (LDMF-542) | ✅ No checkout fica no topo sem prender (a página tem cabeçalho fixo) |
| Mapa do endereço com câmera travada por etapa (Brasil → estado → cidade) e livre só dentro da cidade com 1,5 km de folga; sem botões + e −; a roda do mouse só dá zoom na etapa livre | Pedido do produto: o mapa acompanha os campos, sem o cliente se perder. Nas etapas travadas a roda rola o formulário. Detalhes em [mapa-do-endereco.md](./mapa-do-endereco.md) (LDMF-542) | 🔁 Os botões estão só ocultos (`zoomControl`) |
| Contorno de estado e cidade do mapa vem da malha do IBGE, não do Nominatim | No Nominatim o retângulo do ES ia até Trindade (1.000 km mar adentro), e o de PE e RN também pega ilhas (LDMF-542) | ✅ |
| O pino preenche os campos, mudando só o que mudou; o Número nunca muda | Pedido do produto; o mapa erra o número da casa. Os campos entram sem limpar os seguintes nem mover o pino (LDMF-542) | ✅ Ver `decidePinFill` e `fillFromPin` |
| Algumas imagens continuam `<img>` (foto do cliente, logo do restaurante, prato, miniaturas do entregador) | Host não declarado no `next.config` derruba a tela inteira | 🔁 Até decisão em card próprio ([regras-de-codigo.md](./regras-de-codigo.md)) |
| `@/utils` (barrel) configura o dayjs ao ser importado (pt-BR, utc, plugins) | Quem usa `dayjs` conta com isso | ⚠️ Não troque os imports de `@/utils` por caminhos diretos sem garantir que o dayjs continue configurado |
| Existem 4 `formatCurrency` diferentes | Comportamento diferente para valor inválido: uns mostram "R$ 0,00", outro "R$ NaN" | ⚠️ Unificar muda o que aparece na tela; precisa de card e teste |
| `"use client"` na maioria dos arquivos | O app é client-side (Zustand, TanStack Query, socket) | ✅ |
| Teclado do celular: `interactiveWidget: "resizes-content"` no `viewport` e `DialogContent` que se ajusta ao `visualViewport` (`useKeyboardViewport`) | Com a página mantendo o tamanho (padrão do Chrome no Android e do Safari no iPhone), os campos de baixo das janelas centralizadas ficavam atrás do teclado sem ter como subir. O iPhone ignora a primeira; a segunda cobre os dois (LDMF-541) | ✅ Janela nova com campo: use o `DialogContent`, não uma janela fixa própria |
