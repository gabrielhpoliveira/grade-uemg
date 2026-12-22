// Regras da grade, sem nada de tela. Usado pelo site e pelos testes.
export const FEITA = 'feita', CURSANDO = 'cursando';

export function indexar(cur) {
  const porId = new Map(cur.disciplinas.map(d => [d.id, { ...d, abreCaminho: [] }]));
  for (const d of porId.values()) for (const p of d.pre) porId.get(p).abreCaminho.push(d.id);
  return porId;
}
// Todas as que dependem desta, direta ou indiretamente
export function descendentes(ix, id, vistos = new Set()) {
  for (const f of ix.get(id).abreCaminho) if (!vistos.has(f)) { vistos.add(f); descendentes(ix, f, vistos); }
  return vistos;
}
export function ancestrais(ix, id, vistos = new Set()) {
  for (const p of ix.get(id).pre) if (!vistos.has(p)) { vistos.add(p); ancestrais(ix, p, vistos); }
  return vistos;
}
export const faltando = (ix, st, id) => ix.get(id).pre.filter(p => st[p] !== FEITA);

// feita | cursando | liberada | travada
export function situacao(ix, st, id) {
  if (st[id]) return st[id];
  return faltando(ix, st, id).length ? 'travada' : 'liberada';
}
export function proximoSemestre(s) {
  const [a, n] = s.split('/').map(Number);
  return n === 1 ? `${a}/2` : `${a + 1}/1`;
}
export function semestreDaData(d) { return `${d.getFullYear()}/${d.getMonth() < 7 ? 1 : 2}`; }

// Estado depois de fechar o semestre: quem passou vira feita, quem nao passou volta a ficar aberta
export function fechar(st, reprovadas = new Set()) {
  const n = {};
  for (const [id, s] of Object.entries(st)) {
    if (s === FEITA) n[id] = FEITA;
    else if (s === CURSANDO && !reprovadas.has(+id)) n[id] = FEITA;
  }
  return n;
}

// Como a materia se encaixa no semestre alvo: 'sim' | 'outro' (abre no outro semestre) | 'fora' (horario saiu sem ela)
export function oferta(d, semestre, horario) {
  if (d.tipo === 'EL') return 'sim';
  if (d.tipo === 'OP') return !horario || horario.turmas.some(t => t.disciplina === 'OP') ? 'sim' : 'fora';
  const costume = d.abre === +semestre.split('/')[1];
  if (!horario) return costume ? 'sim' : 'outro';
  if (horario.turmas.some(t => t.disciplina === d.id)) return 'sim';
  return costume ? 'fora' : 'outro';
}
export const turmasDe = (d, horario) =>
  !horario ? [] : horario.turmas.filter(t => t.disciplina === (d.tipo === 'OP' ? 'OP' : d.id));

export function conflitos(turmas) {
  const usados = new Map(), out = [];
  for (const [id, t] of turmas) for (const [dia, h] of t.aulas) {
    const k = dia + '|' + h;
    if (usados.has(k) && usados.get(k) !== id) out.push([usados.get(k), id, dia, h]);
    else usados.set(k, id);
  }
  return out;
}

// Minimo de semestres depois do atual, seguindo pre-requisitos, semestre de costume e teto de creditos
export function minimoSemestres(ix, st, atual, teto = 32) {
  const parAtual = +atual.split('/')[1], quando = new Map(), antes = new Map();
  const calc = id => {
    if (quando.has(id)) return quando.get(id);
    let q;
    if (st[id] === FEITA) q = -1;
    else if (st[id] === CURSANDO) q = 0;
    else {
      const d = ix.get(id);
      q = 1;
      for (const p of d.pre) { const c = calc(p) + 1; if (c > q || (c === q && c > 0 && !antes.has(id))) { q = c; antes.set(id, p); } }
      if (d.abre && (q % 2 ? 3 - parAtual : parAtual) !== d.abre) q++;
    }
    quando.set(id, q);
    return q;
  };
  let max = 0, fim = null, cred = 0;
  for (const d of ix.values()) {
    const q = calc(d.id);
    if (q > max || (q === max && q > 0 && fim && antes.has(d.id) && !antes.has(fim))) { max = q; fim = d.id; }
    if (!st[d.id]) cred += d.creditos;
  }
  const cadeia = [];
  for (let i = fim; i != null && st[i] !== FEITA; i = antes.get(i)) cadeia.unshift(i);
  const porCredito = Math.ceil(cred / teto);
  return { semestres: Math.max(max, porCredito), cadeia: max >= porCredito ? cadeia : [] };
}

// Quanto cada atividade vale pelo PPC: percentual aproveitado, limite do tipo e limite da modalidade.
// atividades: [{ id, tipo, horas }]; nos tipos com "cada" (ex.: artigo), horas e a quantidade
export function contarHoras(tab, atividades) {
  const tipos = new Map(tab.tipos.map(t => [t.id, t])), grupos = new Map(tab.grupos.map(g => [g.id, g]));
  const noTipo = {}, noGrupo = {}, vale = {}, total = { ac: 0, ext: 0 }, r1 = x => Math.round(x * 10) / 10;
  for (const a of atividades) {
    const t = tipos.get(a.tipo), g = grupos.get(t.grupo);
    const v = r1(Math.max(0, Math.min(a.horas * (t.cada || 1) * t.pct / 100, (t.limite ?? Infinity) - (noTipo[t.id] || 0), (g.max ?? Infinity) - (noGrupo[g.id] || 0))));
    vale[a.id] = v;
    noTipo[t.id] = r1((noTipo[t.id] || 0) + v); noGrupo[g.id] = r1((noGrupo[g.id] || 0) + v); total[g.conta] = r1(total[g.conta] + v);
  }
  return { ...total, vale, noGrupo };
}
// So aceita endereco da web: "javascript:" e afins viram vazio
export function linkSeguro(s) {
  s = String(s ?? '').trim();
  if (!s) return '';
  if (!/^[a-z][a-z\d+.-]*:/i.test(s)) s = 'https://' + s;
  try { const u = new URL(s); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') && u.href.length <= 500 ? u.href : ''; } catch { return ''; }
}
