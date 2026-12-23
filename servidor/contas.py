#!/usr/bin/python3
"""Contas da grade: cadastro, login e progresso de cada aluno. So biblioteca padrao e SQLite.

  contas.py servir            atende em 127.0.0.1:8098 (o Caddy manda /api/ para ca)
  contas.py link EMAIL        gera um link de senha nova, que vale uma vez, por 48 horas
  contas.py total             quantas contas existem
  contas.py copiar            guarda a copia do dia e apaga as mais antigas
  contas.py conferir ARQUIVO  diz se uma copia esta inteira e quantas contas tem
  contas.py restaurar ARQUIVO troca o banco pela copia (antes, guarda o atual)
"""
import hashlib, hmac, json, os, re, secrets, smtplib, sqlite3, sys, threading, time, unicodedata
from collections import deque
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from email.message import EmailMessage
from email.utils import formataddr, formatdate, make_msgid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

SITE = os.environ.get("GRADE_SITE", "https://grade.gabrielhpo.duckdns.org")
BANCO = os.environ.get("GRADE_BANCO", "/var/lib/grade-contas/contas.db")
COPIAS = os.path.join(os.path.dirname(BANCO), "copias")
PORTA = 8098
# Conta do Gmail que envia os links. Sem ela, o resto do site funciona igual
REMETENTE, SENHA_APP = os.environ.get("GRADE_EMAIL", ""), os.environ.get("GRADE_EMAIL_SENHA", "")
MAX_EMAILS = 300  # por dia, abaixo do limite do Gmail
MAX_CORPO, MAX_CONTAS = 200_000, 5000
DIA = 86400
SESSAO, RENOVA, CONVITE = 180 * DIA, 30 * DIA, 2 * DIA
HORA = 3600
EMAIL = re.compile(r"[a-z0-9._%+-]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)+")
FRACAS = {"12345678", "123456789", "1234567890", "password", "senha123", "senha1234", "qwertyui", "uemg2026", "11111111", "00000000"}


class Erro(Exception):
    def __init__(self, status, msg, **extra):
        self.status, self.corpo = status, {"erro": msg, **extra}


# ---------- banco ----------
def abrir():
    db = sqlite3.connect(BANCO, timeout=5, isolation_level=None)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys=ON")
    db.execute("PRAGMA secure_delete=ON")
    return db


def preparar():
    with closing(abrir()) as db:
        db.execute("PRAGMA journal_mode=WAL")
        db.executescript("""
          CREATE TABLE IF NOT EXISTS conta(id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE NOT NULL, nome TEXT NOT NULL,
            senha TEXT NOT NULL, dados TEXT, versao INTEGER NOT NULL DEFAULT 0, criada INTEGER NOT NULL);
          CREATE TABLE IF NOT EXISTS sessao(hash TEXT PRIMARY KEY, conta INTEGER NOT NULL REFERENCES conta ON DELETE CASCADE, vence INTEGER NOT NULL);
          CREATE TABLE IF NOT EXISTS convite(hash TEXT PRIMARY KEY, conta INTEGER NOT NULL REFERENCES conta ON DELETE CASCADE, vence INTEGER NOT NULL);
          CREATE INDEX IF NOT EXISTS sessao_conta ON sessao(conta);""")


# ---------- copia de seguranca ----------
def conferir(arq):
    """Devolve quantas contas ha na copia. Para tudo se ela estiver estragada."""
    if not os.path.isfile(arq): sys.exit(f"Arquivo não encontrado: {arq}")
    try:
        with closing(sqlite3.connect(arq)) as db:
            if db.execute("PRAGMA integrity_check").fetchone()[0] != "ok": raise sqlite3.DatabaseError
            db.execute("SELECT email, nome, senha, dados, versao, criada FROM conta LIMIT 1")
            return db.execute("SELECT count(*) FROM conta").fetchone()[0]
    except sqlite3.Error: sys.exit(f"Cópia estragada: {arq}")


