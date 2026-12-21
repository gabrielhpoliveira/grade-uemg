# Grade de Engenharia de Computação

Site para alunos da UEMG Divinópolis planejarem o curso: marque o que já fez e veja o que pode cursar, o que está travado e o que cada matéria libera.

**Acesse: [grade.gabrielhpo.duckdns.org](https://grade.gabrielhpo.duckdns.org)**

![Grade do curso com matérias feitas, em andamento, liberadas e travadas](docs/grade.png)

## O que dá para fazer

- **Grade:** marcar matérias como feitas ou cursando e ver na hora o que foi liberado. Ao abrir uma matéria, aparece a cadeia de pré-requisitos dela.
- **Próximo semestre:** montar um plano dentro do limite de créditos, com as matérias que mais destravam no topo.
- **Horário:** ver a semana com professor e sala, com aviso quando duas aulas batem.

Não tem login. O progresso fica salvo no navegador, e um link leva ele para outro aparelho.

## Como foi feito

- **Site:** HTML, CSS e JavaScript puro, sem framework e sem build.
- **Dados:** scripts em Python que geram o currículo a partir do PPC e leem os horários dos PDFs da universidade.
- **Testes:** `node:test`, cobrindo pré-requisitos, conflitos de horário e a consistência dos dados.
- **Hospedagem:** VPS própria com Caddy e HTTPS automático.

| Pasta | Conteúdo |
|---|---|
| `site/` | O site, pronto para publicar |
| `site/dados/` | Currículo e horários em JSON |
| `ferramentas/` | Importação dos dados, testes e publicação |

## Rodar no computador

```sh
python -m http.server 5178 --bind 127.0.0.1 --directory site
```

Abra http://localhost:5178. Para rodar os testes:

```sh
node --test ferramentas/testes.mjs
```

## Atualizar o horário do semestre

1. Baixe os PDFs matutino e noturno na [página de horários da UEMG](https://www.uemg.br/ensino-divinopolis/horarios-de-aula) e guarde em `fontes/` (pasta que não vai para o Git).
2. Instale a dependência com `pip install pymupdf` e rode `python ferramentas/importar_horario.py 2027/1 fontes/matutino.pdf fontes/noturno.pdf`.
3. Compare com o PDF. Células mescladas podem vir erradas; corrija em `ferramentas/correcoes-2027-1.json`, usando o de 2026-2 como modelo, e rode de novo.
4. Rode os testes e publique com `bash ferramentas/publicar.sh`.

Se o PPC mudar, edite a tabela em `ferramentas/gerar_curriculo.py` e rode o script. Ele confere se os créditos fecham com o total do PPC.

---

Projeto de aluno, sem vínculo oficial com a UEMG. Na matrícula, vale o que a coordenação confirmar.
