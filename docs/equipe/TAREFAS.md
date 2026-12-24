# Tarefas

A de cima vem primeiro. Tire daqui o que ficou pronto: o histórico fica no diário.
O que está em andamento aparece nos ramos `gabriel/...` e `junior/...`. A visão geral, com a ordem das etapas, está no [roadmap](../ROADMAP.md).

## Só o Gabriel

- `pequena` Baixar a cópia das contas para o computador com `bash vps/baixar-copia.sh`. A cópia diária já roda na VPS.
- `média` Tirar do spam o e-mail de senha nova. Um domínio próprio, com o envio autenticado, ajudaria, mas tem custo por ano.
- `pequena` Proteger `main` e `desenvolvimento` no GitHub (Settings, Rules): exigir PR e as verificações `testar`, `ramos` e `estilo`, e proibir push forçado e exclusão. Proteger `publicado` só contra exclusão, porque o Actions precisa de push forçado nele.

## Próximas

- `pequena` `ferramentas/conferir.py` e `.github/`: `node --check` não vê erro de sintaxe em arquivo com `import`. O teste em `testes.mjs` já cobre; trocar ou tirar a etapa.
- `pequena` Montar para mim: filtro "não posso neste horário", por dia e período.
- `média` `site/atividades.js`: preencher as fichas oficiais dos apêndices D e G do PPC. Falta o modelo delas.
- `média` Importar o horário de 2027/1 quando a UEMG publicar os PDFs. Conferir com o PDF, célula por célula. O montador passa a conferir choque sozinho.

## Perguntar à coordenação

As perguntas sobre horas estão em [horas e certificados](ideias/horas-e-certificados.md), e as de faltas e notas em [organização do estudante](ideias/organizacao-do-estudante.md). As principais: são duas ou três modalidades obrigatórias, e quem entrou antes de 2020 precisa das 405 h de extensão?
