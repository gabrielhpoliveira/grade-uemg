# Aviso do spam na senha nova

- Pessoa: Gabriel
- Situação: pronto
- Arquivos reservados: `site/conta.js` e `docs/equipe/TAREFAS.md`

## O que mudou

- Depois de pedir a senha nova, a tela destaca a pasta de spam, diz o nome do remetente e pede para marcar "Não é spam".
- O envio pelo Gmail do site está ligado na VPS.

## Por quê

- No primeiro teste de verdade, o e-mail saiu e chegou em menos de um minuto, mas o Gmail pôs no spam. O motivo que ele mostra é "semelhante a outras que já foram identificadas como spam".
- O endereço de envio é novo. A situação pode melhorar com o uso, mas não há garantia.

## Como foi conferido

- Um pedido real para uma conta do Gmail: chegou no spam.
- `python ferramentas/conferir.py` e a tela no navegador do computador, em 360 px.
- Não foi conferido em outros serviços de e-mail, nem a troca da senha pelo link recebido.

## Próximo passo

- Testar com um e-mail que não seja do Gmail.
- Decidir se vale ter um domínio próprio.
