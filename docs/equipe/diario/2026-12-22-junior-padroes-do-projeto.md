# Padrões do projeto

- Pessoa: Junior
- Situação: pronto, esperando o ok do Gabriel (muda `.github/` e o guia)
- Arquivos reservados: `docs/padroes/`, `.editorconfig`, `.github/`, `CONTRIBUTING.md`, `README.md`, `ferramentas/conferir.py`, `ferramentas/conferir_estilo.py`, `ferramentas/testar_estilo.py` e `ferramentas/testar_ramos.py`

## O que mudou

- `docs/padroes/codigo.md` e `docs/padroes/documentacao.md` dizem como escrever código, documentos e commits.
- Verificação `estilo` em cada PR, com as mesmas regras.
- `python ferramentas/conferir.py` roda no computador tudo que o GitHub confere.
- Modelo de ideia em `docs/equipe/ideias/_modelo.md` e `.editorconfig` para os editores.

## Por quê

- Os dois trabalham separados, e sem regra escrita cada arquivo ficaria de um jeito.
- As regras saíram do que o código já fazia, para não reescrever o site. Por isso comentário de código fica sem acento.
- A verificação é própria, sem dependência nova, como pede o guia.
- Linha longa e cor solta existem em arquivos antigos. O total de cada arquivo não pode crescer, e ninguém precisa arrumar tudo agora.

## Como foi conferido

`python ferramentas/conferir.py` no computador. A verificação `estilo` ainda não rodou no GitHub. Nada em `site/`, `servidor/` ou `vps/` mudou.

## Próximo passo

- O Gabriel lê os dois padrões e dá o ok, ou pede mudança no próprio PR.
- Exigir também `estilo` na proteção dos ramos, como está em `docs/equipe/TAREFAS.md`.
