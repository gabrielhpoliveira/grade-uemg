# Quebrar as linhas longas que travam a publicação

- Pessoa: Gabriel
- Situação: pronto
- Arquivos reservados: `.github/workflows/publicar.yml`, `ferramentas/conferir_ramos.py` e `ferramentas/testar_ramos.py`

## O que mudou

Seis linhas com mais de 120 letras foram quebradas. Nada muda no que os arquivos fazem.

## Por quê

- A verificação `estilo` falhou no PR 11, de `desenvolvimento` para a `main`.
- As linhas entraram no PR 7, antes de a regra existir. Contra `desenvolvimento` elas contam como antigas, mas contra a `main` contam como novas.
- Mudar a regra foi descartado: quebrar as linhas resolve sem afrouxar nada.

## Como foi conferido

- `python ferramentas/conferir.py`, e a conferência de estilo também contra a `main`.
- O passo mudado em `publicar.yml` foi rodado no computador, com o arquivo igual e com o arquivo diferente.

## Próximo passo

- `.github/` precisa do ok do Junior neste PR.
- Depois de juntar, conferir se a verificação `estilo` passa no PR 11.
- `ferramentas/conferir.py` só compara com `desenvolvimento`. Antes de publicar, rode também `python ferramentas/conferir_estilo.py --destino main --sem-commits`.
