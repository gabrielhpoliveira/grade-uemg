# Relatório do que falta e planilha

- Pessoa: Gabriel
- Situação: pronto
- Arquivos reservados: `site/app.js`, `site/planilha.js`, `site/relatorio.js`, `site/offline.js`, `site/servico.js`, `site/index.html`, `site/estilo.css`, `ferramentas/testes.mjs`, `README.md` e `docs/ROADMAP.md`

## O que mudou

- Botão "Relatórios", com um relatório do que falta para formar, para imprimir ou salvar em PDF, e a planilha.
- A planilha tem as matérias, as atividades, um resumo e a lista de tipos. A situação e o tipo são escolhidos em um menu na célula.
- Ao abrir a planilha preenchida, o site mostra o que muda e as linhas com problema. Só depois o aluno confirma, e ainda dá para desfazer.
- Tudo funciona sem conta e no arquivo sem internet.

## Por quê

- O aluno precisa levar a situação dele para a coordenação e preencher muita coisa de uma vez.
- `.xlsx` em vez de CSV: guarda várias abas, acentos, datas e menus, e abre sem escolher separador.
- `site/planilha.js` monta e lê o arquivo sem biblioteca, como pede o guia.
- As colunas são achadas pelo título. A linha em que o código e o nome não combinam é recusada, porque ordenar uma coluna só trocaria as matérias.
- A planilha não leva o plano do próximo semestre nem as turmas. Para levar tudo, existe a cópia em "Usar sem internet".

## Como foi conferido

- Testes novos em `ferramentas/testes.mjs` e `python ferramentas/conferir.py`.
- No LibreOffice: abrir, salvar de novo como .xlsx e ler no site, com o mesmo resultado.
- No navegador do computador, também em 360 px: conferir, usar, arquivo errado e nome de atividade com HTML dentro.
- No Edge: o arquivo sem internet, aberto do disco, leu a planilha.
- Não foi conferido no Excel, no Google Planilhas, no Safari, no Firefox nem em um celular de verdade.

## Próximo passo

- Abrir e salvar a planilha no Excel e no Google Planilhas.
- A ligação com o Mural da Turma vem em outro PR, que também muda `site/app.js`.
