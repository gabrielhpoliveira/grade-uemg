#!/usr/bin/env python3
"""Mostra se o seu ramo bate com o trabalho da outra pessoa.

  git fetch --prune && python ferramentas/conferir_ramos.py

Erro (sai com 1): nome ou destino fora do padrao, ou conflito com o destino.
Aviso: outro ramo aberto muda os mesmos arquivos. Combinem antes de juntar.
So compara o que ja tem commit. Precisa do Git 2.38 ou mais novo."""
import argparse, os, re, subprocess, sys

FIXOS = {"main", "desenvolvimento", "publicado"}
NOME = re.compile(r"(junior|gabriel)/[a-z0-9]+(-[a-z0-9]+)*")
URGENTE = re.compile(r"(junior|gabriel)/urgente-[a-z0-9-]+")


def git(*args, ok=(0,)):
    r = subprocess.run(["git", *args], capture_output=True, text=True, encoding="utf-8")
    if r.returncode not in ok:
        sys.exit(f"git {args[0]} falhou: {r.stderr.strip()}")
    return r.returncode, r.stdout.splitlines()


def arquivos(destino, ramo):
    return set(git("-c", "core.quotepath=off", "diff", "--name-only", f"{destino}...{ramo}")[1])


def conflitos(a, b):
    """Junta os dois so na memoria e devolve os arquivos em conflito."""
    codigo, linhas = git("-c", "core.quotepath=off", "merge-tree", "--write-tree", "--name-only", "--no-messages",
                         a, b, ok=(0, 1))
    return sorted({x for x in linhas[1:] if x}) if codigo else []


def erro_de_nome(ramo, destino):
    if ramo == "desenvolvimento" and destino == "main":
        return None
    if not NOME.fullmatch(ramo):
        return f'O ramo "{ramo}" deve se chamar junior/tema-curto ou gabriel/tema-curto, sem acento nem maiúscula.'
    if destino == "main" and not URGENTE.fullmatch(ramo):
        return ("Só desenvolvimento ou um ramo pessoa/urgente-tema entra na main. "
                "Mude o destino do PR para desenvolvimento.")
    return None


def conferir(ramo, destino):
    """Devolve (erros, avisos, ramos que ja podem ser apagados)."""
    base, erros, avisos, juntados = f"origin/{destino}", [], [], []
    e = erro_de_nome(ramo, destino)
    if e:
        erros.append(e)
    c = conflitos("HEAD", base)
    if c:
        erros.append(f"Conflito com {destino} em: {', '.join(c)}. Rode git merge {base} e resolva.")
    meus = arquivos(base, "HEAD")
    for ref in git("for-each-ref", "--format=%(refname)", "refs/remotes/origin")[1]:
        outro = ref.removeprefix("refs/remotes/origin/")
        if outro in FIXOS | {ramo, "HEAD"}:
            continue
        if git("merge-base", "--is-ancestor", ref, base, ok=(0, 1))[0] == 0:
            juntados.append(outro)
            continue
        comuns = meus & arquivos(base, ref)
        if comuns:
            batem = conflitos("HEAD", ref)
            fim = f" Já há conflito em: {', '.join(batem)}." if batem else " Ainda sem conflito."
            avisos.append(f"{outro} também muda: {', '.join(sorted(comuns))}.{fim}")
    return erros, avisos, juntados


def main():
    p = argparse.ArgumentParser(description="Compara o seu ramo com os outros.")
    p.add_argument("--ramo", help="padrão: o ramo atual")
    p.add_argument("--destino", default="desenvolvimento")
    a = p.parse_args()
    erros, avisos, juntados = conferir(a.ramo or git("branch", "--show-current")[1][0], a.destino)
    no_github = os.environ.get("GITHUB_ACTIONS") == "true"
    for tipo, rotulo, itens in (("error", "ERRO", erros), ("warning", "AVISO", avisos),
                                ("notice", "JÁ JUNTADO, pode apagar", juntados)):
        for i in itens:
            print(f"::{tipo}::{i if tipo != 'notice' else rotulo + ': ' + i}" if no_github else f"{rotulo}: {i}")
    if not erros and not avisos:
        print("Nenhum conflito com os ramos abertos.")
    return 1 if erros else 0


if __name__ == "__main__":
    sys.exit(main())
