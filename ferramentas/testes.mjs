// node --test ferramentas/testes.mjs
import { spawnSync } from 'node:child_process';
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as L from '../site/logica.js';
import * as O from '../site/offline.js';
import * as R from '../site/relatorio.js';
import * as P from '../site/planilha.js';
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
  const r = await P.lerPlanilha(baixada(progresso), ix, tab);
  assert.deepEqual(r.avisos, []); assert.equal(r.materias.size, cur.disciplinas.length);
  assert.deepEqual(Object.fromEntries([...r.materias].filter(([, s]) => s)), { 1: 'feita', 2: 'cursando' });
  const { id: _, ...a } = progresso.atividades[0];
  assert.deepEqual(r.atividades, [{ linha: 2, ...a }]);
  assert.deepEqual((await P.lerPlanilha(baixada({ st: {}, atividades: [] }), ix, tab)).atividades, []);
});
test('planilha: todo tipo de atividade tem um nome so dele', async () => {
  const atividades = tab.tipos.map(t => ({ id: t.id, tipo: t.id, nome: 'x', horas: 1, data: '', link: '' }));
  const r = await P.lerPlanilha(baixada({ st: {}, atividades }), ix, tab);
  assert.deepEqual(r.atividades.map(a => a.tipo), tab.tipos.map(t => t.id));
});
// Uma planilha como os programas salvam: textos em outro arquivo e colunas em outra ordem
const comoExcel = linhas => {
  const textos = [...new Set(linhas.flat().filter(v => typeof v === 'string'))];
  const cel = (v, i, n) => v === null ? '' : `<c r="${'ABCDEF'[i]}${n}"${typeof v === 'string'
    ? ` t="s"><v>${textos.indexOf(v)}` : `><v>${v}`}</v></c>`;
  return P.zipar({
    'xl/workbook.xml': '<workbook><sheets><sheet r:id="rId7" sheetId="1" name="Minha"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Target="/xl/worksheets/a.xml" Id="rId7"/>'
      + '</Relationships>',
    'xl/sharedStrings.xml': `<sst>${textos.map(t =>
      `<si><r><t>${t.slice(0, 2)}</t></r><r><t>${t.slice(2)}</t></r></si>`).join('')}</sst>`,
    'xl/worksheets/a.xml': `<worksheet><sheetData>${linhas.map((l, n) => `<row r="${n + 1}">${l
      .map((v, i) => cel(v, i, n + 1)).join('')}</row>`).join('')}</sheetData></worksheet>`,
  });
};
test('planilha: aceita outra ordem de colunas e so o nome da materia', async () => {
  const linhas = [['Situação', 'Matéria'], ['FEITA', 'calculo i'], [null, 'Química']];
  const r = await P.lerPlanilha(comoExcel(linhas), ix, tab);
  assert.equal(r.materias.get(2), 'feita'); assert.equal(r.materias.size, 2);
  assert.equal(r.atividades, null); assert.deepEqual(r.avisos, []);
});
test('planilha: linha errada avisa e nao entra', async () => {
  const r = await P.lerPlanilha(comoExcel([['Código', 'Matéria', 'Situação'], [1, 'Cálculo I', 'Feita'],
    [2, 'Cálculo I', 'talvez'], [999, 'Culinária', 'Feita'], [9, 'Cálculo II', 'Cursando']]), ix, tab);
  assert.deepEqual([...r.materias], [[9, 'cursando']]); assert.equal(r.avisos.length, 3);
  assert.match(r.avisos[0], /linha 2/);
});
test('planilha: data em texto, em numero e invalida', async () => {
  const tipo = 'Ensino: Monitoria', l = d => ['x', tipo, 2, d];
  const linhas = [['Atividade', 'Tipo', 'Horas', 'Data'], l('5/3/2026'), l(46112), l('31/02/2026')];
  const r = await P.lerPlanilha(comoExcel(linhas), ix, tab);
  assert.deepEqual(r.atividades.map(a => a.data), ['2026-03-05', '2026-03-31', '']); assert.equal(r.avisos.length, 1);
});
test('planilha: arquivo que nao serve nao vira progresso', async () => {
  assert.equal(await P.lerPlanilha(comoExcel([['a', 'b'], ['c', 'd']]), ix, tab), null);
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
