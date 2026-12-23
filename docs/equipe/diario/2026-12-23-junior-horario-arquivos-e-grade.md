# Horário, arquivos e grade

- Pessoa: Junior
- Situação: pronto, sai do ramo `junior/proximo-semestre`
- Arquivos reservados: `site/app.js`, `site/arquivos.js`, `site/logica.js`, `site/estilo.css`, `site/index.html`, `ferramentas/testes.mjs`, `docs/ROADMAP.md` e `docs/equipe/TAREFAS.md`

## O que mudou

- Horário: hora em que a aula termina, choque explicado no topo, com um botão para mudar de turma e aulas seguidas em um bloco só. No celular, o dia de hoje vem primeiro.
- Horário: quando o do semestre atual ainda não saiu, a página diz isso em vez de mostrar outro sem explicar.
- Grade: o quadradinho pode marcar "feita" ou "cursando". Ao desmarcar uma matéria que outras marcadas pedem, o site oferece desmarcar a sequência. Ao marcar "cursando", avisa o choque.
- Grade: os detalhes mostram todas as matérias que vêm depois, e os dez períodos cabem em 1280 px.
- Arquivos: a busca acha pela matéria e pela classificação, e "cálculo 2" acha "Cálculo II". O site sugere a matéria pelo nome do arquivo e não guarda repetido. Os filtros só aparecem com mais de 5 arquivos e "Adicionar" vem primeiro no celular.
- Plano: "Mais leve sem atrasar" fica só com o que não pode esperar, e o aviso de atraso diz qual matéria falta. A comparação mostra o semestre mais cheio e quando a matéria abre de novo.
- Plano: o aluno escolhe até quantos créditos aguenta por semestre. A opção "Equilibrado" divide as matérias sem atrasar o fim. Sem horário novo, o site avisa quais bateram no último horário parecido.
- Arquivos: o novo aparece no topo até ganhar matéria, baixa com o nome dado pelo aluno e a página volta ao item depois de editar. No celular, a barra de ações fica embaixo.
- Plano: o site avisa quando o plano não cabe de segunda a sexta no turno do aluno, diz de quais semestres ainda não há horário e mostra quando aceitar os dois turnos adianta a formatura.
- Plano: desmarcar uma matéria para simular a reprovação e marcar de novo devolve o plano que estava montado. O alerta "atrasa a formatura" só aparece quando o atraso é certo. No celular, há atalhos para as partes da página.
- Arquivos: a busca entende sigla ("poo", "aeds"), o filtro tem "Sem matéria" e a edição não salva continua lá ao trocar de aba ou de arquivo.
- Cabeçalho: "Usar sem internet" e "Copiar meu link" foram para o menu "Mais", e as abas cabem em uma linha no celular.

## Por quê

- Quem desmarcava Cálculo II ficava com Cálculo III feita, e todas as contas saíam erradas sem aviso.
- O PDF só traz a hora em que cada aula começa. As seguidas começam a cada 50 minutos, então o site usa 50 minutos por aula. É uma dedução, e não um dado da UEMG.

## Como foi conferido

- Testes novos em `ferramentas/testes.mjs` e `python ferramentas/conferir.py`.
- No Chromium, em 1280 e 360 px: marcar, desmarcar, ver o choque, guardar e procurar arquivos.
- Não foi conferido: celular de verdade, Safari e Firefox.

## Próximo passo

- O botão "Relatórios" do PR da planilha pode entrar no menu "Mais", em `site/index.html`.
- Confirmar com a coordenação que a aula dura 50 minutos.
