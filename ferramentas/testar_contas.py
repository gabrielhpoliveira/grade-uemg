"""python ferramentas/testar_contas.py: testa as contas com um banco descartavel."""
import http.client, json, os, sys, tempfile, threading, time, unittest
from pathlib import Path
T = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
os.environ["GRADE_BANCO"] = os.path.join(T.name, "t.db")
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "servidor"))
import contas
from contextlib import closing
from http.server import ThreadingHTTPServer
contas.preparar()
srv = ThreadingHTTPServer(("127.0.0.1", 0), contas.Pedido); threading.Thread(target=srv.serve_forever, daemon=True).start()
SENHA = "uma senha boa"

class Nav:
    """Um navegador: guarda o cookie entre os pedidos."""
    def __init__(self, ip="1.1.1.1"): self.c, self.ip, self.set = "", ip, ""
    def __call__(self, met, rota, corpo=None, bruto=None, **h):
        k = http.client.HTTPConnection("127.0.0.1", srv.server_port, timeout=20)
        cab = {"Origin": contas.SITE, "Content-Type": "application/json", "Cookie": self.c, "X-Forwarded-For": self.ip, **{a.replace("_", "-"): b for a, b in h.items()}}
        k.request(met, "/api/" + rota, bruto if bruto is not None else None if met == "GET" else json.dumps(corpo or {}), cab)
        r = k.getresponse(); self.set = r.getheader("Set-Cookie") or ""
        if self.set: self.c = self.set.split(";")[0]
        return r.status, json.loads(r.read())
    def criar(self, email): return self("POST", "criar", dict(nome="Ana Teste", email=email, senha=SENHA))

