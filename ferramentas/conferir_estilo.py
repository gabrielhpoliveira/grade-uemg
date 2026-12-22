#!/usr/bin/env python3
"""Confere os padroes de docs/padroes/ em todo o repositorio.

  git fetch --prune && python ferramentas/conferir_estilo.py

Sai com 1 se algo estiver fora do padrao e diz o arquivo, a linha e a regra.
Linha longa e cor solta no CSS sao divida antiga: o total de cada arquivo nao pode crescer.
So biblioteca padrao. As mensagens de commit sao conferidas desde o destino do PR."""
import argparse, ast, io, json, os, re, subprocess, sys, tokenize, unicodedata

LIMITE = 120
CODIGO = (".js", ".mjs", ".py", ".css", ".sh", ".yml", ".html")
GERADOS = re.compile(r"site/dados/(curriculo|semestres|horario-\d{4}-[12])\.json")
NOME_LIVRE = {"README.md", "CONTRIBUTING.md", "docs/ROADMAP.md", "docs/equipe/TAREFAS.md", ".github/CODEOWNERS"}
NOME = re.compile(r"[._]?[a-z0-9]+([-_.][a-z0-9]+)*")
DIARIO = re.compile(r"docs/equipe/diario/\d{4}-\d\d-\d\d-(junior|gabriel)-[a-z0-9]+(-[a-z0-9]+)*\.md")
SECOES_DIARIO = ["O que mudou", "Por quê", "Como foi conferido", "Próximo passo"]
FORA_DA_PADRAO = {"ferramentas/importar_horario.py": {"pymupdf"}}
# Terceira pessoa do presente: Adiciona, Corrige, Inclui, Reduz
VERBO = re.compile(r"[A-ZÀ-Ý][a-zà-ÿ]*([aeé]|ui|[aeu]z|õe|ém)")
INGLES = {"Update", "Create", "Delete", "Rename", "Change", "Improve", "Make"}


# ---------- leitura ----------
def git(*args, ok=(0,)):
    r = subprocess.run(["git", *args], capture_output=True)
    if r.returncode not in ok:
        sys.exit(f"git {args[0]} falhou: {r.stderr.decode('utf-8', 'replace').strip()}")
    return r.returncode, r.stdout


def lista():
    """Arquivos do Git e os novos que ainda nao foram adicionados."""
    s = git("ls-files", "-z", "--cached", "--others", "--exclude-standard")[1].decode("utf-8")
    return sorted({f for f in s.split("\0") if f and os.path.isfile(f)})


def antes(destino, arq):
    codigo, saida = git("show", f"{destino}:{arq}", ok=(0, 128))
    return "" if codigo else saida.decode("utf-8", "replace")


# ---------- todos os arquivos ----------
def linhas_longas(texto):
    return [n for n, x in enumerate(texto.split("\n"), 1) if len(x) > LIMITE]


def geral(arq, bruto):
    # No Windows os scripts gravam CRLF nos dados gerados; o Git converte sozinho no commit
    if b"\r" in bruto and not GERADOS.fullmatch(arq): yield 1, "use fim de linha LF, e não CRLF"
    try: texto = bruto.decode("utf-8")
    except UnicodeDecodeError:
        yield 1, "salve em UTF-8"
        return
    if texto.startswith("\ufeff"): yield 1, "salve em UTF-8 sem BOM"
    for n, x in enumerate(texto.split("\n"), 1):
        if "\t" in x: yield n, "use espaços, e não tabulação"
        if x.rstrip("\r") != x.rstrip(): yield n, "tire o espaço no fim da linha"
    if not GERADOS.fullmatch(arq) and (not texto.endswith("\n") or texto.endswith("\n\n")):
        yield texto.count("\n") + 1, "termine o arquivo com uma única quebra de linha"


