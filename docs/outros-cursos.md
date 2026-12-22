# Outros cursos da UEMG Divinópolis

Plano para o site atender os 17 cursos presenciais da unidade. A lista, com turnos e página oficial de cada um, está em `ferramentas/cursos.json`. Os cursos a distância ficam de fora por enquanto.

## O que cada curso precisa

1. **Currículo:** matérias, créditos, período e pré-requisitos, tirados do PPC, com a página citada.
2. **Horário:** os PDFs da [página de horários](https://www.uemg.br/ensino-divinopolis/horarios-de-aula), a cada semestre.
3. **Horas complementares e de extensão:** a tabela do PPC daquele curso. A de Engenharia de Computação não serve para os outros.

## Cuidados

- **Um curso pode ter mais de um PPC valendo.** Engenharia Civil, Psicologia e outros têm uma versão por ano de ingresso. O aluno precisa escolher a dele, então o currículo é por curso e PPC, não só por curso.
- **A página do curso mistura unidades.** O mesmo curso aparece com PPC de Passos, Frutal e outras. Confira se o arquivo é de Divinópolis.
- **Nada inventado.** Curso só aparece no site com o currículo completo e conferido. Se os créditos não fecharem com o total do PPC, ele não entra.
- **Quem já usa não perde nada.** A chave `grade-uemg-engcomp`, os links `#g=` e os números das matérias de Engenharia de Computação ficam como estão. Os outros cursos ganham chave própria.
- **Na conta,** o progresso precisa dizer de qual curso é. Conta antiga continua sendo de Engenharia de Computação.

## Etapas

Cada linha é um PR.

1. `média` Preparar o site para mais de um curso, sem mudar nada para quem usa hoje. Depende do ramo `gabriel/contas` na `main`.
2. `média` Fazer `gerar_curriculo.py` e `importar_horario.py` receberem o curso.
3. `média` Currículo de Engenharia de Produção. É o primeiro porque também é engenharia e tem manhã e noite, como o que já existe.
4. `pequena` Horário de Engenharia de Produção.
5. `média` Tela de escolha do curso e do PPC, no celular e no computador. Só aparece com dois cursos prontos.
6. Repetir 3 e 4 para cada curso, na ordem de `cursos.json`. A ordem muda se alunos de outro curso pedirem.

## Para os dois decidirem

O ramo `junior/ideias-horas-e-organizacao` sugere abrir outros cursos só depois que Engenharia de Computação estiver completa. O Gabriel quer começar já. As etapas 1 a 3 não atrapalham as ideias do Junior, mas a etapa 1 mexe em `site/app.js`, que só uma pessoa muda por vez: combinar antes.
