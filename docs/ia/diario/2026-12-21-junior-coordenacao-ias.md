# Coordenação entre as duas IAs

- Pessoa: Junior
- Situação: pronto, esperando a revisão do Gabriel
- Arquivos reservados: `CLAUDE.md` e `docs/ia/`

## O que mudou

Entraram o `CLAUDE.md`, a lista de tarefas e o diário. Nada em `site/` mudou.

## Por quê

Gabriel e Junior vão trabalhar aqui, cada um com o próprio Claude, e as IAs precisam saber o que a outra fez e está fazendo.

- A reserva é um ramo, e não um arquivo na `main`, porque tudo que entra na `main` dispara uma publicação.
- O diário tem um arquivo por sessão para evitar conflito quando os dois escrevem no mesmo dia.

## Como foi conferido

Leitura do README, do workflow, dos scripts da VPS e de `site/app.js`. Os testes não foram rodados no computador; rodam no PR.

## Próximo passo

O Gabriel revisa as regras com o Claude dele. Falta decidir:

- Proteger a `main`, exigindo PR e o teste `testar`.
- O que fazer com `ferramentas/publicar.sh`, que envia direto para a `main` e deixaria de funcionar com a proteção.
