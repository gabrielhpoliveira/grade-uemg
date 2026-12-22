# Organização do repositório

- Pessoa: Junior
- Situação: pronto, esperando o ok do Gabriel (muda `.github/` e o guia)
- Arquivos reservados: `.github/`, `.gitignore`, `README.md`, `CONTRIBUTING.md`, `docs/`, `ferramentas/conferir_ramos.py` e `ferramentas/testar_ramos.py`

## O que mudou

- Ramo `desenvolvimento` para juntar o trabalho dos dois antes de publicar. A `main` continua sendo produção.
- Verificação `ramos` em cada PR: nome, destino, conflito e outros ramos que mudam os mesmos arquivos.
- `testar` também confere os scripts e se `curriculo.json` é o que `gerar_curriculo.py` gera.
- Modelo de PR e revisores por pasta (`CODEOWNERS`).
- `docs/ROADMAP.md`, com o que está pronto, em andamento, planejado e em estudo.
- O README ficou curto. Dados e operação foram para `docs/dados.md` e `docs/operacao.md`.
- As ideias do ramo `junior/ideias-horas-e-organizacao` entraram em `docs/equipe/ideias/`.

## Por quê

- Com tudo indo direto para a `main`, um conflito mal resolvido aparecia no site em 2 minutos.
- Outro ramo com os mesmos arquivos só gera aviso. Se bloqueasse, os dois PRs ficariam presos um esperando o outro.

## Como foi conferido

`testes.mjs`, `testar_contas.py` e `testar_ramos.py` no computador. As verificações novas ainda não rodaram no GitHub. Nada em `site/`, `servidor/` ou `vps/` mudou.

## Próximo passo

- O Gabriel dá o ok e protege os ramos, como está em `docs/equipe/TAREFAS.md`.
- Depois de juntar, apagar `junior/organizacao-do-repositorio` e `junior/ideias-horas-e-organizacao`.
- Decidir a ordem das etapas do roadmap.
