# Grade de Engenharia de Computação

Site para alunos da UEMG Divinópolis planejarem o curso: marque o que já fez e veja o que pode cursar, o que está travado e o que cada matéria libera.

**Acesse: [grade.gabrielhpo.duckdns.org](https://grade.gabrielhpo.duckdns.org)**

![Grade do curso com matérias feitas, em andamento, liberadas e travadas](docs/grade.png)

## O que dá para fazer

- **Grade:** marcar matérias como feitas ou cursando e ver na hora o que foi liberado. Ao abrir uma matéria, aparece a cadeia de pré-requisitos dela.
- **Próximo semestre:** montar um plano dentro do limite de créditos, com as matérias que mais destravam no topo.
- **Horário:** ver a semana com professor e sala, com aviso quando duas aulas batem.

- **Atividades:** registrar horas complementares e de extensão, com link do certificado, e ver quanto vale pela tabela do PPC.
- **Turno:** escolher manhã ou noite para ver primeiro as turmas certas.

A conta (nome, e-mail e senha) guarda o progresso e abre em qualquer aparelho. Sem conta, ele fica só no navegador.

## Como foi feito

- **Site:** HTML, CSS e JavaScript puro, sem framework e sem build.
- **Dados:** scripts em Python que geram o currículo a partir do PPC e leem os horários dos PDFs da universidade.
- **Contas:** Python e SQLite, sem dependências, em `servidor/contas.py`.
- **Testes:** `node:test` e `unittest`, cobrindo pré-requisitos, conflitos de horário e a consistência dos dados.
- **Hospedagem:** VPS própria com Caddy e HTTPS automático.

| Pasta | Conteúdo |
|---|---|
| `site/` | O site, pronto para publicar |
| `site/dados/` | Currículo e horários em JSON |
| `ferramentas/` | Importação dos dados, testes e publicação |
| `vps/` | O que roda no servidor. Só o dono instala; mudar aqui não muda a VPS sozinho |

## Rodar no computador

```sh
python ferramentas/servir.py
```

Abra http://localhost:5178. Para rodar os testes:

```sh
node --test ferramentas/testes.mjs
python ferramentas/testar_contas.py
```

## Mudar o site

Tudo que entra na `main` vai para o ar sozinho, em cerca de 2 minutos:

1. Edite pelo próprio GitHub (abra o arquivo e clique no lápis) ou no seu computador, com commit e push.
2. O GitHub roda os testes. Se algum falhar, o site continua como estava, e o erro aparece na aba **Actions**.
3. Se passarem, a VPS busca a versão nova. O commit que está no ar aparece em [versao.txt](https://grade.gabrielhpo.duckdns.org/versao.txt).

Só o conteúdo de `site/` é publicado. Para voltar atrás, reverta o commit. Antes de editar no computador, rode `git pull`.

## Contas na VPS

`servidor/` e `vps/` não vão para o ar com o push: rode `bash vps/instalar.sh` e, se `vps/bloco-caddy.txt` mudou, atualize o bloco no Caddyfile. O banco fica em `/var/lib/grade-contas`.

O site não envia e-mail. Se alguém esquecer a senha, confirme que é a pessoa e gere um link (vale uma vez, por 48 horas):

```sh
ssh promo-vps sudo -u gradecontas python3 /usr/local/lib/grade-uemg/contas.py link EMAIL
```

### Cópia de segurança

Todo dia, às 4h30, a VPS guarda uma cópia do banco em `/var/lib/grade-contas/copias` e mantém as 14 últimas. Quem apaga a conta some delas em até 14 dias. As cópias não têm sessões nem links de senha.

Se a VPS se perder, essas cópias vão junto. Por isso, baixe uma para o seu computador toda semana:

```sh
bash vps/baixar-copia.sh
```

Ela fica em `copias-grade-uemg`, na sua pasta de usuário. Tem nome e e-mail dos alunos: não envie para ninguém nem para o Git, e apague as antigas.

Para voltar uma cópia (todos precisam entrar de novo, e o banco atual é guardado antes, como `antes-...db`; apague esse arquivo quando não precisar mais):

```sh
ssh promo-vps sudo -u gradecontas ls /var/lib/grade-contas/copias
ssh promo-vps sudo -u gradecontas python3 /usr/local/lib/grade-uemg/contas.py restaurar /var/lib/grade-contas/copias/contas-AAAA-MM-DD.db
```

## Atualizar o horário do semestre

1. Baixe os PDFs matutino e noturno na [página de horários da UEMG](https://www.uemg.br/ensino-divinopolis/horarios-de-aula) e guarde em `fontes/` (pasta que não vai para o Git).
2. Instale a dependência com `pip install pymupdf` e rode `python ferramentas/importar_horario.py 2027/1 fontes/matutino.pdf fontes/noturno.pdf`.
3. Compare com o PDF. Células mescladas podem vir erradas; corrija em `ferramentas/correcoes-2027-1.json`, usando o de 2026-2 como modelo, e rode de novo.
4. Rode os testes e publique (veja abaixo).

Se o PPC mudar, edite a tabela em `ferramentas/gerar_curriculo.py` e rode o script. Ele confere se os créditos fecham com o total do PPC.

---

Projeto de aluno, sem vínculo oficial com a UEMG. Na matrícula, vale o que a coordenação confirmar.