def copiar(prefixo="contas", nome=None, manter=14):
    """Copia com o site no ar. Fica sem sessoes nem links de senha: quem tiver o arquivo nao entra na conta de ninguem."""
    if not os.path.isfile(BANCO): sys.exit(f"Banco não encontrado: {BANCO}")
    os.makedirs(COPIAS, mode=0o700, exist_ok=True)
    fim = os.path.join(COPIAS, f"{prefixo}-{nome or time.strftime('%Y-%m-%d')}.db"); tmp = fim + ".tmp"
    if os.path.exists(tmp): os.remove(tmp)
    os.close(os.open(tmp, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600))
    with closing(abrir()) as db, closing(sqlite3.connect(tmp, isolation_level=None)) as c:
        db.backup(c)
        c.execute("PRAGMA journal_mode=DELETE")
        c.execute("DELETE FROM sessao"); c.execute("DELETE FROM convite"); c.execute("VACUUM")
    n = conferir(tmp)
    with open(tmp, "rb+") as f: os.fsync(f.fileno())
    os.replace(tmp, fim)
    # So apaga as antigas depois que a nova passou na conferencia
    for velha in sorted(x for x in os.listdir(COPIAS) if x.startswith(prefixo + "-") and x.endswith(".db"))[:-manter]: os.remove(os.path.join(COPIAS, velha))
    return fim, n


def restaurar(arq):
    n = conferir(arq)
    with closing(sqlite3.connect(":memory:")) as m:
        # Le a copia antes de guardar o banco atual: a limpeza das antigas pode apagar justo o arquivo pedido
        with closing(sqlite3.connect(arq)) as c: c.backup(m)
        nome = f"{time.strftime('%Y-%m-%d-%H%M%S')}-{time.time_ns() % 10**9:09}"
        antes = copiar("antes", nome, 5)[0] if os.path.isfile(BANCO) else None
        with closing(abrir()) as db: m.backup(db)
    preparar()
    return n, antes


# ---------- senha ----------
# Cada conta usa 32 MB de memoria; no maximo duas ao mesmo tempo para nao pesar na VPS
vaga = threading.BoundedSemaphore(2)


def scrypt(senha, sal):
    if not vaga.acquire(timeout=8): raise Erro(503, "Muita gente entrando agora. Tente de novo em instantes.")
    try:
        s = unicodedata.normalize("NFKC", senha).encode("utf-8", "surrogatepass")
        return hashlib.scrypt(s, salt=sal, n=2**15, r=8, p=1, maxmem=2**26, dklen=32)
    finally: vaga.release()


def embaralhar(senha):
    sal = secrets.token_bytes(16)
    return sal.hex() + ":" + scrypt(senha, sal).hex()


def confere(senha, guardada):
    # Sem conta, faz a mesma conta com um valor falso: o tempo nao revela se o e-mail existe
    sal, h = (guardada or "00" * 16 + ":" + "00" * 32).split(":")
    return hmac.compare_digest(scrypt(senha, bytes.fromhex(sal)).hex(), h) and bool(guardada)


resumo = lambda token: hashlib.sha256(token.encode()).hexdigest()


# ---------- limite de tentativas ----------
class Freio:
    """O Wi-Fi da faculdade poe todo mundo no mesmo IP, por isso o limite por IP e folgado."""
    def __init__(self): self.t, self.trava = {}, threading.Lock()

    def usar(self, chave, limite, janela):
        agora = time.monotonic()
        with self.trava:
            if len(self.t) > 20000: self.t = {k: v for k, v in self.t.items() if v and agora - v[-1] < 3600}
            q = self.t.setdefault(chave, deque())
            while q and agora - q[0] > janela: q.popleft()
            if len(q) >= limite: raise Erro(429, "Muitas tentativas. Espere alguns minutos e tente de novo.")
            q.append(agora)

    def limpar(self, chave):
        with self.trava: self.t.pop(chave, None)


freio = Freio()


# ---------- e-mail ----------
# Um envio por vez e fora do pedido: o tempo da resposta nao revela se o e-mail tem conta
correio = ThreadPoolExecutor(max_workers=1)


def novo_link(db, conta, dura):
    agora, token = int(time.time()), secrets.token_urlsafe(32)
    db.execute("DELETE FROM convite WHERE vence<?", (agora,))
    db.execute("INSERT INTO convite VALUES(?,?,?)", (resumo(token), conta, agora + dura))
    return f"{SITE}/#senha={token}"


def montar_email(para, link):
    # Sem o nome da conta: quem cadastra o e-mail de outra pessoa escolheria o texto que ela recebe
    m = EmailMessage()
    m["From"], m["To"] = formataddr(("Grade UEMG", REMETENTE)), para
    m["Subject"] = "Crie uma senha nova na Grade UEMG"
    m["Date"], m["Message-ID"] = formatdate(), make_msgid(domain=REMETENTE.split("@")[-1])
    m["Auto-Submitted"] = "auto-generated"
    m.set_content(
        "Olá!\n\nRecebemos um pedido para trocar a senha da sua conta na Grade UEMG.\n"
        f"Para criar uma senha nova, abra este link:\n\n{link}\n\n"
        "Ele vale uma vez, por 1 hora.\n\n"
        "Se não foi você, ignore este e-mail. Sua senha continua a mesma.\n", cte="base64")
    return m


