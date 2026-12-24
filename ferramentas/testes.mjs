// node --test ferramentas/testes.mjs
import { spawnSync } from 'node:child_process';
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as L from '../site/logica.js';
import * as O from '../site/offline.js';
import * as R from '../site/relatorio.js';
import * as P from '../site/planilha.js';
import * as A from '../site/arquivos.js';
import * as T from '../site/atividades.js';
import { crc32, criarZip, lerZip } from '../site/zip.js';
import { deflateRawSync } from 'node:zlib';
const le = f => JSON.parse(fs.readFileSync(new URL('../site/dados/' + f, import.meta.url)));
const cur = le('curriculo.json'), h = le('horario-2026-2.json'), ix = L.indexar(cur);
const ate = p => Object.fromEntries(cur.disciplinas.filter(d => d.periodo <= p).map(d => [d.id, 'feita']));
test('calouro: AEDS I liberada, AEDS II travada', () => { assert.equal(L.situacao(ix, {}, 1), 'liberada'); assert.equal(L.situacao(ix, {}, 8), 'travada'); });
test('cursando ainda nao libera', () => { assert.equal(L.situacao(ix, { 1: 'cursando' }, 8), 'travada'); assert.equal(L.situacao(ix, { 1: 'feita' }, 8), 'liberada'); });
test('dois pre-requisitos exigem os dois', () => { assert.deepEqual(L.faltando(ix, { 36: 'feita' }, 45), [37]); assert.equal(L.situacao(ix, { 36: 'feita', 37: 'feita' }, 45), 'liberada'); });
test('fechar semestre', () => assert.deepEqual(L.fechar({ 1: 'feita', 8: 'cursando', 9: 'cursando' }, new Set([9])), { 1: 'feita', 8: 'feita' }));
test('semestres', () => { assert.equal(L.proximoSemestre('2026/2'), '2027/1'); assert.equal(L.proximoSemestre('2027/1'), '2027/2'); assert.equal(L.semestreDaData(new Date(2026, 11, 21)), '2026/2'); });
test('oferta', () => {
  assert.equal(L.oferta(ix.get(16), '2027/1', null), 'sim'); assert.equal(L.oferta(ix.get(9), '2027/1', null), 'outro');
  assert.equal(L.oferta(ix.get(7), '2026/2', h), 'sim'); assert.equal(L.oferta(ix.get(71), '2026/2', h), 'fora'); assert.equal(L.oferta(ix.get(18), '2026/2', h), 'sim');
});
test('conflitos', () => {
  const t = (i, tu) => h.turmas.find(x => x.disciplina === i && x.turno === tu);
  assert.ok(L.conflitos([[8, t(8, 'noturno')], [30, t(30, 'noturno')]]).length);
  assert.equal(L.conflitos([[9, t(9, 'noturno')], [15, t(15, 'noturno')]]).length, 0);
});
test('horario oficial de cada periodo nao se choca (fora estagio e optativa)', () => {
  for (const tu of ['matutino', 'noturno']) for (const p of [2, 4, 6, 8, 10])
    assert.deepEqual(L.conflitos(h.turmas.filter(t => t.turno === tu && t.periodo === p && t.disciplina !== 'OP' && t.disciplina !== 59).map(t => [t.disciplina, t])), [], tu + p);
});
test('minimo de semestres', () => {
  // Calculo I, II, III, Eq. Diferenciais, Sinais (6o), Modelagem, Controle = 8 semestres
  assert.deepEqual(L.minimoSemestres(ix, {}, '2026/2'), { semestres: 8, cadeia: [2, 9, 17, 27, 39, 49, 56] });
  assert.equal(L.minimoSemestres(ix, ate(10), '2026/2').semestres, 0);
  assert.equal(L.minimoSemestres(ix, ate(8), '2026/2').semestres, 2);
  const r = L.minimoSemestres(ix, { ...ate(8) }, '2027/1'); assert.equal(r.semestres, 3);
});
test('toda disciplina do horario existe', () => h.turmas.forEach(t => assert.ok(t.disciplina === 'OP' || ix.has(t.disciplina))));
const tab = le('atividades.json'), conta = l => L.contarHoras(tab, l.map(([tipo, horas], id) => ({ id, tipo, horas })));
test('horas: percentual e limite do tipo', () => {
  assert.deepEqual(conta([['e6', 10], ['e6', 10]]).vale, { 0: 8, 1: 2 }); // 80% ate 10 h
  assert.equal(conta([['p2', 2]]).ac, 20); assert.equal(conta([['x6', 10]]).ext, 7); assert.equal(conta([]).ac, 0);
});
test('horas: cada modalidade vale no maximo 90 h', () => {
  const r = conta([['n1', 100], ['n2', 100], ['n3', 100], ['v1', 30]]);
  assert.equal(r.noGrupo.ens, 90); assert.equal(r.ac, 120); assert.equal(r.ext, 0);
});
test('tabela de atividades consistente', () => {
  assert.equal(new Set(tab.tipos.map(t => t.id)).size, tab.tipos.length);
  tab.tipos.forEach(t => assert.ok(tab.grupos.some(g => g.id === t.grupo) && t.pct > 0 && t.pct <= 100, t.id));
});
const PRECISA = { ac: 150, ext: 405 }, feito = (...l) => l.map((a, i) => ({ id: `a${i}`, nome: 'x', ...a }));
test('horas: a tela sabe por que cortou', () => {
  const as = feito({ tipo: 'e8', horas: 200 }, { tipo: 'e8', horas: 50 }, { tipo: 'e3', horas: 10 });
  const r = L.contarHoras(tab, as);
  assert.deepEqual(r.vale, { a0: 20, a1: 0, a2: 10 });
  const t = tab.tipos.find(x => x.id === 'e8'), g = tab.grupos.find(x => x.id === 'ext');
  assert.equal(T.explicarConta(t, g, { horas: 200 }, 20, r.passos.a0),
    '20% de 200 h = 40 h, mas o limite desse tipo é 20 h.');
  assert.match(T.explicarConta(t, g, { horas: 50 }, 0, r.passos.a1), /já chegou ao limite de 20 h/);
  assert.equal(r.passos.a2.limite, null);
});
test('horas: o que a coordenacao aceitou substitui a estimativa, e a recusada nao conta', () => {
  const r = L.contarHoras(tab, feito({ tipo: 'e8', horas: 100 },
    { tipo: 'e8', horas: 100, situacao: 'validada', validadas: 15 }, { tipo: 'n1', horas: 50, situacao: 'recusada' }));
  assert.deepEqual(r.vale, { a0: 5, a1: 15, a2: 0 }); assert.equal(r.validadas.ac, 15);
  assert.equal(L.contarHoras(tab, feito({ tipo: 'n5', horas: 40, situacao: 'validada' })).validadas.ac, 32);
});
test('horas: a mesma atividade pode contar tambem na extensao do curso', () => {
  const r = L.contarHoras(tab, feito({ tipo: 'e1', horas: 100, tambem: 'x1' }));
  assert.equal(r.ac, 10); assert.equal(r.ext, 100);
  const as = feito({ tipo: 'x1', horas: 100, tambem: 'e1', fora: true });
  assert.equal(L.contarHoras(tab, as).ac, 10); assert.equal(L.pendenciasHoras(tab, as, PRECISA).fora, 10);
});
test('horas: 150 h sem pesquisa e sem horas fora ainda tem pendencia', () => {
  const as = feito({ tipo: 'e3', horas: 40, fora: false, link: 'x' }, { tipo: 'e5', horas: 100, fora: false },
    { tipo: 'n1', horas: 100, fora: false, data: '2015-05-01' }, { tipo: 'n2', horas: 100 });
  const p = L.pendenciasHoras(tab, as, PRECISA, '2024/1');
  assert.deepEqual(p.vazias, ['pes']); assert.equal(p.faltaFora, 30); assert.deepEqual(p.antes, ['a2']);
  assert.deepEqual(p.semComprovante, ['a1', 'a2', 'a3']); assert.deepEqual(p.semLugar, ['a3']);
  assert.equal(p.ac, 10); assert.equal(p.extensaoDispensada, false);
  assert.ok(L.pendenciasHoras(tab, [], PRECISA, '2019/2').extensaoDispensada);
});
test('horas: procurar o tipo por palavra do dia a dia, sem acento e no plural', () => {
  const acha = s => L.procurarTipos(tab, s).map(t => t.id);
  assert.deepEqual(acha('hackathon'), ['n3']); assert.ok(acha('estagio').includes('n1'));
  assert.ok(acha('Palestras').includes('e6')); assert.ok(acha('curso online').includes('n5'));
  assert.equal(acha('').length, tab.tipos.length); assert.deepEqual(acha('xyz'), []);
  assert.deepEqual(acha('estagio não obrigatório'), ['n1']); assert.ok(!acha('curso').includes('x8'));
});
test('horas: sugere so tipo que ainda tem espaco', () => {
  const l = L.tiposComEspaco(tab, conta([['n1', 100], ['n2', 100], ['x1', 100]]), 'ac');
  assert.ok(!l.some(x => x.t.id === 'n1')); assert.equal(l.find(x => x.t.id === 'n3').livre, 10);
  assert.ok(l.every(x => x.g.conta === 'ac'));
});
test('plano sugerido nao empurra a formatura de quem repete Calculo II', () => {
  const st = {}, H26 = { '2026/2': h }, op = { turno: 'noturno', teto: 32 };
  for (const d of cur.disciplinas) if (d.periodo <= 3 && ![9, 17, 22].includes(d.id)) st[d.id] = 'feita';
  for (const i of [24, 25, 26, 28, 29, 30, 31]) st[i] = 'feita';
  const min = L.formaturaMaisCedo(ix, st, '2026/2', H26, op);
  const antes = L.sugerir(ix, st, '2027/1', null, { ...op, objetivo: 'regular' });
  assert.ok(L.fimComPlano(ix, st, '2026/2', [...antes.plano.keys()], H26, op) > min);
  for (const objetivo of ['regular', 'maximo', 'leve', 'equilibrado']) {
    const r = L.sugerirNoPrazo(ix, st, '2026/2', H26, { ...op, objetivo });
    assert.equal(L.fimComPlano(ix, st, '2026/2', [...r.plano.keys()], H26, op), min, objetivo);
  }
});
test('hora do fim da aula e aulas seguidas', () => {
  assert.equal(L.fimDaAula('18:30'), '19:20'); assert.equal(L.fimDaAula('22:05'), '22:55');
  assert.ok(L.emSeguida('19:20', '20:25')); assert.ok(!L.emSeguida('11:25', '18:30'));
});
test('choque: sugere so a troca que nao cria outro', () => {
  const de = (i, tu) => h.turmas.find(t => t.disciplina === i && t.turno === tu);
  const minhas = [[8, de(8, 'noturno')], [30, de(30, 'noturno')]], r = L.trocaQueResolve(ix, minhas, h, [8, 30]);
  if (r) assert.equal(L.conflitos(minhas.map(([i, t]) => [i, i === r.id ? r.turma : t])).length, 0);
  assert.equal(L.trocaQueResolve(ix, minhas, { turmas: [] }, [8, 30]), null);
});
test('arquivos: procura tambem pelo nome da materia', () => {
  const l = [{ titulo: 'lista', nome: 'a.pdf', nota: '', materia: 26, data: '' }], nomeDe = i => ix.get(i)?.nome || '';
  assert.equal(A.filtrar(l, { busca: 'física iii' }, nomeDe).length, 1);
  assert.equal(A.filtrar(l, { busca: 'química' }, nomeDe).length, 0);
  for (const busca of ['fisica 3', 'trabalho', 'FÍSICA']) {
    assert.equal(A.filtrar([{ ...l[0], classe: 'trabalho' }], { busca }, nomeDe).length, 1, busca);
  }
  assert.equal(A.filtrar([{ ...l[0], nome: 'x2026.pdf', materia: 0 }], { busca: '2' }, nomeDe).length, 0);
});
test('arquivos: procura pela sigla e acha os que estao sem materia', () => {
  const poo = cur.disciplinas.find(d => d.nome === 'Programação Orientada a Objetos I');
  const l = [{ titulo: 'arvore', nome: 'a.c', nota: '', materia: poo.id, data: '' },
    { titulo: 'b', nome: 'b', materia: 0 }];
  const nomes = i => i ? A.nomesDe(ix.get(i)).join(' ') : '';
  assert.deepEqual(A.filtrar(l, { busca: 'poo' }, nomes).map(a => a.titulo), ['arvore']);
  assert.deepEqual(A.filtrar(l, { materia: -1 }, nomes).map(a => a.titulo), ['b']);
});
test('turno: o espaco da semana sai do horario publicado', () => {
  const { semana, sabado } = L.espacoDoTurno({ '2026/2': h }, 'noturno');
  assert.equal(semana, 25); assert.equal(sabado, 6);
  assert.deepEqual(L.espacoDoTurno({}, 'noturno'), { semana: 0, sabado: 0 });
});
test('arquivos: sugere a materia pelo nome do arquivo', () => {
  const acha = n => ix.get(A.adivinharMateria(n, cur.disciplinas))?.nome;
  assert.equal(acha('P1_fisica3_2026.pdf'), 'Física III'); assert.equal(acha('prova calculo 2.pdf'), 'Cálculo II');
  assert.equal(acha('Lista 1 Fisica III.pdf'), 'Física III'); assert.equal(acha('foto.jpg'), undefined);
  assert.equal(acha('trab POO 1.pdf'), 'Programação Orientada a Objetos I');
  assert.equal(acha('EDO lista.pdf'), 'Equações Diferenciais');
  assert.equal(acha('slides sistemas digitais.pdf'), undefined);
  const sd2 = cur.disciplinas.find(d => d.nome === 'Sistemas Digitais II').id;
  assert.equal(A.adivinharMateria('slides sistemas digitais.pdf', cur.disciplinas, new Set([sd2])), sd2);
  assert.equal(A.adivinharMateria('resumo SD2.pdf', cur.disciplinas, new Set([sd2])), sd2);
  assert.equal(A.adivinharClasse('P2 Cálculo 3.pdf'), 'prova');
  assert.equal(A.adivinharClasse('trab POO.pdf'), 'trabalho');
  assert.equal(A.adivinharClasse('declaração de matrícula.pdf'), 'documento');
});
test('atividade: dado antigo continua igual e campo estranho sai', () => {
  const tipoDe = new Map(tab.tipos.map(t => [t.id, t])), limpa = a => T.limparAtividade(a, tipoDe, () => 'novo');
  const antiga = { id: 'abc', tipo: 'e8', nome: 'EJ', horas: 20, data: '2025-01-01', link: 'https://a.com/' };
  assert.deepEqual(limpa(antiga), antiga);
  assert.deepEqual(limpa({ ...antiga, fora: 'sim', situacao: 'toString', tambem: 'n1', arquivos: ['<b>'] }), antiga);
  assert.equal(limpa({ ...antiga, situacao: 'validada', validadas: '' }).validadas, undefined);
  assert.equal(limpa({ ...antiga, situacao: 'validada', validadas: 0 }).validadas, 0);
  assert.equal(limpa({ ...antiga, nome: ' ' }), null);
});
test('link: so endereco da web', () => {
  assert.equal(L.linkSeguro('drive.google.com/x'), 'https://drive.google.com/x'); assert.equal(L.linkSeguro('http://a.com'), 'http://a.com/');
  for (const s of ['javascript:alert(1)', ' JaVaScRiPt:alert(1)', 'data:text/html,x', 'java\nscript:alert(1)', 'nada', '', null]) assert.equal(L.linkSeguro(s), '', String(s));
});
test('manha e noite tem as mesmas materias no horario (fora estagio e optativa)', () => {
  const de = t => [...new Set(h.turmas.filter(x => x.turno === t && x.disciplina !== 'OP' && x.disciplina !== 59).map(x => x.disciplina))].sort((a, b) => a - b);
  assert.deepEqual(de('matutino'), de('noturno'));
});
const SITE = new URL('../site/', import.meta.url), texto = f => fs.readFileSync(new URL(f, SITE), 'utf8');
test('arquivo sem internet leva tudo dentro e nao se conecta a nada', () => {
  const s = O.montarArquivo({
    html: texto('index.html'), css: texto('estilo.css'), icone: texto('icone.svg'),
    modulos: Object.fromEntries(O.MODULOS.map(m => [m, texto(m)])), dados: { arquivos: { a: '</script>' } },
  });
  assert.ok(!/(src|href)="(?!data:|https:)[^"#]/.test(s), 'sobrou arquivo de fora');
  assert.match(s, /default-src 'none'/); assert.doesNotMatch(s, /connect-src/);
  const bloco = id => JSON.parse(s.match(new RegExp(`<script type="[^"]*${id}[^>]*>(.*?)</script>`))[1]);
  assert.equal(bloco('json').arquivos.a, '</script>');
  const { imports } = bloco('importmap');
  for (const u of Object.values(imports)) {
    for (const [, m] of decodeURIComponent(u).matchAll(/^import .* from '(.*)'/gm)) assert.ok(imports[m], m);
  }
});
test('sintaxe dos modulos: node --check sozinho deixa passar erro em arquivo com import', () => {
  for (const m of [...O.MODULOS, 'servico.js']) {
    const opcoes = { input: texto(m), encoding: 'utf8' };
    const r = spawnSync(process.execPath, ['--check', '--input-type=module', '-'], opcoes);
    assert.equal(r.status, 0, `${m}: ${r.stderr}`);
  }
});
test('copia do progresso vai e volta', () => {
  const p = { st: { 1: 'feita' }, atual: '2026/2' };
  assert.deepEqual(O.lerCopia(O.criarCopia(p, 'x', '2026-12-22')), p);
  for (const s of ['', 'oi', '[]', 'null', '{"tipo":"outra","progresso":{}}', '{"tipo":"copia-grade-uemg"}'])
    assert.equal(O.lerCopia(s), null, s);
});
test('copia com conta leva nome e e-mail, e abre igual', () => {
  const c = O.criarCopia({ st: {} }, 'x', '2026-12-22', { nome: 'Ana', email: 'ana@exemplo.com' });
  assert.deepEqual(JSON.parse(c).conta, { nome: 'Ana', email: 'ana@exemplo.com' });
  assert.deepEqual(O.lerCopia(c), { st: {} });
});
test('celular sem internet: a lista tem todos os arquivos do site', () => {
  const lista = texto('servico.js').match(/ARQUIVOS = \[([^\]]*)\]/)[1].match(/'[^']+'/g).map(x => x.slice(1, -1));
  const todos = fs.readdirSync(SITE, { recursive: true, withFileTypes: true }).filter(f => f.isFile())
    .map(f => f.name).filter(f => !/^(index\.html|servico\.js|horario-.*)$/.test(f));
  assert.deepEqual(lista.filter(f => f !== './').map(f => f.split('/').pop()).sort(), todos.sort());
  const importados = O.MODULOS.flatMap(m => [...texto(m).matchAll(/^import .* from '\.\/(.*)'/gm)].map(x => x[1]));
  assert.ok(importados.every(m => O.MODULOS.includes(m)));
});

