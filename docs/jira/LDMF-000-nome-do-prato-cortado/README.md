# LDMF-000: Mostrar o nome do prato inteiro no Cardápio em celular estreito

**Pronto quando:** em 360 de largura, nomes como "Parmegiana de frango" aparecem
inteiros na lista de pratos do restaurante.

**Por quê:** o nome sai cortado no meio da palavra ("Parmeg de..."), e fica
difícil saber qual prato está sendo editado. 360 é uma largura comum em celular
Android.

![Cópia do card do prato, hoje e com a correção](./copia-360-hoje-e-depois.png)

**Como repetir:** entre como dono num celular de 360 de largura (ou no modo
celular do navegador), abra o Cardápio e olhe um prato de nome comprido.

**Causa:** em `src/components/admin-dish-card/index.tsx`, o nome e o preço
dividem a mesma linha, e o preço não encolhe. Entre a foto e os botões, sobram
48 px para o nome, e "Parmegiana" precisa de uns 74 px.

**O que fazer (sugestão):** deixar a linha quebrar (`flex-wrap`), com largura
mínima de uns 100 px para o nome. Quando não cabe, o preço desce para baixo do
nome.

| Largura da tela | Espaço do nome hoje | Espaço com a correção | Altura do card |
| --- | --- | --- | --- |
| 360 | 48 px | 114 px | 131 px, passa a 151 px |
| 390 | 78 px | 144 px | 131 px, passa a 151 px em nome de duas linhas |
| 412 | 100 px | 100 px | não muda |

Medido numa cópia simples do card, com preço de "R$ 42,90".

**Como testar:**

1. Em 360, 390 e 412 de largura, confira nomes curtos e compridos.
2. Confira um prato em promoção, com o preço antigo riscado, e um de preço maior
   ("R$ 142,90").
3. Entre no modo Duplicar: o botão continua no lugar e duplica o prato certo.
4. No computador, a lista tem duas colunas a partir de 1024 px. Em janela larga,
   o card continua como hoje; em janela estreita, o preço também pode descer.

**Cuidado:**

- Os cards ficam uns 20 px mais altos em celular estreito, então cabem menos
  pratos por tela.
- Nome muito comprido continua terminando em "..." depois da segunda linha.
- O card só é usado no Cardápio do restaurante. A loja do cliente não muda.

**Em aberto (não verificado):** falta conferir no site rodando e num celular de
verdade.
