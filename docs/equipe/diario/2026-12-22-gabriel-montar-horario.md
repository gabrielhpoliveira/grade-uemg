# Montar o horário e o caminho até a formatura

- Pessoa: Gabriel
- Situação: pronto
- Arquivos reservados: `site/app.js`, `site/logica.js`, `site/estilo.css`, `ferramentas/testes.mjs`, `README.md`, `docs/ROADMAP.md` e `docs/equipe/TAREFAS.md`

## O que mudou

Na aba "Próximo semestre":

- "Montar para mim", com três objetivos: ficar em dia, pegar o máximo e completar o plano. Diz o que ficou de fora e por quê.
- Cada matéria que não cabe mostra com qual ela bate.
- "Até a formatura": o aluno escolhe o semestre e vê um caminho, com a menor carga encontrada.
- A regra dos estágios saiu dos números fixos e usa o nome da matéria.

## Por quê

- A escolha é uma busca que testa as combinações de turmas, com limite de passos para não travar o celular.
- "Pegar o máximo" não olha só créditos: assim deixava Cálculo II de fora por matérias soltas. Atraso e o que destrava também pesam.
- Estágio só é sugerido do 7º período em diante, pelo PPC. Optativa, eletiva e TCC, até dois períodos antes. A segunda regra é escolha nossa, não do PPC.
- O caminho até a formatura é uma estimativa. Ele tenta duas formas de escolher e não prova que não existe um mais curto, por isso a tela diz "que achei".
- Semestre sem horário usa o último do mesmo semestre do ano. Para os ímpares ainda não há nenhum, então não há conferência de choque.

## Como foi conferido

- Testes novos, incluindo 120 alunos sorteados: pré-requisito, choque, 32 créditos e um estágio por semestre.
- No Edge do computador, em 1200 e 360 px e nos dois temas, com e sem horário publicado.
- Um erro de sintaxe em `site/app.js` passou no `node --check`. Agora há um teste para isso.

## Próximo passo

- Importar 2027/1 quando sair e comparar uma sugestão com o PDF.
- Um aluno com dependência de verdade testar e dizer se a sugestão faz sentido.