// ---------- montar o semestre ----------
const H = { '2026/2': h }, creditos = ids => ids.reduce((a, i) => a + ix.get(i).creditos, 0);
const semChoque = plano => assert.deepEqual(L.conflitos([...plano].filter(([, t]) => t)), []);
test('periodo da vez: o seguinte ao ultimo com metade feita, no semestre certo do ano', () => {
  assert.equal(L.periodoDaVez(ix, {}, '2027/1'), 1); assert.equal(L.periodoDaVez(ix, {}, '2026/2'), 2);
  assert.equal(L.periodoDaVez(ix, ate(3), '2026/2'), 4); assert.equal(L.periodoDaVez(ix, ate(10), '2026/2'), 10);
});
test('ficar em dia: quem nao deve nada recebe o periodo inteiro, sem choque', () => {
  const r = L.sugerir(ix, ate(3), '2026/2', h, { objetivo: 'regular', turno: 'noturno' });
  assert.deepEqual([...r.plano.keys()].sort((a, b) => a - b), [24, 25, 26, 27, 28, 29, 30, 31]);
  semChoque(r.plano); assert.deepEqual(r.fora, []);
});
test('ficar em dia: a atrasada vem antes da do periodo quando batem', () => {
  const st = ate(3); for (const i of [9, 17, 22]) delete st[i];
  const r = L.sugerir(ix, st, '2026/2', h, { objetivo: 'regular', turno: 'noturno' });
  assert.ok(r.plano.has(9)); assert.deepEqual(r.fora, [24, 31]); semChoque(r.plano);
});
test('maximo: pega mais que o periodo, dentro do limite', () => {
  const r = L.sugerir(ix, ate(3), '2026/2', h, { objetivo: 'maximo', turno: 'noturno' });
  assert.equal(creditos([...r.plano.keys()]), 32); semChoque(r.plano);
});
test('completar: mantem o que foi marcado e avisa quando ja bate', () => {
  const t = i => h.turmas.find(x => x.disciplina === i && x.turno === 'noturno');
  const op = f => ({ objetivo: 'completar', turno: 'noturno', fixas: new Map(f.map(i => [i, t(i)])) });
  const r = L.sugerir(ix, ate(1), '2026/2', h, op([8]));
  assert.equal(r.plano.get(8), t(8)); assert.ok(r.plano.size > 3); semChoque(r.plano);
  assert.equal(L.sugerir(ix, ate(1), '2026/2', h, op([8, 30])).plano, null);
  assert.deepEqual(L.bateCom(ix.get(30), h, 'noturno', [[8, t(8)]]), [8]);
  assert.deepEqual(L.bateCom(ix.get(15), h, 'noturno', [[9, t(9)]]), []);
});
test('estagio so e sugerido do 7o periodo em diante, e um por semestre', () => {
  const tem = r => [...r.plano.keys()].filter(i => L.ehEstagio(ix.get(i)));
  const de = (st, s, hr) => tem(L.sugerir(ix, st, s, hr, { objetivo: 'maximo' }));
  assert.deepEqual(de({}, '2027/1', null), []);
  assert.equal(de(ate(8), '2027/1', null).length, 1);
  assert.deepEqual([52, 59, 65].filter(i => !L.ehEstagio(ix.get(i))), []);
});
test('ate a formatura: quem esta em dia termina no 10o periodo', () => {
  const op = { turno: 'noturno' };
  for (const p of [1, 3, 5, 7]) assert.equal(L.formaturaMaisCedo(ix, ate(p), '2026/1', H, op), 10 - p);
  assert.equal(L.planoAte(ix, ate(1), '2026/1', 7, H), null);
});
test('ate a formatura: o caminho respeita as regras para varios alunos', () => {
  let s = 7; const sorte = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let k = 0; k < 120; k++) {
    const st = {}, p = 1 + Math.floor(sorte() * 9);
    for (const d of cur.disciplinas) if (d.periodo <= p && sorte() < 0.8 && d.pre.every(i => st[i])) st[d.id] = 'feita';
    const op = { turno: ['noturno', 'matutino', null][k % 3] }, atual = k % 2 ? '2026/1' : '2026/2';
    const n = L.formaturaMaisCedo(ix, st, atual, H, op);
    assert.ok(n >= L.minimoSemestres(ix, st, atual).semestres);
    for (const { ids, plano } of L.planoAte(ix, st, atual, n + k % 4, H, op)) {
      assert.ok(ids.every(i => !st[i] && !L.faltando(ix, st, i).length) && creditos(ids) <= 32); semChoque(plano);
      assert.ok(ids.filter(i => L.ehEstagio(ix.get(i))).length <= 1);
      ids.forEach(i => { st[i] = 'feita'; });
    }
    assert.equal(Object.keys(st).length, cur.disciplinas.length);
  }
});

