"""Gera site/dados/curriculo.json a partir da tabela 7.10 do PPC (paginas 38 a 42)."""
import json, pathlib
# numero | nome | tipo | teorica | pratica | creditos | pre-requisitos
P = {
1: """1|Algoritmos e Estruturas de Dados I|OBR|0|4|4|
2|Cálculo I|OBR|4|0|4|
3|Geometria Analítica e Álgebra Linear|OBR|4|0|4|
4|Introdução a Engenharia de Computação e Ética Profissional|OBR|3|0|3|
5|Metodologia Científica|OBR|3|0|3|
6|Química|OBR|3|1|4|
7|Sociologia|OBR|3|0|3|""",
2: """8|Algoritmos e Estruturas de Dados II|OBR|2|2|4|1
9|Cálculo II|OBR|4|0|4|2
10|Desenho Técnico|OBR|3|0|3|
11|Filosofia|OBR|3|0|3|
12|Física I|OBR|3|1|4|
13|Inglês Instrumental|OBR|3|0|3|
14|Leitura e Produção de Textos|OBR|3|0|3|
15|Matemática Discreta|OBR|3|0|3|""",
3: """16|Algoritmos e Estruturas de Dados III|OBR|2|2|4|8
17|Cálculo III|OBR|4|0|4|9
18|Eletiva I|EL|3|0|3|
19|Física II|OBR|3|1|4|12
20|Fundamentos de Sistemas de Informação|OBR|3|0|3|
21|Probabilidade e Estatística|OBR|3|0|3|
22|Sequências e Séries|OBR|3|0|3|9
23|Sistemas Digitais I|OBR|3|0|3|""",
4: """24|Arquitetura de Computadores I|OBR|2|2|4|1
25|Fundamentos de Mecânica dos Sólidos e Fluídos|OBR|4|0|4|3,19
26|Física III|OBR|3|1|4|
27|Equações Diferenciais|OBR|3|0|3|17
28|Métodos Numéricos Computacionais|OBR|3|0|3|1,3
29|Optativa I|OP|3|0|3|
30|Programação Orientada a Objetos I|OBR|0|4|4|1
31|Sistemas Digitais II|OBR|2|2|4|23""",
5: """32|Arquitetura de Computadores II|OBR|2|2|4|24
33|Banco de Dados|OBR|2|2|4|30
34|Circuitos Elétrico-Eletrônicos I|OBR|2|2|4|26
35|Eletiva II|EL|3|0|3|
36|Programação Orientada a Objetos II|OBR|1|2|3|30
37|Sistemas Operacionais|OBR|2|2|4|
38|Pesquisa Operacional|OBR|3|0|3|1,3""",
6: """39|Análise de Sinais e Sistemas|OBR|3|1|4|22,27
40|Circuitos Elétrico-Eletrônicos II|OBR|2|2|4|34
41|Engenharia de Software I|OBR|3|1|4|30
42|Optativa II|OP|3|0|3|
43|Organização e Recuperação da Informação|OBR|0|3|3|30
44|Redes de Computadores|OBR|2|2|4|
45|Sistemas Distribuídos|OBR|3|1|4|36,37""",
7: """46|Compiladores I|OBR|3|0|3|
47|Sistemas de Automação|OBR|2|2|4|40
48|Engenharia de Software II|OBR|3|1|4|41
49|Modelagem e Simulação|OBR|2|2|4|39
50|Optativa III|OP|3|0|3|
51|Sistemas Inteligentes I|OBR|3|0|3|
52|Estágio Supervisionado I|OBR|0|6|6|""",
8: """53|Interface Homem-Máquina|OBR|2|2|4|
54|Compiladores II|OBR|2|2|4|46
55|Optativa IV|OP|3|0|3|
56|Controle e Servomecanismo|OBR|2|2|4|49
57|Desenvolvimento Web|OBR|0|3|3|1
58|Sistemas Inteligentes II|OBR|3|1|4|51
59|Estágio Supervisionado II|OBR|0|6|6|""",
9: """60|Robótica|OBR|2|2|4|25,40
61|Metodologia Científica para Computação|OBR|3|0|3|
62|Computação Gráfica|OBR|1|2|3|1,3
63|Programação para Dispositivos Móveis|OBR|0|3|3|57
64|Trabalho de Conclusão de Curso I|OBR|3|0|3|
65|Estágio Supervisionado III|OBR|0|6|6|""",
10: """66|Administração e Empreendedorismo|OBR|3|0|3|
67|Microcontroladores, Microprocessadores e Aplicações|OBR|2|2|4|47
68|Ambiente e Ciência dos Materiais|OBR|3|0|3|
69|Optativa V|OP|3|0|3|
70|Sistemas Inteligentes III|OBR|3|1|4|
71|Trabalho de Conclusão de Curso II|OBR|3|0|3|64""",
}
# Excecoes ao padrao "periodo impar abre no 1o semestre, par no 2o".
ABRE = {7: 2, 11: 1}
EST = "O PPC prevê o estágio do 7º ao 9º período. Os três são feitos em semestres diferentes e em pelo menos duas áreas."
EL = "Disciplina de outro curso de graduação, à sua escolha. Pode ser feita em qualquer semestre com vaga."
OP = "Escolha uma da lista de optativas do curso. Pode ser feita em qualquer semestre em que houver oferta."
NOTAS = {52: EST, 59: EST, 65: EST,
  7: "Está no 1º período no PPC, mas em 2/2026 foi dada na turma do 2º período.",
  11: "Está no 2º período no PPC, mas não apareceu no horário de 2/2026. Provavelmente trocou de lugar com Sociologia.",
  22: "Quem fez a antiga Séries e Equações Diferenciais tem equivalência com esta.",
  57: "Quem já fez como optativa tem equivalência, mas precisa repor a optativa.",
  63: "Quem já fez como optativa tem equivalência, mas precisa repor a optativa."}