def entregar(m):
    with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=20) as s:
        s.login(REMETENTE, SENHA_APP)
        s.send_message(m)


def mandar_link(email):
    try:
        with closing(abrir()) as db:
            x = db.execute("SELECT id FROM conta WHERE email=?", (email,)).fetchone()
            if not x: return
            freio.usar("emails", MAX_EMAILS, DIA)
            link = novo_link(db, x["id"], HORA)
        entregar(montar_email(email, link))
    except Exception as e:  # ninguem espera a resposta: sem isto a falha sumiria
        print("ERRO e-mail", type(e).__name__, getattr(e, "smtp_code", ""), file=sys.stderr, flush=True)


# ---------- validacao ----------
def ler_texto(c, campo):
    v = c.get(campo)
    if not isinstance(v, str): raise Erro(400, "Preencha todos os campos.")
    return v


def ler_email(c):
    e = ler_texto(c, "email").strip().lower()
    if len(e) > 200 or not EMAIL.fullmatch(e): raise Erro(400, "Confira o e-mail.")
    return e


def ler_nome(c):
    n = " ".join(ler_texto(c, "nome").split())
    if not 2 <= len(n) <= 80 or any(unicodedata.category(x)[0] == "C" for x in n): raise Erro(400, "Escreva seu nome, com até 80 letras.")
    return n


def ler_senha_nova(c, email, campo="senha"):
    s = ler_texto(c, campo)
    if not 8 <= len(s) <= 200: raise Erro(400, "A senha precisa ter pelo menos 8 caracteres.")
    if s.lower() in FRACAS or s.lower() == email or len(set(s)) < 3: raise Erro(400, "Essa senha é fácil de adivinhar. Escolha outra.")
    return s


def ler_senha(c, campo="senha"):
    s = ler_texto(c, campo)
    if not 1 <= len(s) <= 200: raise Erro(400, "Digite sua senha.")
    return s


# ---------- rotas ----------
def retrato(c):
    return {"id": c["id"], "nome": c["nome"], "email": c["email"], "versao": c["versao"], "dados": json.loads(c["dados"]) if c["dados"] else None}


def nova_sessao(p, db, conta):
    agora, token = int(time.time()), secrets.token_urlsafe(32)
    db.execute("DELETE FROM sessao WHERE vence<?", (agora,))
    db.execute("INSERT INTO sessao VALUES(?,?,?)", (resumo(token), conta, agora + SESSAO))
    # No maximo 20 aparelhos por conta; sai o mais antigo
    db.execute("DELETE FROM sessao WHERE conta=? AND hash NOT IN (SELECT hash FROM sessao WHERE conta=? ORDER BY vence DESC, rowid DESC LIMIT 20)", (conta, conta))
    p.biscoito(token, SESSAO)


def quem(p, db):
    token = p.token()
    c = token and db.execute("SELECT conta.*, sessao.vence FROM sessao JOIN conta ON conta.id=sessao.conta WHERE sessao.hash=? AND vence>?", (resumo(token), int(time.time()))).fetchone()
    if not c: raise Erro(401, "Entre na sua conta.")
    return c


def criar(p, db, c):
    nome, email = ler_nome(c), ler_email(c)
    senha = ler_senha_nova(c, email)
    freio.usar(("criar", p.ip()), 60, 3600)
    if db.execute("SELECT count(*) FROM conta").fetchone()[0] >= MAX_CONTAS: raise Erro(503, "O site chegou ao limite de contas.")
    ja = Erro(409, "Já existe uma conta com esse e-mail. Entre com a sua senha.")
    if db.execute("SELECT 1 FROM conta WHERE email=?", (email,)).fetchone(): raise ja
    try: i = db.execute("INSERT INTO conta(email,nome,senha,criada) VALUES(?,?,?,?)", (email, nome, embaralhar(senha), int(time.time()))).lastrowid
    except sqlite3.IntegrityError: raise ja
    nova_sessao(p, db, i)
    return retrato(db.execute("SELECT * FROM conta WHERE id=?", (i,)).fetchone())


