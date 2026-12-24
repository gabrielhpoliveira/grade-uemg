# Roadmap

Situação em 22/12/2026. Objetivo: o aluno da UEMG saber o que já cursou, o que pode cursar, quantas horas faltam e como se reorganizar quando fica com dependência.

O projeto avança por etapas pequenas, uma por PR. As etapas não têm data: a ordem é o compromisso. As tarefas prontas para pegar estão em [TAREFAS.md](equipe/TAREFAS.md).

[Pronto](#pronto) · [Em andamento](#em-andamento) · [Planejado](#planejado) · [Decisões](#decisões-em-aberto) · [Possíveis adições](#possíveis-adições) · [Fora do plano](#fora-do-plano)

## Pronto

| Área | O que o aluno já consegue fazer |
|---|---|
| Grade | Marcar matérias como feitas ou cursando e ver o que está liberado e o que está travado |
| Pré-requisitos | Abrir uma matéria e ver tudo que ela pede e tudo que ela libera |
| Próximo semestre | Montar um plano dentro do limite de créditos, com as que mais destravam primeiro |
| Montar o semestre | Receber um plano sem choque para ficar em dia, pegar o máximo ou completar o que já marcou |
| Até a formatura | Escolher o prazo e ver um caminho semestre a semestre, com a menor carga encontrada |
| Chegar em uma matéria | Escolher uma que está travada e ver o que cursar antes, em que semestre e o que pode esperar |
| Imprimir | Levar o plano, os avisos e o caminho em uma folha ou PDF |
| Relatório | Imprimir ou salvar em PDF o que falta para formar: matérias, horas e atividades |
| Planilha | Baixar um .xlsx, preencher fora do site e abrir de novo, conferindo antes o que muda |
| Dependência | Desmarcar as que não vai passar e ver o que trava e o que ainda dá para cursar, e comparar a formatura se passar ou repetir |
| Previsão | Ver o mínimo de semestres que faltam |
| Horário | Ver 2026/2 com professor e sala, com aviso de choque |
| Horas | Registrar horas complementares e de extensão com o certificado, ver a conta de cada uma, o que falta e onde ainda cabe, e levar uma folha para a coordenação |
| Conta | Guardar o progresso e abrir em outro aparelho, ou usar sem conta. A senha nova por e-mail está pronta e falta ligar na VPS |
| Privacidade | Ler o que o site guarda e os termos, baixar os próprios dados e apagar a conta |
| Arquivos | Guardar certificados, provas e trabalhos só no aparelho, classificar, filtrar por data e matéria, imprimir a lista e levar tudo em um ZIP |
| Sem internet | Usar em um arquivo no computador ou instalado no celular, com cópia do progresso em JSON |

Por trás: ramos organizados, padrões de código e de documentação, testes automáticos, publicação pelo GitHub e cópia de segurança diária das contas.

## Em andamento

| O quê | Situação |
|---|---|
| Horas e certificados | Quase tudo pronto. Falta a ficha oficial preenchida |
| Organização do estudante | Ideia escrita. Falta programar |
| Outros cursos | Lista dos 17 cursos e plano prontos. Falta preparar o site e ler os PPCs |

## Planejado

### Etapa 1. Base para trabalhar em dupla

- [ ] `pequena` Proteger `main` e `desenvolvimento` no GitHub
- [x] `pequena` Confirmar a cópia de segurança na VPS
- [x] `pequena` Separar a aba Atividades em um arquivo próprio

Pronta quando os dois conseguem mexer em abas diferentes sem conflito e o login pode ser divulgado.

### Etapa 2. Horas complementares completas

Detalhes em [horas e certificados](equipe/ideias/horas-e-certificados.md).

- [x] `pequena` Mostrar o caminho da conta em cada atividade
- [x] `pequena` Avisar o que falta: modalidade vazia, sem certificado, limite atingido
- [x] `média` Marcar dentro ou fora da UEMG, com a barra das 30 h
- [x] `média` Situação de cada atividade e horas validadas pela coordenação
- [x] `média` Usar a mesma atividade também na extensão do curso
- [x] `pequena` Semestre de entrada e aviso de atividade anterior ao curso
- [ ] `média` Ficha preenchida para imprimir
- [x] `pequena` Simulador e sugestão de tipos com espaço
- [x] `média` Anexar o certificado só no aparelho do aluno, sem enviar para a VPS
- [x] `média` Baixar todos os certificados em um arquivo

Pronta quando um aluno com 150 h, mas com uma exigência em aberto, vê que ainda não terminou e o que falta.

### Etapa 3. Dependências sem prejuízo

O site mostra o que trava, sugere um semestre que não empurra a formatura e explica cada matéria do plano.

- [x] `pequena` Explicar cada sugestão: "entra no lugar de Cálculo III, que ficou travada"
- [x] `média` Comparar dois cenários, "passei" e "não passei", com a previsão de formatura de cada um

Pronta quando quem ficou com dependência em Cálculo II recebe um semestre montado, sem choque, e sabe quanto isso atrasa o curso.

### Etapa 4. Dia a dia do aluno

Detalhes em [organização do estudante](equipe/ideias/organizacao-do-estudante.md).

- [ ] `pequena` Faltas: quantas aulas ainda dá para perder
- [ ] `pequena` Notas: quanto falta para passar
- [ ] `média` Provas e trabalhos
- [ ] `pequena` Levar aulas e provas para o calendário do celular
- [ ] `média` Página "Hoje"
- [ ] `média` Caminho até a formatura: matérias, horas, estágio e TCC em uma tela

### Etapa 5. Outros cursos

Detalhes em [outros cursos](outros-cursos.md).

- [ ] `média` Preparar o site para mais de um curso, sem mudar nada para quem já usa
- [ ] `média` Fazer os scripts de importação receberem o curso
- [ ] `média` Currículo de Engenharia de Produção
- [ ] `pequena` Horário de Engenharia de Produção
- [ ] `média` Tela de escolha do curso e do PPC
- [ ] Repetir para os outros 15 cursos

### Todo semestre

- [ ] Importar o horário novo e conferir com o PDF. O próximo é 2027/1
- [ ] Conferir se o PPC mudou

## Decisões em aberto

| Decisão | Quem | O que depende dela |
|---|---|---|
| Outros cursos começam já ou depois de Engenharia de Computação ficar completa? O Gabriel prefere já; a ideia do Junior era depois | Os dois | A ordem das etapas 2 a 5. A ordem acima é uma proposta |
| `ferramentas/publicar.sh` envia direto para a `main` e deixa de funcionar com a proteção. Remover ou mudar para só acompanhar a publicação? | Gabriel | Proteção da `main` |
| As 405 h de extensão valem para quem entrou antes de 2020? A seção 7.6 do PPC diz que não | Coordenação | Avisos do que falta |
| São duas ou três modalidades obrigatórias nas complementares? | Coordenação | Avisos do que falta |
| Como o exame especial entra na nota final? | Coordenação | Notas |

## Possíveis adições

Sugestões, sem compromisso. Uma ideia sobe para "Planejado" quando os dois concordam.

| Ideia | Por que ajudaria | Tamanho |
|---|---|---|
| Alerta de matéria que só abre uma vez por ano | Reprovar nela custa um ano, e o aluno costuma descobrir tarde | `pequena` |
| Filtro "não posso neste horário" | Quem trabalha ou depende de ônibus monta só o que consegue frequentar | `média` |
| Equivalência entre matérias de cursos diferentes | Mais opções para quem tem dependência. Precisa de fonte oficial | `grande` |
| Aviso quando sair o horário novo | O aluno volta ao site na hora de planejar | `média` |
| Botão "achei um erro nos dados" | Os alunos ajudam a corrigir sala, professor e pré-requisito | `pequena` |
| Página de estágio e TCC | Prazos, documentos e etapas do PPC em um lugar só | `média` |
| Revisão de acessibilidade | Uso com leitor de tela, teclado e contraste alto | `média` |
| Testes de tela no navegador | Pegam erro que os testes de regra não veem, como um botão que parou de funcionar | `média` |

Também estão anotados, nas ideias de organização: links do curso, mural de oportunidades de horas e imagem da grade para compartilhar.

## Fora do plano

Avaliação de professores, banco de provas antigas, chat ou fórum e busca de notas com a senha do aluno. Os motivos estão em [organização do estudante](equipe/ideias/organizacao-do-estudante.md#melhor-não-fazer).
