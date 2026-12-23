# Padrão de código

Como escrever código neste projeto, para um arquivo do Junior e um do Gabriel parecerem do mesmo autor. Vale para arquivo novo e para o trecho que você mudar.

As regras marcadas com **[confere]** são verificadas pelo GitHub em cada PR e bloqueiam a junção. As outras são conferidas por quem revisa. Para rodar tudo no computador: `python ferramentas/conferir.py`.

## Antes de escrever

1. Procure se já existe uma função que faz isso, em `site/logica.js`, `site/conta.js`, `site/app.js` ou `servidor/contas.py`. Use a que existe.
2. Leia o arquivo que vai mudar e siga o jeito dele.
3. Mude só o que a tarefa pede. Não reorganize nem reformate código que já funciona no mesmo PR.

## Onde colocar

| O que é | Onde fica |
|---|---|
| Regra ou conta da grade, sem tela | `site/logica.js`, com teste em `ferramentas/testes.mjs` |
| Tela e cliques | `site/app.js`. Aba nova ganha arquivo próprio, como `site/atividades.js` |
| Login e envio do progresso | `site/conta.js` |
| Cores, espaços e layout | `site/estilo.css` |
| Contas no servidor | `servidor/contas.py`, com teste em `ferramentas/testar_contas.py` |
| Dado da UEMG | `site/dados/`, gerado como explica [dados](../dados.md) |
| Script da equipe | `ferramentas/`: `conferir_*.py` confere, `gerar_*.py` e `importar_*.py` criam dados, `testar_*.py` testa |

## Regras para todo arquivo

- **[confere]** UTF-8 sem BOM, fim de linha LF, espaços em vez de tabulação, nada sobrando no fim da linha e uma única quebra no fim do arquivo. O `.editorconfig` já ajusta o editor.
- **[confere]** Nome em minúsculas, sem acento nem espaço. Palavras separadas por hífen (`outros-cursos.md`), menos em Python, que usa sublinhado (`conferir_ramos.py`).
- **[confere]** Linha de código com até 120 letras. Arquivos antigos têm linhas maiores: o total de cada um não pode crescer. Se você criar uma linha longa neles, quebre uma.
- **[confere]** Sem dependência nova, nem em Python nem em JavaScript. Se for mesmo necessária, mude esta regra antes, em um PR só para isso.
- Nomes de variáveis, funções, campos e arquivos em português. Termo técnico sem tradução comum fica como é: `token`, `hash`, `link`.

## Nomes

| O que é | Formato | Exemplo do projeto |
|---|---|---|
| Função em JavaScript | camelCase, começa com verbo quando faz algo | `limparAtividade`, `pintarGrade` |
| Função em Python | minúsculas com sublinhado | `ler_email`, `nova_sessao` |
| Constante de configuração | maiúsculas com sublinhado | `MAX_ATIVIDADES`, `LIMITE` |
| Classe em Python | inicial maiúscula | `Freio`, `Pedido` |
| Classe em CSS | minúsculas com hífen | `com-detalhe` |
| Função que desenha uma aba | `pintar` e o nome da aba | `pintarHorario` |

Nome de uma letra só em função curta ou laço, quando o sentido está na mesma linha.

## Comentários

- **[confere]** Comentário de JavaScript e de Python sem acento. É o costume do código desde o começo. Texto que o aluno lê tem acento sempre.
- Explique o motivo, e não o que a linha faz.
- Frase curta, sem ponto no fim quando for uma só, na linha de cima ou no fim da linha.
- Arquivo com muitas partes usa divisória: `// ---------- atividades ----------` ou `# ---------- senha ----------`.
- Todo script em `ferramentas/` começa com uma docstring que diz para que serve e como rodar.
- Nada de código comentado nem de "TODO": o que falta vai para as [tarefas](../equipe/TAREFAS.md).

```js
// Bom: diz o motivo
$('#toast').hidden = true; // um "Desfazer" antigo apagaria o que veio depois

// Ruim: repete o codigo
$('#toast').hidden = true; // esconde o toast
```

## JavaScript

