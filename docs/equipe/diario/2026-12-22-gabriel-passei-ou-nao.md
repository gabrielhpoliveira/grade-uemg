# Comparar passar e repetir

- Pessoa: Gabriel
- Situação: pronto
- Arquivos reservados: `site/logica.js`, `site/app.js`, `site/estilo.css`, `ferramentas/testes.mjs` e `docs/ROADMAP.md`

## O que mudou

- Na aba "Próximo semestre", desmarcar uma matéria que está cursando mostra lado a lado "Se passar em todas" e "Se repetir": até quando vão as matérias e quantas dá para escolher no próximo semestre.
- A tela diz quantos semestres atrasa, o que fica travado e se uma turma no outro turno evita ou diminui o atraso.

## Por quê

- Várias matérias sem pré-requisito, como Inglês Instrumental, atrasam um ano só por choque: à noite, elas batem com alguma dos períodos seguintes. Sem dizer isso, a previsão assustaria sem mostrar a saída.
- O caminho até a formatura é uma busca que não prova ser a mais curta. Por isso a conta nunca deixa repetir parecer mais rápido que passar, e a tela diz que é estimativa.
- Para semestre sem horário, vale o último parecido. Os ímpares ainda não têm nenhum, então ali não há conferência de choque.

## Como foi conferido

- `python ferramentas/conferir.py`, com quatro testes novos.
- O atraso das matérias dos períodos 2, 4, 6 e 8 foi comparado com os choques do horário de 2026/2, com um turno e com os dois.
- No navegador do computador, em 360 px no tema claro e em 1200 px no escuro.
- Não foi testado em celular de verdade nem com um aluno com dependência.

## Próximo passo

- Refazer a comparação quando sair o horário de 2027/1.
- Explicar cada sugestão de "Montar para mim", como está no roadmap.
