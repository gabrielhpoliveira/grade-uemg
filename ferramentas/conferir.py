#!/usr/bin/env python3
"""Roda no computador tudo que o GitHub confere no PR. Use antes de cada envio.

  git fetch --prune && python ferramentas/conferir.py

Precisa de Python 3.10 ou mais novo, Node 20 ou mais novo e Git 2.38 ou mais novo.
No Windows, a sintaxe dos arquivos .sh fica so para o GitHub."""
import argparse, glob, os, subprocess, sys

PY = sys.executable
AMBIENTE = {**os.environ, "PYTHONUTF8": "1"}  # no Windows os acentos sairiam trocados


def etapas(destino):
    yield "Regras da grade e dados", ["node", "--test", "ferramentas/testes.mjs"]
    for arq in sorted(glob.glob("site/*.js")): yield f"Sintaxe de {os.path.basename(arq)}", ["node", "--check", arq]
    if os.name != "nt":
        for arq in sorted(glob.glob("vps/*.sh") + glob.glob("ferramentas/*.sh")):
            yield f"Sintaxe de {os.path.basename(arq)}", ["bash", "-n", arq]
    yield "Gerar o curriculo.json", [PY, "ferramentas/gerar_curriculo.py"]
    yield "curriculo.json igual ao gerado", ["git", "diff", "--exit-code", "--", "site/dados/curriculo.json"]
    yield "Contas", [PY, "ferramentas/testar_contas.py"]
    yield "Testes da conferência de ramos", [PY, "ferramentas/testar_ramos.py"]
    yield "Testes da conferência de estilo", [PY, "ferramentas/testar_estilo.py"]
    yield "Estilo e mensagens de commit", [PY, "ferramentas/conferir_estilo.py", "--destino", destino]
    yield "Ramos", [PY, "ferramentas/conferir_ramos.py", "--destino", destino]


def main():
    p = argparse.ArgumentParser(description="Roda todas as conferencias.")
    p.add_argument("--destino", default="desenvolvimento", help="ramo do PR")
    a = p.parse_args()
    os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    ruins = []
    for titulo, comando in etapas(a.destino):
        r = subprocess.run(comando, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, env=AMBIENTE)
        print(f"{'ok   ' if r.returncode == 0 else 'ERRO '} {titulo}", flush=True)
        saida = r.stdout.decode("utf-8", "replace").strip()
        if r.returncode: ruins.append(titulo)
        # O aviso de ramos nao e erro, mas precisa ser lido
        if r.returncode or "AVISO" in saida: print(saida, flush=True)
    print(f"Falhou: {', '.join(ruins)}." if ruins else "Pode enviar.")
    return 1 if ruins else 0


if __name__ == "__main__":
    sys.exit(main())
