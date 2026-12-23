# Caminho até uma matéria e plano para imprimir

- Pessoa: Gabriel
- Situação: pronto
- Arquivos reservados: `site/`, `ferramentas/testes.mjs`, `docs/ROADMAP.md` e `docs/equipe/TAREFAS.md`

## O que mudou

Na aba "Próximo semestre":

- "Chegar em uma matéria": o aluno escolhe uma que está travada e vê o que cursar antes, em cada semestre, e o que pode esperar. Um botão põe as primeiras no plano. A janela da matéria leva para lá.
- A lista avisa quais matérias atrasam a formatura se ficarem para depois.
- "Imprimir ou salvar em PDF": uma folha com a situação, o plano, os avisos e o caminho até a formatura.

## Por quê

- "Montar para mim" já escolhe o semestre, mas não respondia "o que eu preciso fazer para chegar em tal matéria?".
- O caminho usa só pré-requisito e semestre em que a matéria abre. Choque e limite de créditos dos semestres seguintes ficaram de fora, e a tela diz isso: o horário futuro ainda não existe.
- O PDF sai da impressão do navegador, sem biblioteca nova.

## Como foi conferido

- `python ferramentas/conferir.py`, com quatro testes novos. Um deles confere o caminho de todas as matérias para seis situações de aluno.
- No navegador do computador, em 360 px no tema claro e em 1200 px no escuro: escolher a matéria, pôr no plano e ver a folha com o estilo de impressão.
- Não foi impresso em papel nem testado em celular de verdade.

## Próximo passo

- Importar 2027/1 quando a UEMG publicar e comparar uma sugestão com o PDF.
- Comparar os cenários "passei" e "não passei" lado a lado, como está no roadmap.
