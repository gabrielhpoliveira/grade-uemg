"""python ferramentas/testar_estilo.py"""
import subprocess, sys, unittest
import conferir_estilo as E


def achados(regra, texto, arq="docs/teste.md"):
    return [msg for _, msg in regra(arq, texto)]


class JavaScript(unittest.TestCase):
    def test_separa_sem_perder_nada(self):
        for arq in ("site/app.js", "site/conta.js", "site/logica.js", "ferramentas/testes.mjs"):
            with open(arq, encoding="utf-8") as f: t = f.read()
            self.assertEqual("".join(x for _, _, x in E.partes_js(t)), t, arq)

    def test_acusa(self):
        for ruim, parte in (
            ("var a = 1;", "var"),
            ("if (a == 1) b();", "==="),
            ("if (a != b) c();", "==="),
            ('f("oi");', "aspas simples"),
            ("console.log(1);", "console.log"),
            ("const meu_nome = 1;", "camelCase"),
            ("// ação\n", "sem acento"),
            ("const ação = 1;", "sem acento"),
            ("x = `<a onclick=\"f()\">`;", "onclick"),
            ("x = `${a == 1 ? 'b' : 'c'}`;", "==="),
            ("eval('1');", "eval"),
        ):
            self.assertTrue(any(parte in m for m in achados(E.javascript, ruim)), ruim)

    def test_aceita(self):
        for bom in (
            "if (a == null) b();",
            "const a = b === c;",
            "f(\"d'água\");",
            "x = 'var a == 1';",
            "const f = a => a >= 1;",
            "s.replace(/[&<>\"']/g, c => c);",
            "// so console.log aqui\n",
            "x = `é ${y ? `var ${z}` : ''} == \"a\"`;",
            "const A_B = 1; // tudo certo",
            "a = b / c / d; e = \"f'\";",
        ):
            self.assertEqual(achados(E.javascript, bom), [], bom)

    def test_linha_certa(self):
        self.assertEqual([n for n, _ in E.javascript("a.js", "const a = `x\ny`;\n/* z\n */\nvar b;\n")], [5])


class Python(unittest.TestCase):
    def test_acusa(self):
        for ruim, parte in (
            ("import requests\n", "dependência"),
            ("def MeuNome(): pass\n", "minúsculas"),
            ("a = 'b'\n", "aspas duplas"),
            ("class minha_classe: pass\n", "maiúscula"),
            ("try: a()\nexcept: pass\n", "except"),
            ("from os import *\n", "import *"),
            ("p.write_text(t)\n", "encoding"),
            ("# ação\n", "sem acento"),
            ("a = (\n", "sintaxe"),
        ):
            self.assertTrue(any(parte in m for m in achados(E.python, ruim, "ferramentas/x.py")), ruim)

    def test_aceita(self):
        bom = "import json, conferir_ramos\n\n\ndef do_GET(): return f\"{', '.join(a)}\" + 'diz \"oi\"'\n"
        self.assertEqual(achados(E.python, bom, "ferramentas/x.py"), [])


