# Dados do site

De onde saem os dados e como atualizar. Nada é inventado: tudo vem do PPC ou dos PDFs da UEMG.

| Arquivo em `site/dados/` | Conteúdo | Como muda |
|---|---|---|
| `curriculo.json` | Matérias, créditos e pré-requisitos | Gerado por `ferramentas/gerar_curriculo.py`. Não edite à mão: os testes comparam os dois |
| `horario-AAAA-N.json` | Turmas, professores e salas do semestre | Gerado por `ferramentas/importar_horario.py` |
| `semestres.json` | Semestres com horário no site | Conferir depois de importar |
| `atividades.json` | Tabela de horas complementares e de extensão | À mão, citando a página do PPC no PR |

## Atualizar o horário do semestre

1. Baixe os PDFs matutino e noturno na [página de horários da UEMG](https://www.uemg.br/ensino-divinopolis/horarios-de-aula) e guarde em `fontes/` (pasta que não vai para o Git).
2. Instale a dependência com `pip install pymupdf` e rode `python ferramentas/importar_horario.py 2027/1 fontes/matutino.pdf fontes/noturno.pdf`.
3. Compare com o PDF. Células mescladas podem vir erradas; corrija em `ferramentas/correcoes-2027-1.json`, usando o de 2026-2 como modelo, e rode de novo.
4. Rode os testes e abra um PR, como explica o [guia da equipe](../CONTRIBUTING.md).

## Mudar o currículo

Se o PPC mudar, edite a tabela em `ferramentas/gerar_curriculo.py` e rode o script. Ele confere se os créditos fecham com o total do PPC.