def entrar(p, db, c):
    email, senha = ler_email(c), ler_senha(c)
    chave = ("entrar", p.ip(), email)
    freio.usar(("entrar", p.ip()), 200, 900); freio.usar(("entrar", email), 60, 900); freio.usar(chave, 10, 900)
    x = db.execute("SELECT * FROM conta WHERE email=?", (email,)).fetchone()
    if not confere(senha, x and x["senha"]): raise Erro(403, "E-mail ou senha não conferem.")
    freio.limpar(chave); nova_sessao(p, db, x["id"])
    return retrato(x)


def sair(p, db, c):
    if p.token(): db.execute("DELETE FROM sessao WHERE hash=?", (resumo(p.token()),))
    p.biscoito("", 0)
    return {}


def eu(p, db, c):
    x = quem(p, db)
    if x["vence"] - time.time() < SESSAO - RENOVA:  # quem usa sempre nao precisa entrar de novo
        db.execute("UPDATE sessao SET vence=? WHERE hash=?", (int(time.time()) + SESSAO, resumo(p.token()))); p.biscoito(p.token(), SESSAO)
    return retrato(x)


def guardar(p, db, c):
    x = quem(p, db)
    # Outra aba pode ter trocado de conta: nunca gravar o progresso de um no outro
    if c.get("conta") != x["id"]: raise Erro(403, "Este navegador entrou em outra conta.")
    if not isinstance(c.get("dados"), dict) or type(c.get("versao")) is not int: raise Erro(400, "Dados inválidos.")
    n = db.execute("UPDATE conta SET dados=?, versao=versao+1 WHERE id=? AND versao=?", (json.dumps(c["dados"], separators=(",", ":")), x["id"], c["versao"])).rowcount
    if n: return {"versao": c["versao"] + 1}
    a = db.execute("SELECT * FROM conta WHERE id=?", (x["id"],)).fetchone()
    if not a: raise Erro(401, "Entre na sua conta.")
    raise Erro(409, "Outro aparelho salvou antes.", **{k: retrato(a)[k] for k in ("dados", "versao")})


def confirma(p, db, c):
    """Mudancas serias pedem a senha de novo, mesmo com a sessao aberta."""
    x = quem(p, db); freio.usar(("confirma", x["id"]), 10, 900)
    if not confere(ler_senha(c), x["senha"]): raise Erro(403, "A senha atual não confere.")
    return x


def trocar_senha(p, db, c):
    x = quem(p, db); nova = ler_senha_nova(c, x["email"], "nova"); confirma(p, db, c)
    db.execute("UPDATE conta SET senha=? WHERE id=?", (embaralhar(nova), x["id"]))
    db.execute("DELETE FROM sessao WHERE conta=?", (x["id"],)); db.execute("DELETE FROM convite WHERE conta=?", (x["id"],))
    nova_sessao(p, db, x["id"])
    return {}


def apagar(p, db, c):
    x = confirma(p, db, c)
    db.execute("DELETE FROM conta WHERE id=?", (x["id"],)); p.biscoito("", 0)
    return {}


def esqueci(p, db, c):
    email = ler_email(c)
    if not REMETENTE: raise Erro(503, "O envio de e-mail está desligado. Peça um link a quem cuida do site.")
    freio.usar(("esqueci", p.ip()), 60, HORA); freio.usar(("esqueci", email), 3, HORA)
    correio.submit(mandar_link, email)
    return {}  # a mesma resposta com ou sem conta


def senha_pelo_link(p, db, c):
    freio.usar(("link", p.ip()), 60, 900)
    h, ruim = resumo(ler_texto(c, "token")), Erro(403, "Este link já foi usado ou venceu. Peça outro.")
    x = db.execute("SELECT conta.* FROM convite JOIN conta ON conta.id=convite.conta WHERE hash=? AND vence>?", (h, int(time.time()))).fetchone()
    if not x: raise ruim
    s = embaralhar(ler_senha_nova(c, x["email"]))
    if not db.execute("DELETE FROM convite WHERE hash=?", (h,)).rowcount: raise ruim
    db.execute("UPDATE conta SET senha=? WHERE id=?", (s, x["id"]))
    db.execute("DELETE FROM sessao WHERE conta=?", (x["id"],)); db.execute("DELETE FROM convite WHERE conta=?", (x["id"],))
    nova_sessao(p, db, x["id"])
    return retrato(x)