// ---------- caminho ate uma materia ----------
test('caminho: segue os pre-requisitos e o semestre em que cada uma abre', () => {
  const p = L.caminhoAte(ix, {}, '2026/2', 17, {}); // Calculo III pede II, que pede I
  const resumo = p.map(x => [x.semestre, x.materias.map(m => m.id)]);
  assert.deepEqual(resumo, [['2027/1', [2]], ['2027/2', [9]], ['2028/1', [17]]]);
  assert.ok(p.every(x => x.materias.every(m => m.ate === x.semestre)));
  assert.deepEqual(L.caminhoAte(ix, { 2: 'feita', 9: 'feita' }, '2026/2', 17, {}).map(x => x.materias[0].id), [17]);
});
test('caminho: para toda materia, a ordem e o prazo respeitam as regras', () => {
  for (const st of [{}, ate(2), ate(5)]) for (const atual of ['2026/1', '2026/2']) for (const alvo of ix.keys()) {
    if (st[alvo]) continue;
    const quando = new Map(), limite = new Map();
    const passos = L.caminhoAte(ix, st, atual, alvo, H);
    const todas = passos.flatMap(p => p.materias.map(m => ({ ...m, semestre: p.semestre })));
    for (const { id, ate: fim, semestre } of todas) {
      quando.set(id, semestre); limite.set(id, fim);
      assert.ok(fim >= semestre);
      for (const s of [semestre, fim]) assert.equal(L.oferta(ix.get(id), s, H[s]), 'sim');
    }
    assert.ok(quando.has(alvo));
    for (const id of quando.keys()) for (const p of ix.get(id).pre) {
      if (!st[p]) assert.ok(quando.get(p) < quando.get(id) && limite.get(p) < limite.get(id));
    }
  }
});
test('nao pode esperar: so a cadeia que define o fim do curso', () => {
  const r = L.naoPodemEsperar(ix, {}, '2026/2');
  assert.ok(r.includes(2)); // Calculo I abre a cadeia mais longa
  assert.ok(r.length < 10);
  assert.deepEqual(L.naoPodemEsperar(ix, ate(10), '2026/2'), []);
  assert.deepEqual(L.naoPodemEsperar(ix, {}, '2026/2', {}, 32, 14), []); // sobra tempo na previsao
});
test('relatorio: mostra o plano e nao quebra vazio', () => {
  const base = { curso: 'X', data: '22/12/2026', turno: 'noite', resumo: ['a'], cursando: [], semestre: '1º', plano: [],
    creditos: 0, avisos: [], caminho: [] };
  assert.match(R.montarRelatorio(base), /Nenhuma matéria escolhida/);
  const plano = [{ nome: 'Cálculo I', creditos: 4, turma: 'noite' }];
  const cheio = R.montarRelatorio({ ...base, creditos: 4, plano });
  assert.match(cheio, /<td>Cálculo I<\/td>/); assert.doesNotMatch(cheio, /undefined/);
});

