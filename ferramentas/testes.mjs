// node --test ferramentas/testes.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as L from '../site/logica.js';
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
