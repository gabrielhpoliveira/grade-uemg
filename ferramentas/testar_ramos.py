"""python ferramentas/testar_ramos.py"""
import os, subprocess, tempfile, unittest
from pathlib import Path
import conferir_ramos as R


class Nomes(unittest.TestCase):
    def test_nome_e_destino(self):
        for ramo, destino in (("junior/tema-curto", "desenvolvimento"), ("desenvolvimento", "main"),
                              ("gabriel/urgente-login", "main")):
            self.assertIsNone(R.erro_de_nome(ramo, destino), ramo)
        for ramo, destino in (("junior/tema", "main"), ("tema", "desenvolvimento"),
                              ("junior/Tema_x", "desenvolvimento"), ("main", "desenvolvimento")):
            self.assertIsNotNone(R.erro_de_nome(ramo, destino), ramo)


class Ramos(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup)
        self.addCleanup(os.chdir, os.getcwd()); os.chdir(t.name)
        self.git("init", "-q"); self.git("config", "user.name", "t"); self.git("config", "user.email", "t@t")
        self.git("config", "commit.gpgsign", "false")
        self.ramo("desenvolvimento", None, {"a.txt": "1\n2\n3\n4\n5\n6\n7\n8\n9\n", "b.txt": "b\n"})

    def git(self, *a):
        subprocess.run(["git", *a], check=True, capture_output=True)

    def ramo(self, nome, de, arquivos):
        if de: self.git("checkout", "-q", "--detach", f"origin/{de}")
        for f, t in arquivos.items(): Path(f).write_text(t, encoding="utf-8")
        self.git("add", "."); self.git("commit", "-q", "-m", nome)
        self.git("update-ref", f"refs/remotes/origin/{nome}", "HEAD")

    def test_avisa_mesmo_arquivo_e_conflito(self):
        self.ramo("gabriel/fim", "desenvolvimento", {"a.txt": "1\n2\n3\n4\n5\n6\n7\n8\nfim\n"})
        self.ramo("gabriel/inicio", "desenvolvimento", {"a.txt": "outro\n2\n3\n4\n5\n6\n7\n8\n9\n"})
        self.ramo("gabriel/separado", "desenvolvimento", {"b.txt": "x\n"})
        self.ramo("junior/meu", "desenvolvimento", {"a.txt": "meu\n2\n3\n4\n5\n6\n7\n8\n9\n"})
        erros, avisos, _ = R.conferir("junior/meu", "desenvolvimento")
        self.assertEqual(erros, []); self.assertEqual(len(avisos), 2)
        self.assertIn("Ainda sem conflito", avisos[0]); self.assertIn("Já há conflito em: a.txt", avisos[1])

    def test_conflito_com_o_destino_e_erro(self):
        self.git("branch", "velho")
        self.ramo("desenvolvimento", "desenvolvimento", {"b.txt": "novo\n"})
        self.git("checkout", "-q", "velho")
        Path("b.txt").write_text("meu\n", encoding="utf-8")
        self.git("commit", "-qam", "meu")
        self.assertIn("b.txt", R.conferir("junior/meu", "desenvolvimento")[0][0])

    def test_ramo_ja_juntado(self):
        self.git("update-ref", "refs/remotes/origin/gabriel/antigo", "HEAD")
        self.ramo("junior/meu", "desenvolvimento", {"b.txt": "x\n"})
        self.assertEqual(R.conferir("junior/meu", "desenvolvimento")[1:], ([], ["gabriel/antigo"]))


if __name__ == "__main__":
    unittest.main()