// ---------- passar ou repetir ----------
const cursa = (p, ids) => ({ ...ate(p), ...Object.fromEntries(ids.map(i => [i, 'cursando'])) });
test('comparar: repetir a que abre a cadeia mais longa atrasa e trava a seguinte', () => {
  const st = cursa(1, [8, 9, 10, 11, 12, 13, 14, 15]);
  const r = L.compararCenarios(ix, st, '2026/2', new Set([9]), H, { turno: 'noturno' });
  assert.ok(r.presas.includes(17)); // Calculo III espera Calculo II
  assert.ok(r.atraso > 0); assert.equal(r.repete.fim, r.passa.fim + r.atraso);
  assert.ok(r.repete.livres.includes(9) && !r.passa.livres.includes(9));
});
test('comparar: sem reprovar nada muda, e repetir a ultima ainda deixa semestre pela frente', () => {
  const r = L.compararCenarios(ix, cursa(1, [8, 9]), '2026/2', new Set(), H);
  assert.equal(r.atraso, 0); assert.deepEqual(r.presas, []);
  const todas = { ...ate(10), 71: 'cursando' }, fim = L.compararCenarios(ix, todas, '2026/2', new Set([71]), H);
  assert.equal(fim.passa.fim, 0); assert.ok(fim.atraso > 0);
});
test('comparar: Ingles so atrasa quem nao pode trocar de turno', () => {
  const ids = cur.disciplinas.filter(d => d.periodo === 2).map(d => d.id);
  const id = ids.find(i => /^Inglês/.test(ix.get(i).nome));
  const com = turno => L.compararCenarios(ix, cursa(1, ids), '2026/2', new Set([id]), H, { turno });
  assert.ok(com('noturno').atraso > 0); assert.equal(com('noturno').atrasoDoisTurnos, 0);
  assert.equal(com(null).atrasoDoisTurnos, null);
});
test('comparar: repetir nunca parece mais rapido que passar', () => {
  for (const p of [1, 3, 5, 7]) {
    const ids = cur.disciplinas.filter(d => d.periodo === p + 1).map(d => d.id), st = cursa(p, ids);
    for (const id of ids) {
      const r = L.compararCenarios(ix, st, '2026/2', new Set([id]), H, { turno: 'noturno' });
      assert.ok(r.atraso >= 0, `${id}: ${r.atraso}`);
    }
  }
});

