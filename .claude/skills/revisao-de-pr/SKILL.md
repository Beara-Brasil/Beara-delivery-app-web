---
name: revisao-de-pr
description: Use numa sessão nova, aberta só para revisar um PR do front do Beara Delivery ("Sessão de revisão do PR nº N"). Revisa do zero, comenta e não aprova.
---

# Revisão de PR

Regra geral: sugira e peça confirmação antes de mudar qualquer coisa. Aqui,
nem isso: a revisão não muda nada.

Esta sessão não escreveu o código. Revise lendo o código, sem confiar na
descrição do PR. Não edite, não commite, não aprove, não junte.

## Checklist

- **Escopo:** o PR faz só o que o card pede? Mistura subtasks sem dizer que
  vão juntas?
- **Regras do `AGENTS.md`** e de `docs/regras-de-codigo.md`: branch, commits,
  base `dev`, campos vazios, imagens, desempenho, segurança.
- **Contrato:** algum campo ou formato foi deduzido sem estar na doc do back?
  O campo que a tela promete sai na requisição? Tipo obrigatório que o back
  pode não mandar?
- **Decisões:** desfaz algo de `docs/decisoes.md` sem dizer?
- **Testes:** rode `next lint`, `next build` e `vitest run` e mostre a saída.
  Correção de bug tem teste que falharia no código antigo? Algum teste foi
  apagado, pulado ou enfraquecido? Mock de hook com referência estável?
- **Refatoração:** se o PR diz que é só organização, as provas da skill
  `refatoracao-segura` estão lá?
- **Docs:** mudou algo que `docs/` descreve? A doc mudou junto?
- **Segredos e dados:** nenhum token, senha (fora as contas de teste públicas
  de propósito) ou dado real de cliente.
- **Teste por pessoa:** o checklist do preview diz o que clicar?

## Decisões já registradas

Se o PR segue uma decisão registrada (no card, no PR ou em `docs/decisoes.md`),
não a questione. Se ela contraria uma regra escrita, aponte uma vez, com a
fonte, e siga em frente.

## Entrega: um comentário no PR

- Veredito: "pode seguir", "pode seguir com ressalvas" ou "precisa de mudanças".
- Achados em ordem de gravidade: arquivo, linha, problema, impacto.
- O que não deu para verificar, e por quê.

Quem aprova e junta é quem revisa no time.

Origem: sessão de revisão separada do projeto ViewHub e do back do Beara, com
o checklist do front.