ROTAS = {("GET", "eu"): eu, ("PUT", "dados"): guardar, ("POST", "criar"): criar, ("POST", "entrar"): entrar, ("POST", "sair"): sair,
         ("POST", "esqueci"): esqueci,
         ("POST", "senha"): trocar_senha, ("POST", "senha-link"): senha_pelo_link, ("POST", "apagar"): apagar}


class Pedido(BaseHTTPRequestHandler):
    timeout = 20
    origens = {SITE}
    nome_biscoito, extra = "__Host-grade", "; Secure"

    def version_string(self): return "grade"
    def log_message(self, *a): pass  # nada de IP nem e-mail em log
    def ip(self): return self.headers.get("X-Forwarded-For", self.client_address[0]).split(",")[-1].strip()  # o ultimo e o que o Caddy viu

    def token(self):
        for p in self.headers.get("Cookie", "").split(";"):
            k, _, v = p.strip().partition("=")
            if k == self.nome_biscoito: return v
        return ""

    def biscoito(self, token, dura):
        self.novo = f"{self.nome_biscoito}={token}; Path=/; HttpOnly; SameSite=Strict; Max-Age={dura}{self.extra}"

    def corpo(self):
        # Origem exata: os outros sites do mesmo dominio nao podem agir em nome do aluno
        if self.headers.get("Origin") not in self.origens: raise Erro(403, "Pedido recusado.")
        if self.headers.get_content_type() != "application/json": raise Erro(415, "Pedido inválido.")
        try: n = int(self.headers.get("Content-Length", ""))
        except ValueError: raise Erro(411, "Pedido inválido.")
        if not 0 <= n <= MAX_CORPO: raise Erro(413, "Tem coisa demais para salvar. Apague algumas atividades.")
        try: c = json.loads(self.rfile.read(n))
        except (ValueError, RecursionError): c = None
        if not isinstance(c, dict): raise Erro(400, "Pedido inválido.")
        return c

    def atender(self):
        self.novo, self.close_connection = None, True
        try:
            f = ROTAS.get((self.command, self.path.removeprefix("/api/"))) if self.path.startswith("/api/") else None
            if not f: raise Erro(404, "Não encontrado.")
            c = {} if self.command == "GET" else self.corpo()
            with closing(abrir()) as db: st, r = 200, f(self, db, c)
        except Erro as e: st, r, self.novo = e.status, e.corpo, None
        except (TimeoutError, ConnectionError): return
        except Exception as e:
            print("ERRO", self.command, type(e).__name__, "linha", e.__traceback__.tb_next and e.__traceback__.tb_next.tb_lineno, file=sys.stderr, flush=True)
            st, r, self.novo = 500, {"erro": "Algo deu errado no site. Tente de novo."}, None
        b = json.dumps(r).encode()
        self.send_response(st)
        for k, v in (("Content-Type", "application/json"), ("Content-Length", str(len(b))), ("Cache-Control", "no-store"), ("X-Content-Type-Options", "nosniff")): self.send_header(k, v)
        if self.novo: self.send_header("Set-Cookie", self.novo)
        self.end_headers(); self.wfile.write(b)

    do_GET = do_POST = do_PUT = atender


def main(a):
    if a == ["servir"]:
        preparar(); print("contas no ar", flush=True)
        ThreadingHTTPServer(("127.0.0.1", PORTA), Pedido).serve_forever()
    elif a == ["total"]:
        with closing(abrir()) as db: print(db.execute("SELECT count(*) FROM conta").fetchone()[0])
    elif a == ["copiar"]: print("cópia pronta: %s (%d contas)" % copiar())
    elif len(a) == 2 and a[0] == "conferir": print(f"cópia inteira, {conferir(a[1])} contas")
    elif len(a) == 2 and a[0] == "restaurar":
        n, antes = restaurar(a[1]); print(f"restaurado: {n} contas. O banco de antes está em {antes or '(não havia)'}")
    elif len(a) == 2 and a[0] == "link":
        with closing(abrir()) as db:
            x = db.execute("SELECT id, nome FROM conta WHERE email=?", (a[1].strip().lower(),)).fetchone()
            if not x: sys.exit("Não há conta com esse e-mail.")
            db.execute("DELETE FROM convite WHERE conta=?", (x["id"],))
            link = novo_link(db, x["id"], CONVITE)
        print(f"Conta de {x['nome']}. Vale uma vez, por 48 horas:\n{link}")
    else: sys.exit(__doc__)


if __name__ == "__main__": main(sys.argv[1:])
