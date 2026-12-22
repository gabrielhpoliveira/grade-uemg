# Guia da equipe no lugar das instruções locais

- Pessoa: Gabriel
- Situação: pronto, esperando o ok do Junior
- Arquivos reservados: `CLAUDE.md`, `AGENTS.md`, `CONTRIBUTING.md`, `docs/ia/`, `.gitignore` e duas linhas do `README.md`

## O que mudou

- As regras do `CLAUDE.md` foram para o `CONTRIBUTING.md`. Nenhuma saiu; só o texto ficou voltado à equipe.
- `CLAUDE.md` e `AGENTS.md` saíram do repositório e entraram no `.gitignore`.
- `docs/ia/` virou `docs/equipe/`. Três diários já concluídos, que só tratavam desses arquivos, saíram e continuam no histórico.
- O README não diz mais "Projeto de aluno".

## Por quê

O Gabriel quer que o repositório público mostre o projeto, sem arquivos de configuração pessoal.

## Como foi conferido

Testes de `ferramentas/testes.mjs` rodados no computador. Nada em `site/` mudou.

## Próximo passo

- O Junior dá o ok no PR, porque o guia mudou.
- Depois de juntar, cada um cria no próprio computador um `CLAUDE.md` com uma linha: "Leia e siga o CONTRIBUTING.md". O Git ignora esse arquivo.
- Juntar este PR depois dos ramos abertos. Eles têm arquivos em `docs/ia/` e dariam conflito; é mais simples mover tudo de uma vez aqui.
