# Grade de Engenharia de Computação

Site para alunos da UEMG Divinópolis planejarem o curso. Você marca as matérias que já fez e vê quais pode cursar, quais estão travadas e o que cada uma libera.

**[Abrir o site](https://grade.gabrielhpo.duckdns.org)**

![Grade do curso com matérias feitas, em andamento, liberadas e travadas](docs/grade.png)

Para a matrícula, ele monta um semestre sem choque de horário ou completa o que você já escolheu, dentro do limite de créditos. Também estima um caminho até a formatura e soma as horas complementares e de extensão pela tabela do PPC.

A aba Arquivos guarda certificados, provas e trabalhos só no aparelho, com filtros e um ZIP para entregar ou levar para outro lugar.

Dá para usar sem conta: o progresso fica no seu navegador. A conta serve para abrir o mesmo progresso em outro aparelho. O botão "Usar sem internet" baixa o site em um arquivo para o computador e mostra como instalar no celular.

Em "Mais", "Relatório e planilha", você imprime o que falta para formar e baixa uma planilha com as matérias e atividades. Dá para preencher a planilha e abrir de novo no site.

Por enquanto só atende Engenharia de Computação. Os outros cursos de Divinópolis estão [no plano](docs/outros-cursos.md).

## Rodar no computador

Com Python 3.10 ou mais novo, sem instalar mais nada:

```sh
python ferramentas/servir.py
```

O site abre em http://localhost:5178. As contas criadas ali são de teste e ficam só no seu computador.

Para rodar os testes e as conferências, você também precisa de Node 20 e Git 2.38:

```sh
git fetch --prune
python ferramentas/conferir.py
```

## Como funciona

O site é HTML, CSS e JavaScript puro, sem etapa de build, e fica em `site/`. As contas usam Python e SQLite, em `servidor/contas.py`. Os scripts de `ferramentas/` geram o currículo a partir do PPC e leem os horários dos PDFs da UEMG.

## Ter a sua própria versão

Para usar no seu aparelho, o arquivo do botão "Usar sem internet" basta: não precisa de Python nem de conta.

Para mudar o código, copie o repositório e rode os comandos acima. O computador usa Python e SQLite, sem depender do site no ar.

Achou um horário ou pré-requisito errado? [Abra uma issue](https://github.com/grade-uemg/grade-uemg/issues) dizendo a matéria e onde está a informação certa.

## Documentação

| Página | Assunto |
|---|---|
| [Guia da equipe](CONTRIBUTING.md) | Ramos, PRs e cuidados com os dados de quem usa |
| [Roadmap](docs/ROADMAP.md) | O que está pronto e o que vem depois |
| [Tarefas](docs/equipe/TAREFAS.md) | O que dá para pegar agora |
| [Dados](docs/dados.md) | Atualizar o horário e o currículo |
| [Operação](docs/operacao.md) | Publicação, contas e cópia de segurança |
| [Outros cursos](docs/outros-cursos.md) | Plano para atender toda a unidade |
| [Padrão de código](docs/padroes/codigo.md) | Nomes, estilo, segurança e testes |
| [Padrão de documentação](docs/padroes/documentacao.md) | Onde fica cada documento e como escrever |

---

Projeto independente, sem vínculo oficial com a UEMG. Na matrícula, vale o que a coordenação confirmar.
