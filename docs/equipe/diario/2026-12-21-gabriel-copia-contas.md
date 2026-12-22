# Cópia de segurança das contas

- Pessoa: Gabriel
- Situação: pronto, esperando o ok do Junior (muda `vps/`)
- Arquivos reservados: `servidor/contas.py`, `ferramentas/testar_contas.py`, `vps/` e `README.md`

## O que mudou

- `contas.py` ganhou `copiar`, `conferir` e `restaurar`.
- A VPS faz uma cópia por dia e guarda 14 (`grade-copia.timer`).
- `vps/baixar-copia.sh` traz a última cópia para o computador do Gabriel.

## Por quê

- Era a condição para divulgar o login e para o anexo de certificados.
- A cópia sai sem sessões nem links de senha, para um arquivo vazado não abrir conta de ninguém.
- A restauração guarda o banco atual antes, então dá para desfazer.
- Mandar a cópia para outro serviço ficou de fora: são dados dos alunos, e baixar para o computador do Gabriel resolve por agora.

## Como foi conferido

`ferramentas/testar_contas.py`: restaurar, desfazer, arquivo estragado, limite de 14 e banco ausente. Não foi rodado na VPS.

## Próximo passo

- Depois de juntar, o Gabriel roda `bash vps/instalar.sh` e `bash vps/baixar-copia.sh`.
- Tirar a tarefa da cópia de `docs/equipe/TAREFAS.md`, que está reservado pelo ramo de ideias do Junior.