def nome(arq):
    base = os.path.basename(arq)
    if arq not in NOME_LIVRE and not NOME.fullmatch(base):
        yield 1, "nome de arquivo em minúsculas, sem acento nem espaço"
    if arq.endswith(".py") and "-" in base: yield 1, "arquivo Python usa sublinhado: conferir_ramos.py"
    if arq.endswith((".js", ".css", ".md", ".sh")) and "_" in base.lstrip("_") and arq not in NOME_LIVRE:
        if base != "pull_request_template.md": yield 1, "separe as palavras do nome com hífen"


# ---------- JavaScript ----------
def partes_js(t):
    """Separa o codigo: devolve (tipo, linha, trecho), com tipo codigo, texto, molde, regex ou comentario."""
    i, linha, ini, pilha, sai = 0, 1, 0, [], []

    def guarda(tipo, a, b):
        nonlocal linha
        if b > a: sai.append((tipo, linha, t[a:b]))
        linha += t.count("\n", a, b)

    def molde(j):
        while j < len(t) and t[j] != "`":
            if t.startswith("${", j): return j + 2, True
            j += 2 if t[j] == "\\" else 1
        return j + 1, False

    while i < len(t):
        c, fim, tipo = t[i], None, None
        if t.startswith("//", i):
            fim, tipo = t.find("\n", i), "comentario"
            if fim < 0: fim = len(t)
        elif t.startswith("/*", i): fim, tipo = t.find("*/", i) + 2, "comentario"
        elif c in "'\"":
            m = re.compile(r"(?:\\.|[^\\\n])*?" + c, re.S).match(t, i + 1)
            fim, tipo = (m.end() if m else len(t)), "texto"
        elif c == "`" or (c == "}" and pilha and pilha[-1] == 0):
            if c == "}": pilha.pop()
            fim, abre = molde(i + 1)
            tipo = "molde"
            if abre: pilha.append(0)
        elif c == "/" and re.search(r"(^|[(,=:\[!&|?{};+\n>]|\breturn)\s*$", t[max(0, i - 20):i]):
            m = re.compile(r"/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\[\n])+/[a-z]*").match(t, i)
            if m: fim, tipo = m.end(), "regex"
        if tipo:
            guarda("codigo", ini, i)
            guarda(tipo, i, fim)
            i = ini = fim
            continue
        if pilha and c == "{": pilha[-1] += 1
        if pilha and c == "}": pilha[-1] -= 1
        i += 1
    guarda("codigo", ini, len(t))
    return sai


PROIBIDO_JS = [
    (re.compile(r"\bvar\s"), "use const ou let, e não var"),
    (re.compile(r"(?<![=!])[=!]=(?!=)(?!\s*null\b)"), "compare com === ou !== (só == null é aceito)"),
    (re.compile(r"\bconsole\.(log|debug|info)\b"), "tire o console.log"),
    (re.compile(r"\bdebugger\b"), "tire o debugger"),
    (re.compile(r"\b(eval|alert)\s*\(|\bnew Function\b|\bdocument\.write\b"), "não use eval, alert nem document.write"),
    (re.compile(r"\b(const|let|function|class)\s+\w*[a-z]_[a-z]"), "nomes em JavaScript usam camelCase"),
]
PROIBIDO_HTML = [
    (re.compile(r"<[a-z][^<>]*\son[a-z]+\s*="), "não use onclick e parecidos: o servidor bloqueia. Use data-acao"),
    (re.compile(r"<(script|link|img)\b[^>]*(src|href)=[\"'](https?:)?//"), "não carregue arquivo de fora do site"),
]


def proibidos(regras, linha, trecho):
    for regra, msg in regras:
        for m in regra.finditer(trecho): yield linha + trecho.count("\n", 0, m.start()), msg


def javascript(arq, texto):
    for tipo, n, trecho in partes_js(texto):
        if tipo == "codigo":
            yield from proibidos(PROIBIDO_JS, n, trecho)
            if not trecho.isascii(): yield n, "nome de variável ou função sem acento"
        elif tipo == "texto" and trecho[0] == '"' and "'" not in trecho: yield n, "use aspas simples"
        elif tipo == "molde": yield from proibidos(PROIBIDO_HTML, n, trecho)
        elif tipo == "comentario" and not trecho.isascii(): yield n, "comentário de código sem acento"


