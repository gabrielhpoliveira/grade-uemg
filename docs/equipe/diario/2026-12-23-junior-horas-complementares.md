# Horas complementares

- Pessoa: Junior
- Situação: pronto
- Arquivos reservados: `site/atividades.js`, `site/arquivos.js`, `site/logica.js`, `site/app.js`, `site/index.html`, `site/estilo.css`, `site/offline.js`, `site/servico.js`, `site/dados/atividades.json`, `site/textos.js`, `ferramentas/testes.mjs`, `docs/ROADMAP.md`, `docs/equipe/TAREFAS.md` e `docs/equipe/ideias/horas-e-certificados.md`

## O que mudou

- A aba Atividades virou Horas e saiu do `site/app.js` para o `site/atividades.js`.
- O quadro "O que falta" mostra horas, modalidade vazia ou cheia, as 30 h fora da UEMG, o que está sem certificado e o que foi feito antes de entrar no curso. Também sugere tipos com espaço.
- Cada atividade explica a conta: "20% de 200 h = 40 h, mas o limite desse tipo é 20 h".
- O registro abre em uma janela, com busca do tipo por palavra comum e o valor antes de salvar.
- Dá para anexar o certificado, dizer se foi fora da UEMG, contar a extensão nas duas contas e anotar as horas aceitas.
- Folha para levar à coordenação e ZIP com os certificados.
- O resumo de créditos não aparece mais em Horas e Arquivos.

## Por quê

- Com 150 h, mas nada em pesquisa, a barra ficava cheia e dava a entender que o aluno tinha terminado.
- As 30 h fora da UEMG são contadas depois do percentual, que é a leitura mais segura. Falta confirmar.
- A seção 7.5 do PPC fala em duas modalidades e a página 120 fala em três. A tela diz que há dúvida e manda perguntar.
- A seção 7.6 diz que as 405 h de extensão são obrigatórias para quem entrou a partir de 2020/1. Para quem entrou antes, a tela manda confirmar. As seções 7.5 e 7.6 foram lidas em um resumo do PDF, e não página por página.
- O dado antigo continua valendo: todos os campos novos são opcionais.

## Como foi conferido

- Testes novos em `ferramentas/testes.mjs` e `python ferramentas/conferir.py`.
- No Chromium, em 1280 e 360 px, claro e escuro: registrar, editar, remover, anexar, baixar o ZIP, imprimir e abrir dados antigos.
- Dois testes simulados de uso, no papel de um aluno que não conhecia o site. A nota foi de 7,8 para 8,3.
- Não foi conferido: celular de verdade, Safari, Firefox nem a coordenação.

## Próximo passo

- O PR do relatório e da planilha usa `rasc = {}` em `usarPlanilha`. Depois de juntar, trocar por `H.limparRascunho()`.
- A planilha dele não leva os campos novos (`fora`, `situacao`, `validadas`, `tambem` e `arquivos`): abrir uma planilha apagaria esses dados. Incluir as colunas ou manter o que já existe pelo nome da atividade.
- Perguntar à coordenação o que está em `docs/equipe/TAREFAS.md`.
