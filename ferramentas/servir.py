"""Site e contas juntos no seu computador: python ferramentas/servir.py  ->  http://localhost:5178
As contas de teste ficam em .local/, fora do Git. O e-mail de senha nova nao sai: aparece no terminal."""
import os, sys
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
PORTA = int(os.environ.get("PORT", 5178))
RAIZ = Path(__file__).resolve().parent.parent
os.environ.setdefault("GRADE_BANCO", str(RAIZ / ".local" / "contas.db"))
os.environ.setdefault("GRADE_SITE", f"http://localhost:{PORTA}")
os.environ["GRADE_EMAIL"] = "grade@exemplo.com"
sys.path.insert(0, str(RAIZ / "servidor"))
import contas
contas.entregar = lambda m: print(m.get_content(), flush=True)

class Local(contas.Pedido, SimpleHTTPRequestHandler):
    origens = {f"http://localhost:{PORTA}", f"http://127.0.0.1:{PORTA}"}
    nome_biscoito, extra = "grade-local", ""  # sem HTTPS no computador
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".svg": "image/svg+xml"}
    def __init__(self, *a): SimpleHTTPRequestHandler.__init__(self, *a, directory=str(RAIZ / "site"))
    def do_GET(self): self.atender() if self.path.startswith("/api/") else SimpleHTTPRequestHandler.do_GET(self)

if __name__ == "__main__":
    if sys.argv[1:]: contas.main(sys.argv[1:])
    else:
        Path(contas.BANCO).parent.mkdir(exist_ok=True); contas.preparar(); print(f"http://localhost:{PORTA}", flush=True)
        ThreadingHTTPServer(("127.0.0.1", PORTA), Local).serve_forever()
