# Relatório do que falta e planilha

- Pessoa: Gabriel
- Situação: pronto
- Arquivos reservados: `site/app.js`, `site/planilha.js`, `site/relatorio.js`, `site/offline.js`, `site/servico.js`, `site/index.html`, `site/estilo.css`, `ferramentas/testes.mjs`, `README.md` e `docs/ROADMAP.md`

## O que mudou

- Opção "Relatório e planilha" no menu "Mais", com um relatório do que falta para formar, para imprimir ou salvar em PDF, e a planilha.
- A planilha tem as matérias, as atividades, um resumo e a lista de tipos. A situação e o tipo são escolhidos em um menu na célula.
- Ao abrir a planilha preenchida, o site mostra o que muda e as linhas com problema. Só depois o aluno confirma, e ainda dá para desfazer.
- Tudo funciona sem conta e no arquivo sem internet.
- Em 23/12/2026, o ramo recebeu o que já estava em `desenvolvimento`. Abrir a planilha não apaga mais o que só existe no site: certificado, situação, horas aceitas, dentro ou fora da UEMG e a segunda conta da extensão.
- O relatório usa a mesma previsão de formatura do topo da página.

## Por quê

- O aluno precisa levar a situação dele para a coordenação e preencher muita coisa de uma vez.
- `.xlsx` em vez de CSV: guarda várias abas, acentos, datas e menus, e abre sem escolher separador.
- `site/planilha.js` monta e lê o arquivo sem biblioteca, como pede o guia. O ZIP é o de `site/zip.js`, que já existia.
- A atividade da planilha é ligada à do site pelo nome. Com nomes repetidos, o tipo e a data desempatam. Se o aluno mudar o nome, o site avisa antes que a anotação será apagada. O arquivo do certificado continua na aba Arquivos.
- As colunas são achadas pelo título. A linha em que o código e o nome não combinam é recusada, porque ordenar uma coluna só trocaria as matérias.
- A planilha não leva o plano do próximo semestre nem as turmas. Para levar tudo, existe a cópia em "Usar sem internet".

## Como foi conferido

- Testes novos em `ferramentas/testes.mjs` e `python ferramentas/conferir.py`.
- Os testes de tela abaixo são de 22/12/2026, antes de juntar com `desenvolvimento`. Depois disso só rodaram os testes automáticos: falta ver no navegador o menu, a janela e o aviso de atividade renomeada.
- No LibreOffice: abrir, salvar de novo como .xlsx e ler no site, com o mesmo resultado.
- No navegador do computador, também em 360 px: conferir, usar, arquivo errado e nome de atividade com HTML dentro.
- No Edge: o arquivo sem internet, aberto do disco, leu a planilha.
- Não foi conferido no Excel, no Google Planilhas, no Safari, no Firefox nem em um celular de verdade.

## Próximo passo

- Abrir o site com `python ferramentas/servir.py`, em 1280 e 360 px: baixar a planilha com uma atividade que tem certificado, mudar algo e abrir de novo.
- Abrir e salvar a planilha no Excel e no Google Planilhas.
- A ligação com o Mural da Turma vem em outro PR, que também muda `site/app.js`.
