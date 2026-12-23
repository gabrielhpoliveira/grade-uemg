# Arquivos do aluno no aparelho

- Pessoa: Gabriel
- Situação: pronto
- Arquivos reservados: `site/arquivos.js`, `site/zip.js`, `site/app.js`, `site/index.html`, `site/estilo.css`, `site/offline.js`, `site/servico.js`, `site/textos.js`, `ferramentas/testes.mjs`, `docs/ROADMAP.md`, `docs/equipe/TAREFAS.md` e `README.md`

## O que mudou

- Aba Arquivos: guardar vários arquivos de uma vez, com classificação, matéria, data e observação.
- Filtro por texto, classificação, matéria e intervalo de datas. As ações valem para os marcados ou, sem marcar nada, para a lista filtrada.
- O ZIP sai com uma pasta por classificação, a data no nome e uma lista que abre no Excel. O mesmo ZIP abre de volta em outro aparelho.
- Também dá para compartilhar pelo celular, imprimir a lista, mudar vários de uma vez e desfazer.
- No celular, as abas quebram em duas linhas para a nova não ficar escondida.

## Por quê

- O Gabriel não quer arquivo de aluno na VPS. Tudo fica no IndexedDB do navegador, fora do progresso e da conta.
- O `localStorage` foi descartado, porque só cabem cerca de 5 MB.
- `site/zip.js` é próprio porque o projeto não usa dependência. Ele guarda sem comprimir, já que PDF e foto já são comprimidos.
- Só PDF e imagem abrem no navegador. HTML e SVG podem ter código dentro, então só dá para baixar.
- O arquivo baixado para o computador e o site guardam separado: o ZIP leva de um para o outro.

## Como foi conferido

- Testes novos em `ferramentas/testes.mjs`: filtros, limpeza do que vem de fora, nomes, lista e ZIP com defeito.
- No navegador do computador e em 360 px, no tema escuro: guardar, classificar em lote, filtrar por data, baixar, apagar, desfazer, abrir o ZIP e recarregar.
- No Edge, com o arquivo sem internet aberto direto do disco: guardou, reabriu e mostrou PDF e foto.
- Não foi conferido: celular de verdade, Safari, Firefox, o botão Compartilhar, o tema claro e muitos arquivos grandes.

## Próximo passo

- Testar em um Android e em um iPhone, principalmente Compartilhar.
- Ligar o arquivo à atividade dele, como está em `docs/equipe/TAREFAS.md`.
