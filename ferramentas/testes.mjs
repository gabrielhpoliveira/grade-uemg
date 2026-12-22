// node --test ferramentas/testes.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as L from '../site/logica.js';
import * as O from '../site/offline.js';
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
test('copia do progresso vai e volta', () => {
  const p = { st: { 1: 'feita' }, atual: '2026/2' };
  assert.deepEqual(O.lerCopia(O.criarCopia(p, 'x', '2026-12-22')), p);
  for (const s of ['', 'oi', '[]', 'null', '{"tipo":"outra","progresso":{}}', '{"tipo":"copia-grade-uemg"}'])
    assert.equal(O.lerCopia(s), null, s);
});
test('celular sem internet: a lista tem todos os arquivos do site', () => {
  const lista = texto('servico.js').match(/ARQUIVOS = \[([^\]]*)\]/)[1].match(/'[^']+'/g).map(x => x.slice(1, -1));
  const todos = fs.readdirSync(SITE, { recursive: true, withFileTypes: true }).filter(f => f.isFile())
    .map(f => f.name).filter(f => !/^(index\.html|servico\.js|horario-.*)$/.test(f));
  assert.deepEqual(lista.filter(f => f !== './').map(f => f.split('/').pop()).sort(), todos.sort());
  const importados = O.MODULOS.flatMap(m => [...texto(m).matchAll(/^import .* from '\.\/(.*)'/gm)].map(x => x[1]));
  assert.ok(importados.every(m => O.MODULOS.includes(m)));
});