# Nome curto, usado onde falta espaco ("Falta AEDS I")
CURTO = {1:"AEDS I",3:"Geometria Analítica",8:"AEDS II",16:"AEDS III",24:"Arquitetura I",25:"Mecânica dos Sólidos",26:"Física III",
  27:"Eq. Diferenciais",30:"POO I",34:"Circuitos I",36:"POO II",37:"Sist. Operacionais",39:"Sinais e Sistemas",40:"Circuitos II",
  41:"Eng. de Software I",47:"Automação",49:"Modelagem",51:"Sist. Inteligentes I",57:"Des. Web",64:"TCC I"}
out = []
for p, t in P.items():
    for l in t.splitlines():
        n, nome, tipo, te, pr, cr, pre = l.split("|")
        n = int(n)
        d = dict(id=n, nome=nome, periodo=p, tipo=tipo, teorica=int(te), pratica=int(pr),
                 creditos=int(cr), horas=int(cr)*15, pre=[int(x) for x in pre.split(",") if x])
        if tipo == "OBR": d["abre"] = ABRE.get(n, 2 - p % 2)
        if n in CURTO: d["curto"] = CURTO[n]
        nota = NOTAS.get(n) or (EL if tipo == "EL" else OP if tipo == "OP" else None)
        if nota: d["nota"] = nota
        out.append(d)
assert [d["id"] for d in out] == list(range(1, 72))
assert all(x < d["id"] for d in out for x in d["pre"])
# Confere com o total do PPC: 293 creditos = disciplinas + 10 (complementares) + 27 (extensao)
assert sum(d["creditos"] for d in out) == 293 - 10 - 27, sum(d["creditos"] for d in out)
cur = dict(curso="Engenharia de Computação", unidade="UEMG Divinópolis",
  ppc=dict(titulo="PPC 2019, com a alteração da Resolução COEPE/UEMG nº 293, de 16/03/2021",
           url="https://www.uemg.br/component/phocadownload/category/2526-unidade-divinopolis?download=13440:ppc-eng-computacao-bacharelado-divinopolis-2019"),
  horariosUrl="https://www.uemg.br/ensino-divinopolis/horarios-de-aula",
  creditosMin=8, creditosMax=32, horasComplementares=150, horasExtensao=405,
  optativas=["Administração de Banco de Dados","Compatibilidade e Interferência Eletromagnética","Data Warehouse","Gerência de Projetos de Software","Gerenciamento de Redes de Computadores","Gestão da Qualidade de Software","Libras","Mineração de Dados","Otimização Computacional","Paradigmas de Programação","Projeto e Análise de Algoritmos","Redes de Alta Velocidade","Redes Neurais Artificiais","Sistemas de Tempo Real","Sistemas Embarcados","Técnicas Metaheurísticas para Otimização","Tópicos Avançados em Sistemas Operacionais","Tópicos Especiais em Engenharia de Computação"],
  disciplinas=out)
f = pathlib.Path(__file__).parent.parent / "site/dados/curriculo.json"
f.write_text(json.dumps(cur, ensure_ascii=False, indent=1), encoding="utf-8")
print("ok", len(out), "disciplinas")