class Documentos(unittest.TestCase):
    def test_acusa(self):
        for ruim, parte in (
            ("Sem título\n", "nível 1"),
            ("# A\n\n### B\n", "pule"),
            ("# A.\n", "ponto"),
            ("# A\ntexto\n", "em branco"),
            ("# A\n\n* b\n", "hífen"),
            ("# A\n\n```\nx\n```\n", "linguagem"),
            ("# A\n\nb \u2014 c\n", "travessão"),
            ("# A\n\nfeito \u2705\n", "emoji"),
            ("# A\n\n[b](nada.md)\n", "quebrado"),
            ("# A\n\n[b](#nada)\n", "não existe"),
        ):
            self.assertTrue(any(parte in m for m in achados(E.markdown, ruim)), ruim)

    def test_aceita(self):
        bom = "# A\n\n[B](#decisões-em-aberto) e [guia](../CONTRIBUTING.md)\n\n"
        bom += "## Decisões em aberto\n\n```sh\n# nada\n```\n"
        self.assertEqual(achados(E.markdown, bom), [])

    def test_diario(self):
        certo = "# A\n\n- Pessoa: Junior\n- Situação: pronto\n- Arquivos reservados: `site/`\n"
        certo += "".join(f"\n## {s}\n\nTexto.\n" for s in E.SECOES_DIARIO)
        arq = "docs/equipe/diario/2026-12-22-junior-tema.md"
        self.assertEqual(achados(E.markdown, certo, arq), [])
        self.assertTrue(achados(E.markdown, certo.replace("## Por quê", "## Motivo"), arq))
        self.assertTrue(achados(E.markdown, certo.replace("- Pessoa: Junior\n", ""), arq))
        self.assertTrue(achados(E.markdown, certo, "docs/equipe/diario/tema.md"))

    def test_tarefa_tem_tamanho(self):
        self.assertTrue(achados(E.markdown, "# Tarefas\n\n- Fazer algo\n", "docs/equipe/TAREFAS.md"))
        self.assertEqual(achados(E.markdown, "# Tarefas\n\n- `média` Fazer algo\n", "docs/equipe/TAREFAS.md"), [])


class Resto(unittest.TestCase):
    def test_geral(self):
        for ruim in (b"a\r\n", b"\ta\n", b"a \n", b"a", b"a\n\n", b"\xff\n", b"\xef\xbb\xbfa\n"):
            self.assertTrue(list(E.geral("a.js", ruim)), ruim)
        self.assertEqual(list(E.geral("a.js", b"a\n")), [])
        self.assertEqual(list(E.geral("site/dados/curriculo.json", b"{}")), [])

    def test_nomes(self):
        for bom in (
            "site/app.js",
            "ferramentas/testar_contas.py",
            "docs/outros-cursos.md",
            "docs/equipe/diario/_modelo.md",
            ".gitignore",
        ):
            self.assertEqual(list(E.nome(bom)), [], bom)
        for ruim in (
            "site/MinhaTela.js",
            "docs/horário.md",
            "docs/meu arquivo.md",
            "site/minha_tela.js",
            "ferramentas/meu-script.py",
        ):
            self.assertTrue(list(E.nome(ruim)), ruim)

    def test_cor_so_no_root(self):
        self.assertEqual(E.cores_soltas(":root{\n--a:#fff;\n}\n.b{color:var(--a)}\n.c{color:#000}\n"), [5])

    def test_workflow_e_shell(self):
        self.assertEqual(len(achados(E.workflow,
            "jobs:\n  a:\n    runs-on: x\n    steps:\n      - uses: a/b@main\n")), 3)
        self.assertEqual(len(achados(E.shell, "echo oi\n")), 2)

    def test_commit(self):
        for bom in (
            "Adiciona o simulador de horas",
            "Corrige o login",
            "Inclui a ficha",
            "Reduz o tempo",
            "Merge pull request #7",
            "Remove o aviso\n\nEle repetia o texto da tela.",
        ):
            self.assertIsNone(E.problema_no_commit(bom), bom)
        for ruim in (
            "adiciona algo",
            "Adicionando algo",
            "Adicionar algo",
            "fix: algo",
            "Update README.md",
            "Ajusta algo.",
            "Ajusta " + "a" * 70,
            "Ajusta algo\nsem linha",
            "Ajusta algo\n\nCo-authored-by: X <x@x>",
        ):
            self.assertIsNotNone(E.problema_no_commit(ruim), ruim)

    def test_repositorio_esta_no_padrao(self):
        r = subprocess.run([sys.executable, "ferramentas/conferir_estilo.py", "--sem-commits"], capture_output=True)
        self.assertNotIn(b"Traceback", r.stderr)


if __name__ == "__main__":
    unittest.main()
