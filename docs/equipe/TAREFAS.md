# Tarefas

A de cima vem primeiro. Tire daqui o que ficou pronto: o histórico fica no diário.
O que está em andamento aparece nos ramos `gabriel/...` e `junior/...`. A visão geral, com a ordem das etapas, está no [roadmap](../ROADMAP.md).

## Só o Gabriel

- `pequena` Confirmar que a cópia de segurança roda na VPS: `bash vps/instalar.sh` e `bash vps/baixar-copia.sh`. O diário de 21/12 diz que ainda não tinha sido feito. Fazer antes de divulgar o login para a turma.
- `pequena` Ligar o envio de senha nova na VPS, com o Gmail do site, como explica a [operação](../operacao.md#senha-esquecida). Depois, pedir um link no site e conferir se chega.
- `pequena` Proteger `main` e `desenvolvimento` no GitHub (Settings, Rules): exigir PR e as verificações `testar`, `ramos` e `estilo`, e proibir push forçado e exclusão. Proteger `publicado` só contra exclusão, porque o Actions precisa de push forçado nele.
- `pequena` Colocar o e-mail do site em `site/textos.js`, como contato de privacidade.

## Próximas

- `pequena` Passar a aba Atividades de `site/app.js` para `site/atividades.js`, sem mudar nada na tela. Libera os dois para trabalharem ao mesmo tempo.
- `pequena` Mostrar o caminho da conta em cada atividade: horas feitas, percentual, limite e quanto vale.
- `pequena` Avisar o que falta nas horas: modalidade vazia, atividade sem certificado e limite atingido.
- `pequena` `ferramentas/conferir.py` e `.github/`: `node --check` não vê erro de sintaxe em arquivo com `import`. O teste em `testes.mjs` já cobre; trocar ou tirar a etapa.
- `pequena` Montar para mim: filtro "não posso neste horário", por dia e período.
- `média` Anexar certificados (PDF e foto) guardados só no aparelho do aluno, com cópia para baixar. Nada vai para a VPS.
- `média` Importar o horário de 2027/1 quando a UEMG publicar os PDFs. Conferir com o PDF, célula por célula. O montador passa a conferir choque sozinho.

## Perguntar à coordenação

As perguntas sobre horas estão em [horas e certificados](ideias/horas-e-certificados.md), e as de faltas e notas em [organização do estudante](ideias/organizacao-do-estudante.md). A principal: são duas ou três modalidades obrigatórias?