# ---------- Python ----------
def python(arq, texto):
    try: arvore = ast.parse(texto)
    except SyntaxError as e:
        yield e.lineno or 1, f"erro de sintaxe: {e.msg}"
        return
    locais = {os.path.basename(f)[:-3] for f in lista() if f.endswith(".py")}
    for no in ast.walk(arvore):
        n = getattr(no, "lineno", 1)
        if isinstance(no, (ast.Import, ast.ImportFrom)):
            mods = [no.module or ""] if isinstance(no, ast.ImportFrom) else [x.name for x in no.names]
            for m in {x.split(".")[0] for x in mods}:
                if m not in sys.stdlib_module_names | locais | FORA_DA_PADRAO.get(arq, set()):
                    yield n, f"dependência nova ({m}) precisa do acordo dos dois"
            if any(x.name == "*" for x in no.names): yield n, "não use import *"
        elif isinstance(no, ast.FunctionDef):
            if not re.fullmatch(r"_{0,2}[a-z][a-z0-9_]*|do_[A-Z]+|setUp|tearDown", no.name):
                yield n, "função em Python usa minúsculas e sublinhado"
        elif isinstance(no, ast.ClassDef) and not re.fullmatch(r"[A-Z][A-Za-z0-9]*", no.name):
            yield n, "classe começa com maiúscula, sem sublinhado"
        elif isinstance(no, ast.ExceptHandler) and no.type is None: yield n, "diga qual erro o except espera"
        elif isinstance(no, ast.Call) and getattr(no.func, "attr", "") in ("read_text", "write_text"):
            if not any(k.arg == "encoding" for k in no.keywords): yield n, 'passe encoding="utf-8"'
    dentro = 0
    for t in tokenize.generate_tokens(io.StringIO(texto).readline):
        tipo = tokenize.tok_name[t.type]
        dentro += (tipo == "FSTRING_START") - (tipo == "FSTRING_END")
        if tipo == "COMMENT" and not t.string.isascii(): yield t.start[0], "comentário de código sem acento"
        if tipo == "STRING" and not dentro and re.match(r"[a-zA-Z]*'", t.string) and '"' not in t.string:
            yield t.start[0], "use aspas duplas"


# ---------- outros formatos ----------
def cores_soltas(texto):
    """Cores fora do :root. Cor nova vira variavel la em cima."""
    sem_raiz = re.sub(r":root\s*\{[^}]*\}", lambda m: "\n" * m[0].count("\n"), texto)
    return [n for n, x in enumerate(sem_raiz.split("\n"), 1) for _ in re.findall(r"#[0-9a-fA-F]{3,8}\b", x)]


def html(arq, texto):
    yield from proibidos(PROIBIDO_HTML, 1, texto)
    for m in re.finditer(r"<script(?![^>]*\ssrc=)", texto):
        yield texto.count("\n", 0, m.start()) + 1, "script vai em arquivo .js, e não dentro do HTML"


def shell(arq, texto):
    if not texto.startswith(("#!/usr/bin/env bash\n", "#!/bin/bash\n")): yield 1, "comece com #!/usr/bin/env bash"
    if not re.search(r"^set -euo pipefail", texto, re.M): yield 2, "use set -euo pipefail"


def workflow(arq, texto):
    if not re.search(r"^permissions:", texto, re.M): yield 1, "declare permissions no começo do workflow"
    if texto.count("runs-on:") != texto.count("timeout-minutes:"): yield 1, "todo job precisa de timeout-minutes"
    for n, x in enumerate(texto.split("\n"), 1):
        if re.search(r"uses:\s*(?!\./)\S+", x) and not re.search(r"@(v\d+|[0-9a-f]{40})\b", x):
            yield n, "fixe a versão da action, como @v4"


