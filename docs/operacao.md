# Operação do site

Como uma mudança chega ao ar, como voltar atrás e como cuidar das contas. Os comandos na VPS são só do Gabriel, que é o dono dela.

## Do commit ao ar

1. O PR de `desenvolvimento` para a `main` é juntado.
2. O GitHub roda os testes. Se algum falhar, o site continua como estava, e o erro aparece na aba **Actions**.
3. Se passarem, a versão vai para o ramo `publicado`. A VPS confere esse ramo a cada minuto e copia a pasta `site/`.
4. O commit que está no ar aparece em [versao.txt](https://grade.gabrielhpo.duckdns.org/versao.txt), em cerca de 2 minutos.

Só o conteúdo de `site/` é publicado assim.

## Voltar atrás

Crie um ramo `pessoa/urgente-tema` a partir da `main`, rode `git revert` no commit com problema (`git revert -m 1` se for um commit de junção) e abra um PR para a `main`. Depois, leve a correção para `desenvolvimento`.

## Contas na VPS

`servidor/` e `vps/` não vão para o ar com o push: rode `bash vps/instalar.sh` e, se `vps/bloco-caddy.txt` mudou, atualize o bloco no Caddyfile. O banco fica em `/var/lib/grade-contas`.

### Senha esquecida

O aluno usa "Esqueci a senha" e recebe por e-mail um link que vale uma vez, por 1 hora. O envio sai de um Gmail só do site, com no máximo 300 e-mails por dia e 3 pedidos por hora para cada endereço.

Para ligar o envio:

1. Crie o Gmail do site e ative a verificação em duas etapas.
2. Crie uma senha de app em https://myaccount.google.com/apppasswords.
3. Rode `bash vps/instalar.sh` e depois o comando abaixo, que pede o e-mail e a senha de app:

```sh
bash vps/configurar-email.sh
```

No PowerShell do Windows, `bash` pode abrir outro programa. Use `& "C:\Program Files\Git\bin\bash.exe" vps/configurar-email.sh`.

A senha de app fica só na VPS, em `/etc/grade-contas/email.env`, que só o administrador lê. Trocar a senha do Gmail cancela a senha de app: crie outra e rode o comando de novo.

Se o e-mail não chegar, veja se houve falha no envio. O registro não mostra o endereço do aluno:

```sh
ssh promo-vps sudo journalctl -u grade-contas -n 20 --no-pager
```

O cadastro não confirma o e-mail. Para quem digitou o endereço errado, confirme que é a pessoa e gere um link (vale uma vez, por 48 horas):

```sh
ssh promo-vps sudo -u gradecontas python3 /usr/local/lib/grade-uemg/contas.py link EMAIL
```

### Cópia de segurança

Todo dia, à 1h30 de Brasília (4h30 em UTC), a VPS guarda uma cópia do banco em `/var/lib/grade-contas/copias` e mantém as 14 últimas. Quem apaga a conta some delas em até 14 dias. As cópias não têm sessões nem links de senha.

Se a VPS se perder, essas cópias vão junto. Por isso, baixe uma para o seu computador toda semana:

```sh
bash vps/baixar-copia.sh
```

Ela fica em `copias-grade-uemg`, na sua pasta de usuário. Tem nome e e-mail dos alunos: não envie para ninguém nem para o Git, e apague as antigas.

Para voltar uma cópia (todos precisam entrar de novo, e o banco atual é guardado antes, como `antes-...db`; apague esse arquivo quando não precisar mais):

```sh
ssh promo-vps sudo -u gradecontas ls /var/lib/grade-contas/copias
ssh promo-vps sudo -u gradecontas python3 /usr/local/lib/grade-uemg/contas.py restaurar /var/lib/grade-contas/copias/contas-AAAA-MM-DD.db
```
