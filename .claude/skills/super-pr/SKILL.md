---
name: super-pr
description: Use antes de abrir qualquer PR no front do Beara Delivery, e quando houver PRs ou branches que conflitam ou têm o mesmo destino no código. Simula as junções e, se fizer sentido, monta o super PR. Abrir PR, fechar PR e mudar card exigem autorização.
---

# Antes do PR e super PR

Regra geral: sugira e peça confirmação antes de mudar qualquer coisa. PR só
com o ok explícito da pessoa.

## 1. Antes de abrir qualquer PR

1. Liste os PRs abertos e as branches sem PR.
2. Para cada um que mexe nos mesmos arquivos ou no mesmo assunto, simule a
   junção e desfaça:

       git merge --no-commit --no-ff origin/<outra-branch>
       git merge --abort

   Anote: conflita? Mexe na mesma tela, no mesmo hook, no mesmo fluxo?
3. Leve o resultado para a conversa:
   - **Sem conflito e sem assunto em comum:** PR normal, só desta branch.
   - **Com conflito ou com o mesmo destino:** proponha um super PR.

## 2. Super PR

Junta numa revisão só as mudanças que conflitam ou que têm destino comum. Os
exemplos da Sprint 5 são os PRs 253, 257, 265, 267 e 268 (cards LDMF-483 a 486
e LDMF-472).

- **Precisa de autorização**, como qualquer PR. Pergunte antes de juntar.
- **Um card guarda-chuva** (história ou card "Super branch") dá nome à branch:
  `LDMF-000/descricao`. Cada mudança continua no próprio card, como filho ou
  citada no guarda-chuva.
- **A super branch nasce da `dev`** e recebe as branches por merge, nunca por
  rebase. As branches originais não são alteradas.
- **Resolva os conflitos na super branch** e explique cada um na descrição do
  PR (qual lado ficou e por quê). Depois de resolver conflito em bloco de
  import, rode os testes do arquivo: junção perde import em silêncio.
- **A descrição do PR tem uma seção por card**, com o que mudou, o que foi
  testado pelo Claude Code e o que foi testado pela pessoa, e o checklist de
  teste no preview.
- **O card guarda-chuva lista:** os cards incluídos, os PRs que o super PR
  substitui, a ordem de merge e os conflitos conhecidos com outros PRs.
- **PRs substituídos** são fechados sem merge, com um comentário apontando
  para o super PR. Fechar PR e mudar status de card continuam exigindo
  autorização.
- **Não junte o que não tem relação** só para diminuir o número de PRs. Se o
  super PR ficar grande demais para revisar de uma vez, separe por família de
  mudança.

Origem: seção "PRs e super PR" do antigo `CLAUDE.md` do front, sem mudança de
regra.
