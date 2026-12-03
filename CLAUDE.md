# Claude

As instruções do projeto valem para todas as IAs e estão no `AGENTS.md`:

@AGENTS.md

## Só do Claude Code

- **Confirmação:** o `settings.json` do projeto pede confirmação para editar,
  commitar e enviar, e o hook pede para comandos que escrevem em arquivo. Ao
  pedir, diga em uma linha o que vai mudar e por quê.
- **Travas:** quando o hook ou uma regra `deny` barrar, explique à pessoa o
  motivo que ele deu. Não procure outro caminho para fazer a mesma coisa.
- **Skills:** estão em `.claude/skills/` (tabela no `AGENTS.md`).
- **Sessão de revisão separada:** quando a pessoa abrir uma sessão com "Sessão
  de revisão do PR nº N", use a skill `revisao-de-pr`: só revise e comente,
  sem editar nem aprovar.