// ---------- planilha e relatorio do que falta ----------
const progresso = {
  st: { 1: 'feita', 2: 'cursando' },
  atividades: [{
    id: 'a', tipo: 'e6', nome: '=1+1 & <b>"x"</b>', horas: 7.5, data: '2026-03-31', link: 'https://a.com/?x=1&y=2',
  }],
};
const baixada = p => P.criarPlanilha(cur, ix, tab, p, '22/12/2026');
test('planilha: o que foi baixado volta igual', async () => {
  const r = await P.lerPlanilha(await baixada(progresso), ix, tab);
  assert.deepEqual(r.avisos, []); assert.equal(r.materias.size, cur.disciplinas.length);
  assert.deepEqual(Object.fromEntries([...r.materias].filter(([, s]) => s)), { 1: 'feita', 2: 'cursando' });
  const { id: _, ...a } = progresso.atividades[0];
  assert.deepEqual(r.atividades, [{ linha: 2, ...a }]);
  assert.deepEqual((await P.lerPlanilha(await baixada({ st: {}, atividades: [] }), ix, tab)).atividades, []);
});
test('planilha: todo tipo de atividade tem um nome so dele', async () => {
  const atividades = tab.tipos.map(t => ({ id: t.id, tipo: t.id, nome: 'x', horas: 1, data: '', link: '' }));
  const r = await P.lerPlanilha(await baixada({ st: {}, atividades }), ix, tab);
  assert.deepEqual(r.atividades.map(a => a.tipo), tab.tipos.map(t => t.id));
});
// Uma planilha como os programas salvam: textos em outro arquivo e colunas em outra ordem
const comoExcel = linhas => {
  const textos = [...new Set(linhas.flat().filter(v => typeof v === 'string'))];
  const cel = (v, i, n) => v === null ? '' : `<c r="${'ABCDEF'[i]}${n}"${typeof v === 'string'
    ? ` t="s"><v>${textos.indexOf(v)}` : `><v>${v}`}</v></c>`;
  return criarZip(Object.entries({
    'xl/workbook.xml': '<workbook><sheets><sheet r:id="rId7" sheetId="1" name="Minha"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Target="/xl/worksheets/a.xml" Id="rId7"/>'
      + '</Relationships>',
    'xl/sharedStrings.xml': `<sst>${textos.map(t =>
      `<si><r><t>${t.slice(0, 2)}</t></r><r><t>${t.slice(2)}</t></r></si>`).join('')}</sst>`,
    'xl/worksheets/a.xml': `<worksheet><sheetData>${linhas.map((l, n) => `<row r="${n + 1}">${l
      .map((v, i) => cel(v, i, n + 1)).join('')}</row>`).join('')}</sheetData></worksheet>`,
  }));
};
test('planilha: aceita outra ordem de colunas e so o nome da materia', async () => {
  const linhas = [['Situação', 'Matéria'], ['FEITA', 'calculo i'], [null, 'Química']];
  const r = await P.lerPlanilha(await comoExcel(linhas), ix, tab);
  assert.equal(r.materias.get(2), 'feita'); assert.equal(r.materias.size, 2);
  assert.equal(r.atividades, null); assert.deepEqual(r.avisos, []);
});
test('planilha: linha errada avisa e nao entra', async () => {
  const r = await P.lerPlanilha(await comoExcel([['Código', 'Matéria', 'Situação'], [1, 'Cálculo I', 'Feita'],
    [2, 'Cálculo I', 'talvez'], [999, 'Culinária', 'Feita'], [9, 'Cálculo II', 'Cursando']]), ix, tab);
  assert.deepEqual([...r.materias], [[9, 'cursando']]); assert.equal(r.avisos.length, 3);
  assert.match(r.avisos[0], /linha 2/);
});
test('planilha: data em texto, em numero e invalida', async () => {
  const tipo = 'Ensino: Monitoria', l = d => ['x', tipo, 2, d];
  const linhas = [['Atividade', 'Tipo', 'Horas', 'Data'], l('5/3/2026'), l(46112), l('31/02/2026')];
  const r = await P.lerPlanilha(await comoExcel(linhas), ix, tab);
  assert.deepEqual(r.atividades.map(a => a.data), ['2026-03-05', '2026-03-31', '']); assert.equal(r.avisos.length, 1);
});
test('planilha: arquivo que nao serve nao vira progresso', async () => {
  assert.equal(await P.lerPlanilha(await comoExcel([['a', 'b'], ['c', 'd']]), ix, tab), null);
  await assert.rejects(P.lerPlanilha(new TextEncoder().encode('oi'), ix, tab));
  await assert.rejects(P.lerPlanilha(new Uint8Array(0), ix, tab));
});
test('relatorio do que falta: mostra as tabelas e nao quebra vazio', () => {
  const base = { curso: 'X', data: '22/12/2026', turno: 'noite', resumo: ['a'], cursando: [], materias: [],
    horas: [['Extensão', '0 h', '405 h', '405 h']], atividades: [] };
  const vazio = R.montarFalta(base);
  assert.match(vazio, /Nenhuma\./); assert.doesNotMatch(vazio, /undefined|Atividades registradas/);
  const materias = [['2º', 'Cálculo II', 4, 'Falta Cálculo I']];
  assert.match(R.montarFalta({ ...base, materias }), /<td>Cálculo II<\/td>/);
});

