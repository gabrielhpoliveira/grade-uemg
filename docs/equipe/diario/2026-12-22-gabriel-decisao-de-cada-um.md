# Cada um decide sem o ok do outro

- Pessoa: Gabriel
- Situação: pronto
- Arquivos reservados: `CONTRIBUTING.md`, `docs/padroes/codigo.md`, `.github/pull_request_template.md` e `.github/CODEOWNERS`

## O que mudou

- Gabriel e Junior juntam PRs, mudam regras e publicam sem precisar do ok do outro.
- `.github/CODEOWNERS` saiu: ele só servia para pedir a revisão da outra pessoa.
- Continuam valendo os PRs, as verificações, a reserva de arquivos e o diário.

## Por quê

- O Gabriel quer que os dois tenham o mesmo poder de decisão.
- O acesso à VPS continua só com o Gabriel, porque ela tem outros projetos.

## Como foi conferido

`python ferramentas/conferir.py`. Só mudam textos e regras da equipe: nada muda no site.

## Próximo passo

- No GitHub, o Junior ainda tem só permissão de escrita. Em repositório de conta pessoal, só o dono administra. Para os dois poderem tudo, o repositório precisa ir para uma organização com os dois como donos.
