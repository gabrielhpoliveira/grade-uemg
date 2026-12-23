# Padrão de documentação

Como escrever e onde guardar cada documento, para as páginas terem sempre a mesma cara.

As regras marcadas com **[confere]** são verificadas pelo GitHub em cada PR e bloqueiam a junção.

## Onde colocar

| O que é | Onde fica | Modelo |
|---|---|---|
| Apresentação do projeto | `README.md` | Curto: o que é, como rodar e links |
| Regras de trabalho | `CONTRIBUTING.md` | Passos na ordem em que acontecem |
| Padrões | `docs/padroes/` | Esta página |
| Visão geral e ordem das etapas | `docs/ROADMAP.md` | Seções que já existem |
| Próximas tarefas | `docs/equipe/TAREFAS.md` | Uma linha por tarefa |
| Ideia que ainda não foi feita | `docs/equipe/ideias/tema.md` | [Modelo de ideia](../equipe/ideias/_modelo.md) |
| O que aconteceu em uma sessão | `docs/equipe/diario/` | [Modelo de diário](../equipe/diario/_modelo.md) |
| Como algo funciona ou se opera | `docs/tema.md` | Modelo de página, abaixo |

Antes de criar uma página, veja se o assunto cabe em uma que existe. Cada informação fica em um lugar só: nos outros, use link. Página nova em `docs/` entra na tabela do README.

## Modelo de página

```md
# Nome do assunto

Uma ou duas frases: o que a página explica e para quem.

## Primeira parte

Texto, tabela ou passos numerados.

## Outra parte

Cada parte responde a uma pergunta de quem lê.
```

## Formato

- **[confere]** Um único título de nível 1, na primeira linha. Depois, `##` e `###`, sem pular nível.
- **[confere]** Título sem ponto nem dois-pontos no fim, com uma linha em branco antes e outra depois.
- **[confere]** Lista com hífen. Passos em ordem usam número.
- **[confere]** Bloco de código com a linguagem: `sh`, `js`, `py`, `json` ou `md`. Use `text` para o que não é código.
- **[confere]** Link para outra página do projeto é relativo e precisa existir, inclusive o título depois do `#`.
- **[confere]** Sem emoji e sem travessão.
- Só a primeira palavra do título e os nomes próprios com maiúscula.
- Nome de arquivo, comando, ramo e campo entre crases.
- Um parágrafo por linha, sem quebrar a frase no meio. Tabela para comparar, lista para itens soltos e texto para explicar.
- Imagem fica em `docs/`, com descrição do que aparece nela.

## Texto

- Português simples, com acento. Frase curta, na ordem direta.
- Comece pelo que a pessoa precisa saber ou fazer. O motivo vem depois.
- Passo começa com verbo no imperativo: "Rode", "Abra", "Confira".
- Datas em texto como 22/12/2026. Em nome de arquivo, 2026-12-22.
- Regra ou número da UEMG traz a fonte: página do PPC ou endereço do PDF.
- Diga o que não foi conferido. Não escreva como certo o que é suposição.
- Não cite ferramentas de escrita nem de código. O autor é a pessoa.
- Nada de senha, contato, dado de aluno ou assunto pessoal: o repositório é público.

## Diário

Um arquivo por sessão, criado antes de mexer no código. Ele é a reserva dos arquivos.

- **[confere]** Nome: `AAAA-MM-DD-pessoa-tema.md`, com `junior` ou `gabriel`.
- **[confere]** Começa com `Pessoa`, `Situação` e `Arquivos reservados`. A situação é `em andamento`, `pausado` ou `pronto`, e pode ter um complemento depois da vírgula.
- **[confere]** Tem as seções "O que mudou", "Por quê", "Como foi conferido" e "Próximo passo", nesta ordem.
- Depois que o PR é juntado, o diário não muda mais. Assunto novo vai em outro.

## Ideias, tarefas e roadmap

- **[confere]** Ideia começa com `# Ideia: ` e tem uma linha `Situação: `.
- **[confere]** Tarefa começa com o tamanho: `pequena` (uma sessão), `média` (duas ou três) ou `grande` (mais que isso, e deve ser dividida).
- Tarefa diz o que muda e onde: "`pequena` `site/app.js`: mostrar o limite de cada tipo".
- Quando algo fica pronto, no mesmo PR: saia de `TAREFAS.md`, marque no roadmap e explique no diário.

## Commits

- **[confere]** Título com até 72 letras, sem ponto no fim, começando com verbo na terceira pessoa: "Adiciona", "Corrige", "Ajusta", "Remove".
- **[confere]** Sem linha de coautoria e sem assinatura automática.
- **[confere]** Se tiver explicação, deixe uma linha em branco depois do título.
- Um commit por mudança que faz sentido sozinha.

```text
Corrige a soma das horas de extensão

O limite do tipo era aplicado antes do percentual.
```

O título do PR segue a mesma regra. A descrição usa o modelo que o GitHub já abre.