test('planilha: abrir nao apaga o que so existe no site', async () => {
  const tipoDe = new Map(tab.tipos.map(t => [t.id, t])), limpa = a => T.limparAtividade(a, tipoDe, () => 'novo');
  const base = { tipo: 'e6', nome: 'Curso', horas: 10, data: '2026-03-31', link: '' };
  const doSite = [{ ...base, id: 'a', fora: true, situacao: 'validada', validadas: 0, arquivos: ['arquivo-a'] },
    { ...base, id: 'b', data: '2026-05-01', fora: false, arquivos: ['arquivo-b'] }].map(limpa);
  const r = await P.lerPlanilha(await baixada({ st: {}, atividades: doSite }), ix, tab);
  assert.deepEqual(P.juntarAtividades(r.atividades, doSite).map(limpa), doSite);
  // Fora de ordem, com horas mudadas e uma nova: cada uma continua com o seu certificado
  const nova = { ...base, nome: 'Outra' }, mudadas = [nova, { ...r.atividades[1], horas: 20 }, r.atividades[0]];
  const junto = P.juntarAtividades(mudadas, doSite).map(limpa);
  assert.deepEqual(junto.map(a => [a.id, a.horas, a.arquivos?.[0]]),
    [['novo', 10, undefined], ['b', 20, 'arquivo-b'], ['a', 10, 'arquivo-a']]);
  // Mudar a data nao perde o certificado: vale o nome
  assert.equal(P.juntarAtividades([{ ...base, data: '' }], doSite)[0].id, 'a');
  assert.ok(P.temAnotacao(doSite[1])); assert.ok(!P.temAnotacao(limpa(nova)));
});

