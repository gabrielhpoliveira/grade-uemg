"""Converte os PDFs de horario da UEMG em dados do site.

Uso: python ferramentas/importar_horario.py 2027/1 matutino.pdf noturno.pdf
Correcoes manuais (celulas que o PDF mescla): ferramentas/correcoes-2027-1.json
  [{"turno":"noturno","periodo":4,"dia":4,"hora":"22:05","texto":"Disciplina\\nProfessor"}]
Dias: 1=segunda ... 6=sabado. Precisa de: pip install pymupdf
"""
import json, pathlib, re, sys, unicodedata
import pymupdf
raiz = pathlib.Path(__file__).parent.parent
sem, *pdfs = sys.argv[1:]
if not re.fullmatch(r"20\d\d/[12]", sem) or len(pdfs) != 2: sys.exit(__doc__)
slug = sem.replace("/", "-")
dados = raiz / "site/dados"
cur = json.loads((dados / "curriculo.json").read_text(encoding="utf-8"))
def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = s.replace("orientada de objetos", "orientada a objetos").replace("ciencias dos materiais", "ciencia dos materiais")
    return re.sub(r"[^a-z0-9]+", " ", s).strip()
nomes = sorted(((norm(d["nome"]), d["id"]) for d in cur["disciplinas"] if d["tipo"] == "OBR"), key=lambda x: -len(x[0]))
hora = re.compile(r"^(\d{1,2})\s*:?\s*(\d\d)\s*:?$")
celulas = []
for turno, pdf in zip(("matutino", "noturno"), pdfs):
    periodo = sala = None
    for pg in pymupdf.open(pdf):
        m = re.search(r"(\d+)\s*[º°o]\s*PER[IÍ]ODO\s*-?\s*SALA\s*(\w+)", pg.get_text())
        if m: periodo, sala = int(m[1]), m[2]
        for t in pg.find_tables().tables:
            for r in t.extract():
                r = [(c or "").strip() for c in r]
                h1 = hora.match(r[0]) if r else None
                if len(r) > 5 and h1:
                    for dia in range(1, 6):
                        if r[dia] and "INTERVALO" not in r[dia]:
                            celulas.append([turno, periodo, sala, dia, f"{int(h1[1])}:{h1[2]}", r[dia]])
                h2 = hora.match(r[6].replace("\n", " ")) if len(r) > 7 else None
                if h2 and r[7] and "INTERVALO" not in r[7]:
                    celulas.append([turno, periodo, sala, 6, f"{int(h2[1])}:{h2[2]}", r[7]])
fc = pathlib.Path(__file__).parent / f"correcoes-{slug}.json"
if fc.exists():
    cs = json.loads(fc.read_text(encoding="utf-8"))
    chave = {(c["turno"], c["periodo"], c["dia"], c["hora"]) for c in cs}
    salas = {(c[0], c[1]): c[2] for c in celulas}
    celulas = [c for c in celulas if (c[0], c[1], c[3], c[4]) not in chave]
    celulas += [[c["turno"], c["periodo"], salas[c["turno"], c["periodo"]], c["dia"], c["hora"], c["texto"]] for c in cs if c["texto"]]
def identifica(txt):
    n = norm(txt)
    if n.startswith("optativa"): return "OP", None
    for nome, i in nomes:
        if n.startswith(nome + " ") or n == nome: return i, nome
    return None, None
# 1a passada: professores das obrigatorias; servem para separar titulo e professor nas optativas
profs, itens, falhas = set(), [], []
for c in celulas:
    txt = re.sub(r"\s+", " ", c[5]).strip(" .")
    i, nome = identifica(txt)
    if i is None: falhas.append(c); continue
    if i != "OP":
        ps = txt.split(" "); k = 1
        while norm(" ".join(ps[:k])) != nome: k += 1
        resto = re.sub(r"^[\s-]*(Teoria|Prática)?\s*", "", " ".join(ps[k:])).strip(" -")
        tm = re.match(r"\((\w)\)\s*(.*)", resto)
        profs.add(tm[2] if tm else resto); itens.append([c, i, None, tm[2] if tm else resto, tm[1] if tm else ""])
    else: itens.append([c, i, txt, None, ""])
for it in itens:
    if it[1] == "OP":
        txt = it[2]; alt = "(*)" in txt
        p = next((p for p in sorted(profs, key=len, reverse=True) if p and txt.endswith(p)), "")
        t = txt[:len(txt)-len(p)] if p else txt
        t = re.sub(r"^Optativa\s+[IVX]*", "", t).replace("(*)", "").strip(" -")
        it[2], it[3], it[4] = t or "Tema não informado", p, ""
        it.append(alt)
turmas = {}
for it in itens:
    c, i, tit, prof, letra = it[:5]
    k = (c[0], c[1], str(i), norm(tit or ""), letra)
    t = turmas.setdefault(k, dict(disciplina=i, turno=c[0], periodo=c[1], sala=c[2], professor=prof, aulas=[]))
    if tit: t["titulo"] = tit
    if letra: t["turma"] = letra
    a = [c[3], c[4]]
    if a not in t["aulas"]: t["aulas"].append(a)
    if len(it) > 5 and it[5]: t["obs"] = "Parte das aulas só em datas específicas. Confira o PDF."
lista = list(turmas.values())
for n, t in enumerate(lista, 1):
    t["id"] = f"{slug}-{t['turno'][0]}{t['periodo']}-{t['disciplina']}-{n}"
    t["aulas"].sort(key=lambda a: (a[0], int(a[1].replace(":", ""))))
(dados / f"horario-{slug}.json").write_text(json.dumps(dict(semestre=sem, turmas=lista), ensure_ascii=False, indent=1), encoding="utf-8")
fs = dados / "semestres.json"
ss = json.loads(fs.read_text(encoding="utf-8")) if fs.exists() else []
fs.write_text(json.dumps(sorted(set(ss) | {sem})), encoding="utf-8")
print(f"{len(lista)} turmas, {sum(len(t['aulas']) for t in lista)} aulas em {sem}")
for f in falhas: print("NAO RECONHECI:", f)