- **[confere]** `const`, ou `let` quando o valor muda. Nunca `var`.
- **[confere]** `===` e `!==`. A exceção é `== null`, que cobre `null` e `undefined`.
- **[confere]** Aspas simples. Use crase para montar texto com variável e aspas duplas só quando o texto tem aspas simples.
- **[confere]** Sem `console.log`, `debugger`, `alert`, `eval` ou `document.write`. `console.error` pode, em erro de verdade.
- **[confere]** Sem `onclick` no HTML e sem arquivo de outro site: o servidor bloqueia os dois.
- Dois espaços de recuo, ponto e vírgula no fim e vírgula só entre itens.
- Módulos com `import` e `export`. `site/logica.js` não acessa a página, a rede nem o armazenamento do navegador.
- Clique passa por `data-acao` e pela tabela de ações no fim de `site/app.js`. Não crie um ouvinte por botão.
- Mudança no progresso passa por `mudar(...)`, que salva, redesenha e oferece "Desfazer".

**Segurança:** todo texto que vem do aluno, da conta ou de um link passa por `esc(...)` antes de entrar no HTML. Link informado pelo aluno passa por `linkSeguro(...)`.

```js
// Bom
lista.innerHTML = as.map(a => `<li>${esc(a.nome)}</li>`).join('');

// Ruim: o nome pode ter HTML dentro
lista.innerHTML = as.map(a => `<li>${a.nome}</li>`).join('');
```

## Python

- **[confere]** Só a biblioteca padrão. A exceção é `pymupdf`, em `importar_horario.py`.
- **[confere]** Aspas duplas. Aspas simples só quando o texto tem aspas duplas ou dentro de uma f-string.
- **[confere]** `except` sempre diz qual erro espera. Sem `import *`.
- **[confere]** `encoding="utf-8"` em `read_text` e `write_text`. Use também em `open` de texto: no Windows o padrão é outro.
- Quatro espaços de recuo e duas linhas em branco entre funções de primeiro nível.
- Script tem `main()` e `if __name__ == "__main__":`. Sai com 1 quando falha.
- SQL sempre com `?` no lugar do valor. Nunca monte a consulta com o texto do aluno.
- Erro para o aluno usa `Erro(status, "mensagem")`, com frase que diz o que fazer.

## CSS e HTML

- **[confere]** Cor nova é variável no `:root`, no tema claro e no escuro. No resto do arquivo, use `var(--nome)`.
- **[confere]** `<script>` só com `src`, para um arquivo do próprio site.
- Uma regra por linha, sem espaço em volta de `{`, `:` e `;`, como no arquivo atual.
- Não use `!important` nem `id` como seletor para estilo.
- Botão é `<button>` e link é `<a>`. Campo tem `<label>`. Ícone ou botão sem texto tem `aria-label`.
- Confira em tela de celular (360 px), nos dois temas e só com o teclado.

## Bash e workflows

- **[confere]** Script começa com `#!/usr/bin/env bash` e usa `set -euo pipefail`.
- **[confere]** Workflow declara `permissions`, cada job tem `timeout-minutes` e cada action tem versão fixa, como `@v4`.
- Valor que vem do PR entra no comando por `env`, e nunca com `${{ }}` dentro do `run`.

## Textos que o aluno lê

- Português simples, frase curta, com acento e pontuação.
- Fale com "você". Diga o que aconteceu e o que fazer: "Confira a internet e tente de novo."
- Botão com verbo: "Registrar", "Copiar meu link".
- Use sempre as mesmas palavras: matéria (e não disciplina), feita, cursando, liberada, travada, semestre, período, horas complementares, extensão.

## Testes

- Regra nova em `site/logica.js` ou rota nova em `servidor/contas.py` entra com teste no mesmo PR.
- Correção de erro entra com um teste que falhava antes da correção.
- O nome diz o comportamento: `dois pre-requisitos exigem os dois`, `test_link_vale_uma_vez`.
- Teste não usa internet nem o banco de verdade.
- Nunca apague nem afrouxe um teste para o PR passar. Se a regra mudou, explique no PR.

## Dados de quem já usa

A chave `grade-uemg-engcomp`, o link `#g=` e os números das matérias não mudam. Campo novo no progresso é opcional e passa por `limpar(...)`, que aceita o dado antigo. Os detalhes estão no [guia da equipe](../../CONTRIBUTING.md#cuidados-do-projeto).

## Quando a regra atrapalhar

Não contorne a verificação. Mude a regra em um PR só para isso, com este arquivo e `ferramentas/conferir_estilo.py` juntos.
