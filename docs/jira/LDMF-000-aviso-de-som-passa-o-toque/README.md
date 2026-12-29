# LDMF-000: Impedir que o toque no aviso de som acione o botão de baixo

**Pronto quando:** tocar em "Toque para ativar o som dos pedidos" só ativa o
som, em qualquer tela da equipe.

**Por quê:** no Caixa, o aviso fica por cima de Entrada e Saída. Quem toca nele
às vezes abre a janela "Registrar entrada" sem querer. Na Cozinha, o toque pode
cair em "Iniciar preparo", que muda o pedido sem pedir confirmação.

![Cópia do Caixa com o aviso sobre os botões](./copia-aviso-sobre-os-botoes.png)

![Janela Registrar entrada aberta pelo toque no aviso](./print-janela-registrar-entrada.png)

Print do Caixa com dados de exemplo, depois de um toque no aviso.

**Como repetir:** no celular, entre como dono com o caixa aberto e recarregue a
página do Caixa. Sem tocar em mais nada, toque no aviso, do lado de Entrada.

| Onde | Tentativas | Abriu a Entrada |
| --- | --- | --- |
| Site em celular simulado | 3 | 1 |
| Cópia simples, como é hoje | 60 | 60 |
| Cópia simples, com o aviso esperando 0,6 s para sumir | 60 | 0 |

**Causa:** o som é liberado assim que o dedo encosta na tela
(`installUnlockHandlers`, em `src/lib/sound/sound-manager.ts`). O aviso some na
hora (`src/components/notifications/sound-unlock-notice.tsx`), antes de o toque
terminar, e o clique vai para o que está embaixo.

**O que fazer (sugestão):**

- Manter o aviso na tela por uns 0,6 s depois que o som é liberado, para o
  clique terminar nele.
- No celular, pôr o aviso acima das barras fixas e da bolinha do chat. Hoje ele
  e a bolinha se cruzam em 35 px, em 360 de largura.

**Como testar:**

1. No Caixa, recarregue e toque no aviso, com toque rápido e com toque demorado:
   o som ativa e nenhuma janela abre. Repita umas 10 vezes.
2. Na Cozinha, com pedido novo embaixo do aviso: o pedido não muda. Use o back
   de teste.
3. Toque fora do aviso: o som também ativa, e o aviso some logo depois.
4. Com o som desligado pela equipe, o aviso não aparece.
5. Teste automatizado: o aviso continua na tela logo depois que o som é
   liberado e some passado o tempo. Tem que falhar no código de hoje.

**Cuidado:**

- O aviso é o mesmo em todas as telas da equipe, menos em `/saved-orders`. O que
  mudar aqui muda em todas.
- Só mudar o aviso de lugar não resolve: o toque passaria para o que estivesse
  embaixo no lugar novo.
- Se o card da bolinha do chat entrar antes, a posição do aviso precisa
  acompanhar a altura nova dela.

**Em aberto (não verificado):**

- O caso da Cozinha foi deduzido do código. Não foi repetido na tela.
- Nada foi testado num celular de verdade.