class Contas(unittest.TestCase):
    def setUp(self): contas.freio.t.clear()
    def test_ciclo(self):
        n = Nav(); st, r = n.criar(" Ana@Exemplo.com ")
        self.assertEqual((st, r["email"], r["dados"], r["versao"]), (200, "ana@exemplo.com", None, 0))
        for x in ("HttpOnly", "Secure", "SameSite=Strict", "__Host-"): self.assertIn(x, n.set)
        self.assertEqual(n("PUT", "dados", dict(conta=r["id"], versao=0, dados={"a": 1})), (200, {"versao": 1}))
        o = Nav(); self.assertEqual(o("POST", "entrar", dict(email="ana@exemplo.com", senha=SENHA))[1]["dados"], {"a": 1})
        self.assertEqual(n("POST", "sair")[0], 200); self.assertEqual(n("GET", "eu")[0], 401); self.assertEqual(o("GET", "eu")[0], 200)
    def test_token_deixa_de_valer_ao_sair(self):
        n = Nav(); n.criar("sair@x.com"); velho = n.c; n("POST", "sair"); n.c = velho
        self.assertEqual(n("GET", "eu")[0], 401)
    def test_conflito_nao_sobrescreve(self):
        n = Nav(); i = n.criar("conf@x.com")[1]["id"]
        n("PUT", "dados", dict(conta=i, versao=0, dados={"v": 1}))
        st, r = n("PUT", "dados", dict(conta=i, versao=0, dados={"v": 2}))
        self.assertEqual((st, r["dados"], r["versao"]), (409, {"v": 1}, 1))
    def test_um_aluno_nao_mexe_no_outro(self):
        a, b = Nav(), Nav(); ia = a.criar("a@x.com")[1]["id"]; b.criar("b@x.com")
        self.assertEqual(b("PUT", "dados", dict(conta=ia, versao=0, dados={}))[0], 403)
        self.assertIsNone(a("GET", "eu")[1]["dados"])
    def test_email_repetido_e_senha_errada(self):
        Nav().criar("rep@x.com"); self.assertEqual(Nav().criar("REP@x.com")[0], 409)
        a = Nav()("POST", "entrar", dict(email="rep@x.com", senha="errada!!")); b = Nav()("POST", "entrar", dict(email="nada@x.com", senha="errada!!"))
        self.assertEqual(a, b); self.assertEqual(a[0], 403)
    def test_campos_ruins(self):
        n = Nav(); ok = dict(nome="Ana", email="z@x.com", senha=SENHA)
        for m in (dict(senha="curta"), dict(senha="12345678"), dict(senha="aaaaaaaaaa"), dict(email="semarroba"), dict(email=["x"]), dict(nome=" "), dict(nome="a\u202eb"), dict(nome="ab\ud800"), dict(senha=None)):
            self.assertEqual(n("POST", "criar", {**ok, **m})[0], 400, m)
    def test_origem_tipo_e_tamanho(self):
        n = Nav(); i = n.criar("csrf@x.com")[1]["id"]; c = dict(conta=i, versao=0, dados={})
        self.assertEqual(n("PUT", "dados", c, Origin="https://portfolio.gabrielhpo.duckdns.org")[0], 403)
        self.assertEqual(n("PUT", "dados", c, Content_Type="text/plain")[0], 415)
        self.assertEqual(n("PUT", "dados", bruto="", Content_Length="999999")[0], 413)
        self.assertEqual(n("PUT", "dados", bruto="[" * 50000)[0], 400)
        self.assertEqual(n("GET", "../contas.db")[0], 404)
    def test_limite_por_email_nao_trava_a_sala(self):
        Nav().criar("alvo@x.com"); Nav().criar("colega@x.com"); r = [Nav()("POST", "entrar", dict(email="alvo@x.com", senha="errada!!"))[0] for _ in range(11)]
        self.assertEqual(r, [403] * 10 + [429])
        self.assertEqual(Nav()("POST", "entrar", dict(email="colega@x.com", senha=SENHA))[0], 200)
        self.assertEqual(Nav("2.2.2.2")("POST", "entrar", dict(email="alvo@x.com", senha=SENHA))[0], 200)
    def test_trocar_senha_derruba_outros(self):
        a, b = Nav(), Nav(); a.criar("troca@x.com"); b("POST", "entrar", dict(email="troca@x.com", senha=SENHA))
        self.assertEqual(a("POST", "senha", dict(senha="errada!!", nova="outra senha"))[0], 403)
        self.assertEqual(a("POST", "senha", dict(senha=SENHA, nova="outra senha"))[0], 200)
        self.assertEqual((a("GET", "eu")[0], b("GET", "eu")[0]), (200, 401))
        self.assertEqual(Nav()("POST", "entrar", dict(email="troca@x.com", senha=SENHA))[0], 403)
    def test_link_vale_uma_vez(self):
        import io, contextlib
        Nav().criar("link@x.com"); s = io.StringIO()
        with contextlib.redirect_stdout(s): contas.main(["link", "LINK@x.com"])
        t = s.getvalue().strip().split("#senha=")[1]
        self.assertEqual(Nav()("POST", "senha-link", dict(token=t, senha="curta"))[0], 400)  # erro de digitacao nao gasta o link
        self.assertEqual(Nav()("POST", "senha-link", dict(token=t, senha="senha nova!"))[0], 200)
        self.assertEqual(Nav()("POST", "senha-link", dict(token=t, senha="senha nova!"))[0], 403)
        self.assertEqual(Nav()("POST", "entrar", dict(email="link@x.com", senha="senha nova!"))[0], 200)
    def test_apagar_some_com_tudo(self):
        n = Nav(); i = n.criar("some@x.com")[1]["id"]
        self.assertEqual(n("POST", "apagar", dict(senha="errada!!"))[0], 403); self.assertEqual(n("POST", "apagar", dict(senha=SENHA))[0], 200)
        with closing(contas.abrir()) as db:
            for q in ("SELECT count(*) FROM conta WHERE id=?", "SELECT count(*) FROM sessao WHERE conta=?"): self.assertEqual(db.execute(q, (i,)).fetchone()[0], 0)
    def test_senha_nao_fica_legivel(self):
        Nav().criar("hash@x.com")
        with closing(contas.abrir()) as db: self.assertNotIn(SENHA, db.execute("SELECT senha FROM conta WHERE email='hash@x.com'").fetchone()[0])
    def test_sessao_vencida(self):
        n = Nav(); i = n.criar("velha@x.com")[1]["id"]
        with closing(contas.abrir()) as db: db.execute("UPDATE sessao SET vence=? WHERE conta=?", (int(time.time()) - 1, i))
        self.assertEqual(n("GET", "eu")[0], 401)

if __name__ == "__main__": unittest.main()
