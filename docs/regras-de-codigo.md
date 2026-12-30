# Regras de código

Regras para quem escreve código no front, gente ou IA. Antes ficavam no
`CLAUDE.md`; vieram para cá para o arquivo de regras de trabalho
([`AGENTS.md`](../AGENTS.md)) ficar curto. Valem do mesmo jeito: o
`AGENTS.md` manda ler este arquivo antes de escrever código.

O **porquê** de cada uma está em [`decisoes.md`](./decisoes.md) e nos
outros arquivos desta pasta, com o card do Jira.

## Campos numéricos e vazios

- **Campo que o usuário apagou é vazio (`null` ou `undefined`), nunca 0.** Em vários campos, 0 é valor válido com significado próprio, como taxa de entrega 0 = entrega grátis. No raio de entrega do cadastro, 0 é recusado pelo back (mínimo de 1 km).
- Cuidado com conversões que transformam vazio em 0 sem avisar: `Number("")`, `+valor`, `parseFloat(valor) || 0`, `valor ?? 0`. Diferencie "digitou 0" de "apagou o campo".
- Antes de mandar vazio para o back, saiba o que acontece: se o vazio apaga o valor, volta ao padrão ou é ignorado (mantém o antigo). Se não estiver na doc do back, pergunte.
- Antes de mandar número quebrado, saiba se o campo aceita decimal ou só inteiro. Se não estiver na doc do back, pergunte.

## Desempenho

Aprendido na Sprint 5 (LDMF-475 a 479; números em [`decisoes.md`](./decisoes.md) e [`levantamento-do-codigo.md`](./levantamento-do-codigo.md)):

- Não importe de barrel que junta o app inteiro. O `@/hooks` foi apagado e o lint proíbe recriar: importe o hook pelo arquivo.
- Não use `backdrop-blur` em card de lista nem em elemento fixo.
- Não use animação infinita (`animate-pulse`, `animate-spin`) em fundo ou dentro de card. Loading curto pode.
- Mudança de desempenho entra com medição antes e depois (build de produção, CPU limitada, mediana de várias rodadas). Método em [`testes-e-qualidade.md`](./testes-e-qualidade.md).

## Imagens

As imagens do projeto vêm de R2 e S3. O `next/image` exige o host declarado em `images.remotePatterns` no `next.config`, e host não declarado **derruba a página em runtime**: tela branca, não imagem quebrada.

- Em código novo ou alterado, o padrão é `<Image>` do Next, desde que o host esteja declarado em `images.remotePatterns`.
- Host novo: declare no mesmo PR e teste a tela no preview da Vercel.
- ⚠️ Continuam como `<img>` de propósito, até decisão em card próprio: foto do cliente, logo do restaurante, imagem do prato e miniaturas da tela do entregador. Não converta.

## Componentes

- `<Link>` para navegação interna. `<a>` continua correto para link externo, `tel:` e `mailto:`.
- Server Components são o padrão do Next, mas este app é fortemente client-side: Zustand, TanStack Query e socket.io. Quando o componente precisa de hook, estado ou socket, `"use client"` é o correto, não uma exceção a evitar.
- Não adicione `"use client"` em componente que não precisa.
- Chamada nova ao back entra no `apiService` (`src/services/api.ts`), com o tipo em `src/services/api-types.ts`. Importe os tipos de `@/services/api`.
- Para formatar dinheiro, use `@/utils/format-currency`.
- Envelope paginado: `apiRequest` não desembrulha `{data, meta}`. Use `toPaginated`, que tolera array cru e envelope ([`dados-e-backend.md`](./dados-e-backend.md)).

## Armadilhas conhecidas

- **Mock com identidade nova a cada chamada causa laço infinito de render** nos testes deste projeto. Estabilize as referências dos mocks de hook.
- **`vi.mock` precisa do mesmo caminho do import** do código testado. Trocar o import exige trocar o mock.
- **Campo que a tela promete e não chega ao backend** já apareceu quatro vezes aqui (`specialInstructions`, `changeAmount`, endereço padrão, `fulfillmentType`). Ao mexer em formulário, confirme que o campo sai na requisição.
- Tipo que declara campo obrigatório que o backend não devolve compila limpo e quebra em produção. Prefira opcional ao que é opcional de fato.
- **O TanStack Query não busca de novo sozinho** (`staleTime` de 5 min, sem refetch ao focar). Dado que muda sem a pessoa agir precisa de socket ou `refetchInterval`.
- **Altura de janela é em `dvh`, não em `vh`.** No navegador do celular, o `vh` conta também a área atrás da barra de endereço: uma janela de `90vh` fica maior que a tela visível e sai cortada em cima e embaixo. No computador os dois são iguais.
- **Importar `@/utils` configura o dayjs** (pt-BR, utc, plugins). Não troque esses imports sem garantir que o dayjs continue configurado.
- **Junção de branches perde import em silêncio.** Depois de resolver conflito em bloco de import, rode os testes do arquivo (as 7 falhas de `delivery-form.test.tsx` vieram disso).
