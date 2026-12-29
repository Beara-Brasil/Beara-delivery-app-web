# LDMF-000: Mostrar as porcentagens do Dashboard com vírgula

**Pronto quando:** toda porcentagem do Dashboard financeiro sai no formato
brasileiro: "60,7%", e não "60.7%".

**Por quê:** os valores em reais da mesma tela usam vírgula, e as porcentagens
usam ponto.

![Dashboard com a margem em 60.7%](./print-dashboard.png)

Print com dados de exemplo.

**Como repetir:** entre como dono, abra o Dashboard financeiro num período com
vendas e olhe o cartão Margem.

**Causa:** o texto é montado com `toFixed(1)`, que sempre usa ponto.

- `src/components/financial-dashboard/bands.tsx:31`: margem e taxa de
  cancelamento.
- `src/components/financial-dashboard/primitives.tsx:73` e `:74`: as comparações
  ("+14.3%", "+0.2 p.p.").

**O que fazer (sugestão):** trocar os três por `toLocaleString("pt-BR")`, com
uma casa decimal fixa, numa função só, usada pelos dois arquivos.

**Como testar:**

1. Margem, taxa de cancelamento e as comparações saem com vírgula e uma casa:
   "60,7%", "+14,3%", "-2,0%", "+0,2 p.p.".
2. Os números são os mesmos de antes, só muda o separador.
3. Período sem vendas continua mostrando "—".
4. Teste automatizado do formato, com valor positivo, negativo e zero.

**Cuidado:** acima de 999%, o número passa a ter ponto de milhar ("1.234,5%").
As contas não mudam, e nenhum teste de hoje prende o formato antigo.

**Em aberto (não verificado):** a causa foi lida no código e o formato novo foi
conferido com números soltos, não na tela.
