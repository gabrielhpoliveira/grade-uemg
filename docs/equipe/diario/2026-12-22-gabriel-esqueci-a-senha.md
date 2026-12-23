# Redefinir a senha por e-mail

- Pessoa: Gabriel
- Situação: pronto, esperando o ok do Junior (muda `servidor/` e `vps/`)
- Arquivos reservados: `servidor/contas.py`, `site/conta.js`, `ferramentas/testar_contas.py`, `ferramentas/servir.py`, `vps/grade-contas.service`, `vps/configurar-email.sh`, `docs/operacao.md`, `docs/equipe/TAREFAS.md` e `docs/ROADMAP.md`

## O que mudou

- "Esqueci a senha" pede o e-mail e envia um link que vale uma vez, por 1 hora. Antes, só o Gabriel gerava o link.
- `vps/configurar-email.sh` guarda na VPS o Gmail do site e a senha de app, depois de conferir se o Gmail aceita os dois.
- No computador, `ferramentas/servir.py` mostra o e-mail no terminal, sem enviar nada.

## Por quê

- Gmail do site: é gratuito e usa só a biblioteca padrão. Serviço de envio com domínio verificado foi descartado, porque o endereço do site é do DuckDNS. Hospedar um servidor de e-mail também: daria trabalho e cairia no spam.
- A resposta é a mesma com ou sem conta, e o envio acontece depois dela, para não revelar quem tem cadastro.
- Cada e-mail aceita 3 pedidos por hora, e o site envia até 300 por dia.
- O e-mail não leva o nome da conta: quem cadastrasse o endereço de outra pessoa escolheria o texto que ela recebe.
- Pedir de novo não cancela o link anterior. Usar um cancela todos.

## Como foi conferido

- `ferramentas/testar_contas.py`, com oito testes novos, e `python ferramentas/conferir.py`.
- No navegador, no computador, em 360 px e nos dois temas: pedir o link, abrir, criar a senha nova e tentar usar o mesmo link de novo.
- Não foi conferido: o envio pelo Gmail de verdade nem `vps/configurar-email.sh` na VPS, porque a conta do site ainda não existe.

## Próximo passo

- O Junior dá o ok no PR.
- O Gabriel cria o Gmail do site e segue "Senha esquecida" em `docs/operacao.md`. Até lá, a tela avisa que o envio está desligado.
