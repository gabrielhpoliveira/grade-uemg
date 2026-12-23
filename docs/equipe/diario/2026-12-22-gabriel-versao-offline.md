# Versão para usar sem internet

- Pessoa: Gabriel
- Situação: pronto
- Arquivos reservados: `site/`, `ferramentas/testes.mjs`, `README.md`, `docs/ROADMAP.md` e `docs/equipe/TAREFAS.md`

## O que mudou

- Botão "Usar sem internet", com três opções: baixar um arquivo para o computador, instalar no celular e guardar uma cópia do progresso.
- `site/offline.js` monta o arquivo no próprio navegador, a partir dos arquivos do site.
- `site/servico.js` guarda o site no aparelho, só para quem pediu ou instalou.
- `site/manifesto.json` e os ícones em PNG deixam o celular instalar.

## Por quê

- Nem todo aluno quer criar conta ou deixar dados em um servidor. O Gabriel também não quer PDF de aluno na VPS.
- A ideia inicial era um `.bat`. Um HTML que abre com dois cliques é mais simples, funciona fora do Windows e não dispara o aviso de programa desconhecido.
- O arquivo não é gerado por build nem fica no Git: sai sempre igual ao site do momento.
- No celular, abrir um HTML baixado não é confiável, principalmente no iPhone. Instalar pelo site resolve.
- `servico.js` troca a versão inteira de uma vez. Quem instalou vê a versão nova na segunda abertura.

## Como foi conferido

- Testes novos em `ferramentas/testes.mjs`.
- No Edge do computador: arquivo aberto direto do disco guardou o progresso depois de recarregar, e a conexão com outro site foi bloqueada. O site guardado abriu com o servidor desligado.
- Com as travas de segurança do site no ar, simulando as publicações: quem já usa mantém o progresso, quem instalou recebe a versão nova com arquivo novo, e desfazer a publicação não prende ninguém na versão antiga.
- Cópia: baixar, abrir, desfazer e recusar arquivo errado.
- Não foi testado em um celular de verdade, nem no Safari e no Firefox.

## Próximo passo

- Instalar em um Android e em um iPhone depois de publicar.
- Arquivo novo em `site/` precisa entrar na lista de `site/servico.js`; o teste avisa. Módulo novo entra também em `MODULOS`, em `site/offline.js`.
- O montador de horário vem em outro PR, que também muda `site/app.js`.
