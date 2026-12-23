# Privacidade e termos de uso

- Pessoa: Gabriel
- Situação: pronto
- Arquivos reservados: `site/`, `ferramentas/testes.mjs`, `README.md`, `vps/atualizar.sh`, `docs/ROADMAP.md` e `docs/equipe/TAREFAS.md`

## O que mudou

- "Privacidade" e "Termos de uso" no rodapé e na criação da conta. Os endereços `#privacidade` e `#termos` abrem direto.
- "Baixar meus dados", na conta: um arquivo com nome, e-mail e todo o progresso. É a mesma cópia de "Usar sem internet".
- O repositório foi para a organização `grade-uemg`, e os endereços no README e em `vps/atualizar.sh` acompanharam. O endereço antigo redireciona.

## Por quê

- O site guarda nome e e-mail, e a LGPD pede que a pessoa saiba o quê, para quê e por quanto tempo.
- Não há aviso de cookies: o único é o que mantém a pessoa conectada. Se um dia entrar medição de acesso ou propaganda, isso muda.
- Os textos ficam em uma janela, e não em páginas soltas, para abrir também no arquivo sem internet e no celular instalado.
- Em conta pessoal do GitHub só o dono administra. Na organização, os dois podem ser donos.

## Como foi conferido

- `python ferramentas/conferir.py`, com teste novo da cópia com conta.
- No navegador do computador, em 1009 px no tema escuro e em 360 px no claro: abrir os textos, criar uma conta de teste e baixar os dados.
- Os textos foram comparados com o código e com a configuração da VPS. Nenhum advogado leu.

## Próximo passo

- Definir um e-mail de contato do site e trocar o pedido público no GitHub por ele em `site/textos.js`.
- O Junior dizer se concorda com a licença MIT, no PR dela.
- Mudou o que o site guarda? Mude `site/textos.js` e a data no mesmo PR.