// ---------- arquivos no aparelho ----------
const arq = (id, mais) => ({
  ...A.limparArquivo({ id: `arquivo-${id}`, nome: `${id}.pdf`, ...mais }), blob: new Blob([id]),
});
const TRES = [
  arq('a', { titulo: 'Semana da Computação', classe: 'certificado', data: '2026-05-10' }),
  arq('b', { titulo: 'Prova de Cálculo', classe: 'prova', data: '2026-09-01', materia: 9 }),
  arq('c', { titulo: 'Sem data' }),
];
const ids = f => A.filtrar(TRES, f).map(a => a.id.slice(-1)).join('');
test('arquivos: filtra por texto sem acento, classificacao, materia e datas', () => {
  assert.equal(ids({}), 'bac'); assert.equal(ids({ busca: 'computacao SEMANA' }), 'a');
  assert.equal(ids({ classe: 'prova' }), 'b');
  assert.equal(ids({ materia: 9 }), 'b'); assert.equal(ids({ de: '2026-05-10', ate: '2026-05-10' }), 'a');
  assert.equal(ids({ ate: '2026-12-31' }), 'ba'); assert.equal(ids({ ordem: 'antigos' }), 'abc');
});
test('arquivos: o que veio de fora e limpo, e so PDF e imagem abrem', () => {
  const a = A.limparArquivo({ id: 'arquivo-x', nome: 'x.pdf', classe: 'constructor', materia: '1', data: 'ontem' });
  const certo = { id: 'arquivo-x', nome: 'x.pdf', titulo: 'x.pdf', classe: 'outro', materia: 0, data: '', nota: '' };
  assert.deepEqual(a, certo);
  assert.equal(A.limparArquivo({ id: '"><b>aaaa', nome: 'x' }), null); assert.equal(A.limparArquivo(null), null);
  for (const n of ['x.html', 'x.svg', 'x.pdf.html', 'x']) assert.equal(A.tipoSeguro(n), 'application/octet-stream', n);
  assert.equal(A.tipoSeguro('X.PDF'), 'application/pdf');
  assert.equal(A.adivinharClasse('Declaração.pdf'), 'certificado');
});
test('arquivos: nome no ZIP nao sai da pasta nem se repete', () => {
  const titulos = { a: '../../fora', b: 'Nota', c: 'nota.pdf' };
  const n = A.nomearNoPacote(Object.entries(titulos).map(([i, titulo]) => arq(i, { titulo })));
  assert.deepEqual(n, ['Outro/fora.pdf', 'Outro/Nota.pdf', 'Outro/nota (2).pdf']);
});
test('arquivos: a lista para o Excel nao vira formula', () => {
  const lista = A.montarLista([arq('a', { titulo: '=1+1', nota: 'diz "oi"' })], () => '');
  assert.match(lista, /"'=1\+1";.*"diz ""oi"""/);
});
test('arquivos: o ZIP vai e volta, sem repetir o que ja existe', async () => {
  const zip = await A.montarPacote(TRES, () => 'Cálculo II'), r = await A.lerPacote(zip);
  assert.deepEqual(r.itens.map(A.limparArquivo), TRES.map(A.limparArquivo));
  assert.equal(await r.itens[1].blob.text(), 'b'); assert.equal(r.ruins, 0);
  const de = await A.lerPacote(zip, new Set(['arquivo-a'])); assert.equal(de.itens.length, 2);
  assert.equal(de.repetidos, 1); assert.equal(await A.lerPacote(new Blob(['oi'])), null);
  assert.equal(await A.lerPacote(await criarZip([['a', 'b']])), null);
  assert.equal(await A.lerPacote(zip.slice(0, zip.size - 30)), null);
});
test('zip: le item comprimido e recusa item estragado', async () => {
  const texto = 'grade '.repeat(500), cru = deflateRawSync(texto);
  const z = Buffer.from(await (await criarZip([['a', cru]])).arrayBuffer());
  const indice = z.length - 22 - 47; // troca o metodo, o tamanho e o codigo de conferencia no indice
  z.writeUInt16LE(8, indice + 10); z.writeUInt32LE(crc32(Buffer.from(texto)), indice + 16);
  z.writeUInt32LE(texto.length, indice + 24);
  assert.equal(new TextDecoder().decode(await (await lerZip(new Blob([z]))).get('a')()), texto);
  z.writeUInt32LE(texto.length - 1, indice + 24);
  await assert.rejects((await lerZip(new Blob([z]))).get('a')());
});