def dado_json(arq, texto):
    try: json.loads(texto)
    except ValueError as e: yield getattr(e, "lineno", 1), f"JSON inválido: {e}"


# ---------- documentacao ----------
def ancora(titulo):
    s = re.sub(r"\[([^\]]*)\]\([^)]*\)|`", lambda m: m[1] or "", titulo).strip().lower()
    return re.sub(r"[^\w\- ]", "", s).replace(" ", "-")


def titulos(texto):
    """Titulos fora de bloco de codigo: (linha, nivel, titulo)."""
    bloco = False
    for n, x in enumerate(texto.split("\n"), 1):
        if x.startswith("```"): bloco = not bloco
        m = None if bloco else re.match(r"(#+) (.+)", x)
        if m: yield n, len(m[1]), m[2]


def markdown(arq, texto):
    linhas, ts = texto.split("\n"), list(titulos(texto))
    modelo = arq == ".github/pull_request_template.md"
    if not modelo and (not linhas[0].startswith("# ") or sum(nivel == 1 for _, nivel, _ in ts) != 1):
        yield 1, "comece com um único título de nível 1 (# Título)"
    for (_, a, _), (n, b, _) in zip(ts, ts[1:]):
        if b > a + 1: yield n, "não pule nível de título"
    for n, _, titulo in ts:
        if titulo.endswith((".", ":")): yield n, "título sem ponto no fim"
        if (n > 1 and linhas[n - 2]) or (n < len(linhas) and linhas[n]):
            yield n, "deixe uma linha em branco em volta do título"
    bloco = False
    for n, x in enumerate(linhas, 1):
        if x.startswith("```"):
            if not bloco and x == "```": yield n, "diga a linguagem do bloco de código, como ```sh"
            bloco = not bloco
            continue
        if bloco: continue
        if re.match(r"\s*[*+] ", x): yield n, "lista usa hífen"
        limpo = re.sub(r"`[^`]*`", "", x)
        if re.search("[\u2013\u2014]", limpo): yield n, "não use travessão: use vírgula, dois-pontos ou ponto"
        if any(unicodedata.category(c) == "So" for c in limpo): yield n, "não use emoji"
        for destino in re.findall(r"\]\(([^)\s]+)\)", limpo): yield from ligacao(arq, n, destino, ts)
    yield from tipo_de_pagina(arq, texto, ts)


def ligacao(arq, n, destino, ts):
    if re.match(r"[a-z]+:", destino): return
    caminho, _, alvo = destino.partition("#")
    cheio = os.path.normpath(os.path.join(os.path.dirname(arq), caminho))
    if caminho and not os.path.exists(cheio): yield n, f"link quebrado: {destino}"
    elif alvo and (not caminho or cheio.endswith(".md")):
        if caminho:
            with open(cheio, encoding="utf-8") as f: ts = list(titulos(f.read()))
        if alvo not in {ancora(t) for _, _, t in ts}: yield n, f"o título do link não existe: {destino}"


def tipo_de_pagina(arq, texto, ts):
    if arq.startswith("docs/equipe/diario/"):
        if not arq.endswith("/_modelo.md") and not DIARIO.fullmatch(arq):
            yield 1, "diário se chama AAAA-MM-DD-pessoa-tema.md"
        if [t for _, nivel, t in ts if nivel == 2] != SECOES_DIARIO:
            yield 1, "diário tem estas seções, nesta ordem: " + ", ".join(SECOES_DIARIO)
        for campo in (r"Pessoa: (Junior|Gabriel)", r"Situação: (em andamento|pausado|pronto)", r"Arquivos reservados:"):
            if not re.search(rf"^- {campo}", texto, re.M): yield 3, f"falta o campo no começo do diário: {campo}"
    elif arq.startswith("docs/equipe/ideias/"):
        if not texto.startswith("# Ideia: "): yield 1, 'ideia começa com "# Ideia: "'
        if not re.search(r"^Situação: ", texto, re.M): yield 3, 'ideia tem uma linha "Situação: "'
    elif arq == "docs/equipe/TAREFAS.md":
        for n, x in enumerate(texto.split("\n"), 1):
            if x.startswith("- ") and not re.match(r"- `(pequena|média|grande)` ", x):
                yield n, "tarefa começa com o tamanho: `pequena`, `média` ou `grande`"


