# Contas, turno e atividades

- Pessoa: Gabriel
- Situação: pronto, esperando o ok do Junior (muda `vps/` e `.github/`)
- Arquivos reservados: `site/`, `servidor/`, `vps/`, `ferramentas/`, `.github/workflows/publicar.yml`, `README.md`

## O que mudou

- Conta com nome, e-mail e senha. O progresso fica salvo nela e abre em qualquer aparelho. Usar sem conta continua valendo.
- Escolha de turno, manhã ou noite, que põe as turmas certas primeiro.
- Aba Atividades: horas complementares e de extensão, com link do certificado e cálculo pelos apêndices C e F do PPC (páginas 122 a 124, 132 e 133).
- `servidor/contas.py`: serviço em Python e SQLite, sem dependências.
- `python ferramentas/servir.py` abre o site com as contas no computador.

## Por quê

- Sem RA e sem envio de e-mail, para guardar pouco dado pessoal e manter simples. O e-mail não é confirmado. Senha esquecida: o Gabriel gera um link que vale uma vez.
- O servidor não vai para o ar com o push, de propósito: código que roda na VPS só entra pela mão do Gabriel.
- Quem já usava não perde nada: a chave do navegador e o formato do link `#g=` são os mesmos, e os totais de horas antigos viram um item na lista.

## Como foi conferido

- `ferramentas/testes.mjs` e `ferramentas/testar_contas.py`.
- No navegador, no computador: criar conta, sair, entrar, conflito entre aparelhos, queda de internet, trocar senha e apagar conta.
- O serviço e o bloco do Caddy já estão instalados na VPS e responderam no endereço real. A tela nova só aparece depois do PR.

## Próximo passo

- O Junior dá o ok no PR. Depois de juntar, conferir o login no site no ar.
- O `CONTRIBUTING.md` diz que o progresso fica só no navegador. Atualizar quando os ramos que mexem nele forem juntados.
