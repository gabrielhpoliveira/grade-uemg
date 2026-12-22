# Grade de Engenharia de Computação

Site para alunos da UEMG planejarem o curso: marque o que já fez e veja o que pode cursar, o que está travado e o que cada matéria libera.

**Acesse: [grade.gabrielhpo.duckdns.org](https://grade.gabrielhpo.duckdns.org)**

![Grade do curso com matérias feitas, em andamento, liberadas e travadas](docs/grade.png)

## O que dá para fazer

- **Grade:** marcar matérias como feitas ou cursando e ver na hora o que foi liberado. Ao abrir uma matéria, aparece a cadeia de pré-requisitos dela.
- **Próximo semestre:** montar um plano dentro do limite de créditos, com as matérias que mais destravam no topo.
- **Montar para mim:** receber um semestre sem choque para ficar em dia, pegar o máximo ou completar o que já escolheu.
- **Até a formatura:** escolher quando quer terminar e ver um caminho semestre a semestre.
- **Horário:** ver a semana com professor e sala, com aviso quando duas aulas batem.
- **Atividades:** registrar horas complementares e de extensão, com link do certificado, e ver quanto vale pela tabela do PPC.
- **Turno:** escolher manhã ou noite para ver primeiro as turmas certas.
- **Sem internet:** baixar um arquivo para o computador ou instalar no celular, e guardar uma cópia do progresso.

Não precisa de conta: sem ela, o que você marca fica só no seu aparelho. A conta (nome, e-mail e senha) é para quem quer abrir o mesmo progresso em vários aparelhos.

## Usar sem internet

Tudo começa no botão "Usar sem internet" do site.

- **Computador:** baixe `grade-uemg-sem-internet.html` e abra com dois cliques. Funciona em Windows, Linux e Mac, sem instalar nada. O arquivo é bloqueado para não se conectar a nada, e dá para conferir isso abrindo ele em um editor de texto.
- **Celular:** adicione o site à tela inicial e abra uma vez com internet.
- **Trocar de aparelho:** "Baixar cópia" gera um arquivo JSON, e "Abrir cópia" lê esse arquivo no outro aparelho.

## Como foi feito

- **Site:** HTML, CSS e JavaScript puro, sem framework e sem build.
- **Dados:** scripts em Python que geram o currículo a partir do PPC e leem os horários dos PDFs da universidade.
- **Contas:** Python e SQLite, sem dependências, em `servidor/contas.py`.
- **Testes:** `node:test` e `unittest`, cobrindo pré-requisitos, conflitos de horário e a consistência dos dados.
- **Hospedagem:** VPS própria com Caddy e HTTPS automático.

| Pasta | Conteúdo |
|---|---|
| `site/` | O site, pronto para publicar |
| `site/dados/` | Currículo, horários e tabela de atividades em JSON |
| `servidor/` | Serviço das contas |
| `ferramentas/` | Importação dos dados, testes, publicação e conferências |
| `docs/` | Roadmap, planos e diário da equipe |
| `vps/` | O que roda no servidor. Só o dono instala; mudar aqui não muda a VPS sozinho |

## Rodar no computador

```sh
python ferramentas/servir.py
```

Abra http://localhost:5178. Para rodar os testes e as conferências:

```sh
python ferramentas/conferir.py
```

## Documentação

| Onde | Para quê |
|---|---|
| [Roadmap](docs/ROADMAP.md) | O que está pronto, em andamento, planejado e em estudo |
| [Guia da equipe](CONTRIBUTING.md) | Ramos, PRs, testes e cuidados com os dados de quem usa |
| [Padrão de código](docs/padroes/codigo.md) | Nomes, estilo, segurança e testes |
| [Padrão de documentação](docs/padroes/documentacao.md) | Onde fica cada documento e como escrever |
| [Tarefas](docs/equipe/TAREFAS.md) | As próximas tarefas pequenas |
| [Dados](docs/dados.md) | Atualizar horário e currículo |
| [Operação](docs/operacao.md) | Publicação, contas e cópia de segurança |
| [Outros cursos](docs/outros-cursos.md) | Plano para atender toda a unidade de Divinópolis |

---

Projeto independente, sem vínculo oficial com a UEMG. Na matrícula, vale o que a coordenação confirmar.