# ---------- commits ----------
def problema_no_commit(mensagem):
    titulo, _, resto = mensagem.strip().partition("\n")
    if titulo.startswith(("Merge ", "Revert ")): return None
    if len(titulo) > 72: return "título com mais de 72 letras"
    if titulo.endswith("."): return "título sem ponto no fim"
    verbo = titulo.split(" ")[0]
    if verbo in INGLES or not VERBO.fullmatch(verbo): return "título começa com verbo, como Adiciona, Corrige ou Ajusta"
    if resto and not resto.startswith("\n"): return "deixe uma linha em branco depois do título"
    if re.search(r"^co-authored-by:|^generated (with|by)|^[a-z]+-session:", resto, re.I | re.M):
        return "sem linha de coautoria nem assinatura automática"
    return None


def commits(destino):
    for bruto in git("log", "--no-merges", "--format=%h%n%B%x00", f"{destino}..HEAD")[1].decode("utf-8").split("\0"):
        codigo, _, mensagem = bruto.strip().partition("\n")
        p = codigo and problema_no_commit(mensagem)
        if p: yield codigo, f'{p}: "{mensagem.splitlines()[0]}". Corrija com git commit --amend ou git rebase -i'


# ---------- conferencia ----------
POR_TIPO = {".js": javascript, ".mjs": javascript, ".py": python, ".html": html, ".sh": shell, ".md": markdown,
            ".json": dado_json}


def conferir(arq, destino=None):
    """Devolve [(linha, mensagem)] do arquivo."""
    with open(arq, "rb") as f: bruto = f.read()
    if b"\0" in bruto: return list(nome(arq))
    erros = [*nome(arq), *geral(arq, bruto)]
    texto, tipo = bruto.decode("utf-8", "replace"), os.path.splitext(arq)[1]
    if tipo in POR_TIPO: erros += POR_TIPO[tipo](arq, texto)
    if arq.startswith(".github/workflows/"): erros += workflow(arq, texto)
    dividas = [(linhas_longas, f"linha com mais de {LIMITE} letras")] if tipo in CODIGO else []
    if tipo == ".css": dividas.append((cores_soltas, "cor fora do :root: crie ou use uma variável"))
    for medir, msg in dividas:
        achadas = medir(texto)
        permitidas = len(medir(antes(destino, arq))) if destino and achadas else 0
        if len(achadas) > permitidas:
            erros.append((achadas[-1], f"{msg}. O arquivo tem {len(achadas)}, e o limite dele é {permitidas}"))
    return sorted(set(erros))


def main():
    p = argparse.ArgumentParser(description="Confere os padroes do projeto.")
    p.add_argument("--destino", default="desenvolvimento", help="ramo do PR")
    p.add_argument("--sem-commits", action="store_true", help="não confere as mensagens de commit")
    a = p.parse_args()
    os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    destino, total = f"origin/{a.destino}", 0
    no_github = os.environ.get("GITHUB_ACTIONS") == "true"
    for arq in lista():
        for n, msg in conferir(arq, destino):
            total += 1
            print(f"::error file={arq},line={n}::{msg}" if no_github else f"{arq}:{n}: {msg}")
    for codigo, msg in () if a.sem_commits else commits(destino):
        total += 1
        print(f"::error::Commit {codigo}: {msg}" if no_github else f"commit {codigo}: {msg}")
    print(f"{total} problema(s). As regras estão em docs/padroes/." if total else "Tudo no padrão.")
    return 1 if total else 0


if __name__ == "__main__":
    sys.exit(main())
