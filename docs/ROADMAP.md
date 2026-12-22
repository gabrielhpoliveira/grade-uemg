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
| Dependência | Desmarcar as que não vai passar e ver o que trava e o que ainda dá para cursar |
| Previsão | Ver o mínimo de semestres que faltam |
| Horário | Ver 2026/2 com professor e sala, com aviso de choque |
| Atividades | Registrar horas complementares e de extensão, com link do certificado e cálculo pelo PPC |
| Conta | Guardar o progresso e abrir em outro aparelho, ou usar sem conta |

Por trás: ramos organizados, testes automáticos, publicação pelo GitHub e cópia de segurança diária das contas. A cópia está programada, mas falta confirmar que roda na VPS.

## Em andamento

| O quê | Situação |
|---|---|
| Padrões do projeto | Padrão de código e de documentação, com verificação em cada PR, no ramo `junior/padroes-do-projeto` |
| Horas e certificados | Ideia escrita e conferida com o PPC. Falta programar |
| Organização do estudante | Ideia escrita. Falta programar |
| Outros cursos | Lista dos 17 cursos e plano prontos. Falta preparar o site e ler os PPCs |

## Planejado

### Etapa 1. Base para trabalhar em dupla

- [ ] `pequena` Proteger `main` e `desenvolvimento` no GitHub
- [ ] `pequena` Confirmar a cópia de segurança na VPS
- [ ] `pequena` Separar a aba Atividades em um arquivo próprio
- [ ] `pequena` Levar a regra dos estágios para os dados do currículo

Pronta quando os dois conseguem mexer em abas diferentes sem conflito e o login pode ser divulgado.

### Etapa 2. Horas complementares completas

Detalhes em [horas e certificados](equipe/ideias/horas-e-certificados.md).

- [ ] `pequena` Mostrar o caminho da conta em cada atividade
- [ ] `pequena` Avisar o que falta: modalidade vazia, sem certificado, limite atingido
- [ ] `média` Marcar dentro ou fora da UEMG, com a barra das 30 h
- [ ] `média` Situação de cada atividade e horas validadas pela coordenação
- [ ] `média` Usar a mesma atividade também na extensão do curso
- [ ] `pequena` Semestre de entrada e aviso de atividade anterior ao curso
- [ ] `média` Ficha preenchida para imprimir
- [ ] `pequena` Simulador e sugestão de tipos com espaço
- [ ] `grande` Anexar o certificado na conta, se os dois concordarem
- [ ] `média` Baixar todos os certificados em um arquivo

Pronta quando um aluno com 150 h, mas com uma exigência em aberto, vê que ainda não terminou e o que falta.

### Etapa 3. Dependências sem prejuízo

O site já mostra o que trava e o que está liberado. Falta sugerir o que fazer com isso.

- [ ] `média` Sugerir um plano para o próximo semestre: matérias liberadas, sem choque de horário, dentro dos créditos e com as que mais destravam primeiro
- [ ] `pequena` Explicar cada sugestão: "entra no lugar de Cálculo III, que ficou travada"
- [ ] `média` Comparar dois cenários, "passei" e "não passei", com a previsão de formatura de cada um
- [ ] `grande` Planejar vários semestres até a formatura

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
| O certificado pode ficar guardado na VPS? | Gabriel | Anexo de certificados |
| `ferramentas/publicar.sh` envia direto para a `main` e deixa de funcionar com a proteção. Remover ou mudar para só acompanhar a publicação? | Gabriel | Proteção da `main` |
| São duas ou três modalidades obrigatórias nas complementares? | Coordenação | Avisos do que falta |
| Como o exame especial entra na nota final? | Coordenação | Notas |

## Possíveis adições

Sugestões, sem compromisso. Uma ideia sobe para "Planejado" quando os dois concordam.

| Ideia | Por que ajudaria | Tamanho |
|---|---|---|
| Alerta de matéria que só abre uma vez por ano | Reprovar nela custa um ano, e o aluno costuma descobrir tarde | `pequena` |
| Filtro "não posso neste horário" | Quem trabalha ou depende de ônibus monta só o que consegue frequentar | `média` |
| Imprimir ou salvar o plano em PDF | Levar pronto para a matrícula ou para a conversa com a coordenação | `pequena` |
| Funcionar sem internet, instalado no celular | Ver sala e horário no campus com sinal ruim | `média` |
| Equivalência entre matérias de cursos diferentes | Mais opções para quem tem dependência. Precisa de fonte oficial | `grande` |
| Aviso quando sair o horário novo | O aluno volta ao site na hora de planejar | `média` |
| Baixar e importar todos os próprios dados | Segurança para quem usa sem conta | `pequena` |
| Botão "achei um erro nos dados" | Os alunos ajudam a corrigir sala, professor e pré-requisito | `pequena` |
| Página de estágio e TCC | Prazos, documentos e etapas do PPC em um lugar só | `média` |
| Revisão de acessibilidade | Uso com leitor de tela, teclado e contraste alto | `média` |
| Testes de tela no navegador | Pegam erro que os testes de regra não veem, como um botão que parou de funcionar | `média` |

Também estão anotados, nas ideias de organização: links do curso, mural de oportunidades de horas e imagem da grade para compartilhar.

## Fora do plano

Avaliação de professores, banco de provas antigas, chat ou fórum e busca de notas com a senha do aluno. Os motivos estão em [organização do estudante](equipe/ideias/organizacao-do-estudante.md#melhor-não-fazer).
