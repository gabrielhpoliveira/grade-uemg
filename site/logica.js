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

// ---------- horas complementares e de extensao ----------
const r1 = x => Math.round(x * 10) / 10;
// Quanto cada atividade vale pelo PPC: percentual aproveitado, limite do tipo e limite da modalidade.
// atividades: [{ id, tipo, horas, situacao, validadas, tambem }]; nos tipos com "cada" (ex.: artigo), horas e a
// quantidade. Vale mais o que a coordenacao aceitou: por isso as validadas entram primeiro e gastam o limite antes.
// "tambem" e o tipo da outra conta em que a mesma atividade de extensao e usada (PPC, pagina 130).
// passos[id]: { bruto, limite: 'tipo' ou 'grupo' quando cortou, sobra }, para a tela explicar a conta
export function contarHoras(tab, atividades) {
  const tipos = new Map(tab.tipos.map(t => [t.id, t])), grupos = new Map(tab.grupos.map(g => [g.id, g]));
  const noTipo = {}, noGrupo = {}, vale = {}, valeTambem = {}, passos = {}, passosTambem = {};
  const total = { ac: 0, ext: 0 }, validadas = { ac: 0, ext: 0 };
  const somar = (a, idTipo, aceitas) => {
    const t = tipos.get(idTipo), g = grupos.get(t.grupo), bruto = r1(a.horas * (t.cada || 1) * t.pct / 100);
    const noT = r1((t.limite ?? Infinity) - (noTipo[t.id] || 0)), noG = r1((g.max ?? Infinity) - (noGrupo[g.id] || 0));
    const sobra = Math.max(0, Math.min(noT, noG));
    const v = a.situacao === 'recusada' ? 0 : aceitas ?? r1(Math.min(bruto, sobra));
    noTipo[t.id] = r1((noTipo[t.id] || 0) + v); noGrupo[g.id] = r1((noGrupo[g.id] || 0) + v);
    total[g.conta] = r1(total[g.conta] + v);
    if (aceitas != null || (a.situacao === 'validada' && idTipo === a.tipo) || t.grupo === 'acv' || t.grupo === 'exv') validadas[g.conta] = r1(validadas[g.conta] + v);
    return { v, passo: { bruto, sobra, limite: bruto <= sobra ? null : noT <= noG ? 'tipo' : 'grupo' } };
  };
  const aceitas = a => a.situacao === 'validada' ? a.validadas ?? null : null;
  for (const a of [...atividades].sort((x, y) => (aceitas(y) != null) - (aceitas(x) != null))) {
    const { v, passo } = somar(a, a.tipo, aceitas(a));
    vale[a.id] = v; passos[a.id] = passo;
    // A coordenacao valida as duas contas em separado: a segunda continua sendo estimativa
    if (a.tambem) ({ v: valeTambem[a.id], passo: passosTambem[a.id] } = somar(a, a.tambem, null));
  }
  return { ...total, vale, valeTambem, passos, passosTambem, noGrupo, noTipo, validadas };
}
export const temComprovante = a => !!(a.link || a.arquivos?.length);
// Primeiro dia do semestre. Folga de proposito: a data das aulas muda todo ano
export const inicioDoSemestre = s => s && s.replace('/', '-').replace(/-1$/, '-01-01').replace(/-2$/, '-07-01');
// O que ainda falta nas horas. precisa: { ac, ext }; entrada: semestre em que comecou o curso, ou vazio
export function pendenciasHoras(tab, atividades, precisa, entrada = '') {
  const r = contarHoras(tab, atividades), grupoDe = new Map(tab.tipos.map(t => [t.id, t.grupo]));
  const conta = a => tab.grupos.find(g => g.id === grupoDe.get(a.tipo)).conta;
  const ativas = atividades.filter(a => a.situacao !== 'recusada');
  const jaValidada = a => a.situacao === 'validada' || /v$/.test(grupoDe.get(a.tipo));
  const ac = ativas.filter(a => a.tambem || conta(a) === 'ac');
  const naAc = a => (conta(a) === 'ac' ? r.vale : r.valeTambem)[a.id];
  const fora = r1(ac.filter(a => a.fora).reduce((s, a) => s + naAc(a), 0));
  const comecou = inicioDoSemestre(entrada);
  return {
    ac: r1(Math.max(0, precisa.ac - r.ac)), ext: r1(Math.max(0, precisa.ext - r.ext)),
    // Horas ja validadas nao dizem de que modalidade sao, entao com elas nao da para afirmar que falta
    vazias: tab.grupos.filter(g => g.conta === 'ac' && g.max && !r.noGrupo[g.id]).map(g => g.id),
    semModalidade: r.noGrupo.acv || 0,
    fora, faltaFora: r1(Math.max(0, tab.regras.fora - fora)),
    semLugar: ac.filter(a => a.fora == null).map(a => a.id),
    semComprovante: ativas.filter(a => !jaValidada(a) && !temComprovante(a)).map(a => a.id),
    antes: comecou ? ativas.filter(a => a.data && a.data < comecou).map(a => a.id) : [],
    extensaoDispensada: !!entrada && entrada < tab.regras.extensaoDesde,
  };
}
// Tipos em que ainda cabem horas, primeiro os que rendem mais para o mesmo esforco. r: o que contarHoras devolveu
export function tiposComEspaco(tab, r, conta) {
  return tab.tipos.filter(t => t.limite).map(t => {
    const g = tab.grupos.find(x => x.id === t.grupo);
    const livre = r1(Math.min(t.limite - (r.noTipo[t.id] || 0), (g.max ?? Infinity) - (r.noGrupo[g.id] || 0)));
    return { t, g, livre };
  }).filter(x => x.g.conta === conta && x.livre > 0).sort((a, b) => b.livre * b.t.pct - a.livre * a.t.pct);
}
// Procura o tipo por qualquer palavra, sem acento. Sem texto, devolve todos
export function procurarTipos(tab, texto) {
  const simples = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const termos = simples(texto).split(/\s+/).filter(x => x.length > 1 && !/^(de|do|da|em|no|na|um|uma|com|para)$/.test(x));
  // "palestras" acha "palestra": compara pelo comeco, sem o s do plural
  return tab.tipos.filter(t => {
    const g = tab.grupos.find(x => x.id === t.grupo); // "Extensao do curso" faria "curso" achar a conta toda
    const palavras = simples(`${t.nome} ${t.busca || ''} ${g.max ? g.nome : ''}`).split(/[^a-z\d]+/);
    return termos.every(x => palavras.some(p => p.startsWith(x.replace(/s$/, ''))));
  });
}
// ---------- hora da aula ----------
const minutos = hr => { const [h, m] = hr.split(':').map(Number); return h * 60 + m; };
// O PDF so traz o comeco. As aulas seguidas comecam a cada 50 minutos, entao cada uma dura isso
export function fimDaAula(hr) {
  const m = minutos(hr) + 50;
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
}
// Uma aula logo depois da outra, contando o intervalo de 15 minutos
export const emSeguida = (a, b) => minutos(b) > minutos(a) && minutos(b) - minutos(a) <= 65;
// Troca de turma que tira um choque, de preferencia no turno do aluno: { id, turma }, ou null. minhas: [[id, turma]]
export function trocaQueResolve(ix, minhas, horario, [a, b], turno) {
  const servem = [a, b].flatMap(id => {
    const outras = minhas.filter(([i]) => i !== id);
    return turmasDe(ix.get(id), horario).filter(t => !outras.some(x => conflitos([[id, t], x]).length))
      .map(turma => ({ id, turma }));
  });
  return servem.find(x => x.turma.turno === turno) || servem[0] || null;
}
// So aceita endereco da web: "javascript:" e afins viram vazio
export function linkSeguro(s) {
  s = String(s ?? '').trim();
  if (!s) return '';
  if (!/^[a-z][a-z\d+.-]*:/i.test(s)) s = 'https://' + s;
  try { const u = new URL(s); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') && u.href.length <= 500 ? u.href : ''; } catch { return ''; }
}

// ---------- montar o semestre ----------
export const ehEstagio = d => /^Estágio/.test(d.nome);
const ehTcc = d => /^Trabalho de Conclusão/.test(d.nome);

// Periodo que o aluno deveria cursar no semestre: o seguinte ao ultimo com metade das materias feitas.
// Os periodos impares abrem no 1o semestre do ano e os pares no 2o
export function periodoDaVez(ix, st, semestre) {
  const total = {}, feitas = {};
  for (const d of ix.values()) {
    total[d.periodo] = (total[d.periodo] || 0) + 1;
    if (st[d.id] === FEITA) feitas[d.periodo] = (feitas[d.periodo] || 0) + 1;
  }
  const ps = Object.keys(total).map(Number), ultimo = Math.max(...ps);
  let p = 1 + Math.max(0, ...ps.filter(x => (feitas[x] || 0) * 2 >= total[x]));
  if (p % 2 !== +semestre.split('/')[1] % 2) p++;
  return Math.min(p, ultimo);
}
// O pre-requisito deixa, mas sugerir para quem esta no comeco nao ajuda. Estagio: do 7o periodo em diante, pelo PPC
export function cedoDemais(d, vez) {
  if (ehEstagio(d)) return vez < 7;
  return (d.tipo !== 'OBR' || ehTcc(d)) && d.periodo > vez + 2;
}

// Escolhe o conjunto de maior valor que cabe nos creditos e nao tem choque.
// opcoes: [{ d, valor, turmas, fixa }]; turmas vazio quer dizer que o horario nao e conhecido.
// Devolve Map de id para turma (ou null), ou null quando nem as fixas cabem juntas
export function montar(opcoes, teto, limite = 60000) {
  const bits = new Map();
  const mascara = t => t.aulas.reduce((m, a) => {
    const k = a.join('|');
    if (!bits.has(k)) bits.set(k, 1n << BigInt(bits.size));
    return m | bits.get(k);
  }, 0n);
  const densidade = o => o.valor / o.d.creditos;
  const ops = opcoes.map(o => ({ ...o, turmas: o.turmas.map(t => ({ t, m: mascara(t) })) }))
    .sort((a, b) => !!b.fixa - !!a.fixa || densidade(b) - densidade(a) || a.d.id - b.d.id);
  let melhor = null, maior = -1, passos = 0;
  const pilha = [];
  // O maximo que ainda da para somar, deixando a ultima materia entrar em parte
  const sobra = (i, cred) => {
    let v = 0;
    for (; i < ops.length && cred > 0; i++) {
      const c = Math.min(cred, ops[i].d.creditos);
      v += densidade(ops[i]) * c; cred -= c;
    }
    return v;
  };
  const descer = (i, cred, valor, ocupado, temas, estagio) => {
    if (i === ops.length) {
      if (valor > maior) { maior = valor; melhor = new Map(pilha); }
      return;
    }
    const o = ops[i];
    if (++passos > limite && melhor) return;
    if (!o.fixa && valor + sobra(i, cred) <= maior) return;
    const est = ehEstagio(o.d);
    if (o.d.creditos <= cred && !(est && estagio)) {
      for (const { t, m } of o.turmas.length ? o.turmas : [{ t: null, m: 0n }]) {
        if ((m & ocupado) || (t?.titulo && temas.includes(t.titulo))) continue;
        pilha.push([o.d.id, t]);
        const novos = t?.titulo ? [...temas, t.titulo] : temas;
        descer(i + 1, cred - o.d.creditos, valor + o.valor, ocupado | m, novos, estagio || est);
        pilha.pop();
      }
    }
    if (!o.fixa) descer(i + 1, cred, valor, ocupado, temas, estagio);
  };
  descer(0, teto, 0, 0n, [], false);
  return melhor;
}

// Turmas que o aluno aceita; null quando existe turma, mas nenhuma no turno dele
function turmasNoTurno(d, horario, turno) {
  const ts = turmasDe(d, horario);
  if (!ts.length || !turno) return ts;
  const boas = ts.filter(t => t.turno === turno);
  return boas.length ? boas : null;
}

// Monta o proximo semestre. objetivo: 'regular' (atrasadas e as do periodo), 'maximo' (mais creditos)
// ou 'completar' (mantem as fixas e enche o resto). st ja vem com o semestre atual fechado.
// fixas: Map de id para a turma escolhida, ou null. turno vazio aceita os dois
// certo: false quando o horario e de outro semestre e so serve para estimar choque
export function sugerir(ix, st, semestre, horario, opcoesDoAluno) {
  const { objetivo, turno = null, teto = 32, fixas = new Map(), certo = true } = opcoesDoAluno;
  const vez = periodoDaVez(ix, st, semestre), opcoes = [], outroTurno = [];
  for (const d of ix.values()) {
    if (situacao(ix, st, d.id) !== 'liberada') continue;
    if (fixas.has(d.id)) {
      const t = fixas.get(d.id);
      opcoes.push({ d, valor: 0, turmas: t ? [t] : turmasDe(d, horario), fixa: true });
      continue;
    }
    if (oferta(d, semestre, certo ? horario : null) !== 'sim' || cedoDemais(d, vez)) continue;
    if (objetivo === 'regular' && d.periodo > vez) continue;
    const turmas = turmasNoTurno(d, horario, turno) || (certo ? null : []);
    if (!turmas) { outroTurno.push(d.id); continue; }
    const destrava = descendentes(ix, d.id).size;
    const atraso = vez - d.periodo;
    // So contar creditos deixaria Calculo II de fora por uma materia solta: atraso e o que destrava tambem pesam
    const valor = objetivo === 'regular' ? d.creditos * 1000 * (1 + atraso) + destrava * 10
      : Math.max(200, d.creditos * 1000 + destrava * 300 + atraso * (atraso > 0 ? 1500 : 400));
    opcoes.push({ d, valor, turmas });
  }
  const plano = montar(opcoes, teto);
  const fora = plano ? opcoes.filter(o => !plano.has(o.d.id)).map(o => o.d.id) : [];
  return { vez, plano, fora, outroTurno };
}

// Com quais materias do plano esta bate, em todas as turmas possiveis. Vazio quer dizer que cabe
export function bateCom(d, horario, turno, plano) {
  const ts = turmasNoTurno(d, horario, turno) || turmasDe(d, horario);
  let menor = null;
  for (const t of ts) {
    const ids = plano.filter(([id, x]) => id !== d.id && conflitos([[d.id, t], [id, x]]).length).map(([id]) => id);
    if (!ids.length) return [];
    if (!menor || ids.length < menor.length) menor = ids;
  }
  return menor || [];
}

// ---------- caminho ate uma materia ----------
// Em quantos semestres (1 = o proximo) da para cursar cada uma, so por pre-requisito e semestre em que abre.
// st ja vem com o semestre atual fechado. pular: materia que o aluno nao vai pegar no proximo
function calendario(ix, st, atual, horarios, pular = null) {
  const semestres = [atual], quando = new Map();
  while (semestres.length < 60) semestres.push(proximoSemestre(semestres.at(-1)));
  const abre = (id, n) => oferta(ix.get(id), semestres[n], horarios[semestres[n]]) === 'sim';
  const cedo = id => {
    if (st[id] === FEITA) return 0;
    if (quando.has(id)) return quando.get(id);
    let n = 1 + Math.max(0, ...ix.get(id).pre.map(cedo));
    if (id === pular && n === 1) n++;
    while (n < 59 && !abre(id, n)) n++;
    quando.set(id, n);
    return n;
  };
  return { semestres, abre, cedo };
}
// Passos para cursar o alvo o quanto antes: [{ semestre, materias: [{ id, ate }] }].
// ate: ultimo semestre em que ela pode ser feita sem atrasar o alvo
export function caminhoAte(ix, st, atual, alvo, horarios = {}) {
  const { semestres, abre, cedo } = calendario(ix, st, atual, horarios);
  const ids = [alvo, ...ancestrais(ix, alvo)].filter(i => st[i] !== FEITA), prazo = new Map();
  const tarde = id => {
    if (prazo.has(id)) return prazo.get(id);
    let n = id === alvo ? cedo(id) : Math.min(...ix.get(id).abreCaminho.filter(f => ids.includes(f)).map(tarde)) - 1;
    while (n > cedo(id) && !abre(id, n)) n--;
    prazo.set(id, n);
    return n;
  };
  const passos = new Map();
  for (const id of ids.sort((a, b) => cedo(a) - cedo(b) || a - b)) {
    if (!passos.has(cedo(id))) passos.set(cedo(id), { semestre: semestres[cedo(id)], materias: [] });
    passos.get(cedo(id)).materias.push({ id, ate: semestres[tarde(id)] });
  }
  return [...passos.values()];
}
// Liberadas que, se ficarem fora do proximo semestre, empurram o fim do curso.
// previsto: em quantos semestres o plano ja termina. Sem ele, avisaria de atraso que cabe na previsao
export function naoPodemEsperar(ix, st, atual, horarios = {}, teto = 32, previsto = 0) {
  const abertas = [...ix.values()].filter(d => st[d.id] !== FEITA);
  const porCredito = Math.ceil(abertas.reduce((a, d) => a + d.creditos, 0) / teto);
  const fim = pular => {
    const { cedo } = calendario(ix, st, atual, horarios, pular);
    return Math.max(porCredito, ...abertas.map(d => cedo(d.id)));
  };
  const { cedo } = calendario(ix, st, atual, horarios), normal = Math.max(fim(null), previsto);
  return abertas.filter(d => cedo(d.id) === 1 && fim(d.id) > normal).map(d => d.id);
}

// ---------- ate a formatura ----------
// Horario do semestre ou, se ainda nao saiu, o mais recente do mesmo semestre do ano, como estimativa
export function horarioParecido(horarios, semestre) {
  if (horarios[semestre]) return { horario: horarios[semestre], certo: true };
  const iguais = Object.keys(horarios).filter(s => s < semestre && s.slice(-1) === semestre.slice(-1)).sort();
  return { horario: horarios[iguais.at(-1)] || null, certo: false };
}
// Quantas aulas por semana existem em um turno no horario mais novo: dias uteis e sabado
export function espacoDoTurno(horarios, turno) {
  const h = horarios[Object.keys(horarios).sort().at(-1)], semana = new Set(), sabado = new Set();
  for (const t of h?.turmas || []) if (t.turno === turno) {
    for (const [dia, hora] of t.aulas) (dia === 6 ? sabado : semana).add(`${dia} ${hora}`);
  }
  return { semana: semana.size, sabado: sabado.size };
}
// Ultimo semestre (1 = o proximo) em que cada materia pode ser feita para terminar em n
function prazos(ix, st, semestres) {
  const ult = new Map();
  const calc = id => {
    if (ult.has(id)) return ult.get(id);
    const d = ix.get(id);
    let q = semestres.length;
    for (const f of d.abreCaminho) if (st[f] !== FEITA) q = Math.min(q, calc(f) - 1);
    while (d.abre && q > 0 && +semestres[q - 1].slice(-1) !== d.abre) q--;
    ult.set(id, q);
    return q;
  };
  for (const d of ix.values()) if (st[d.id] !== FEITA) calc(d.id);
  return ult;
}
// Duas formas de escolher, porque nenhuma acha sempre: pelo prazo de cada materia ou pela ordem da grade
const PESOS = [
  (ix, d, folga) => d.creditos * 1000 / (1 + folga) + descendentes(ix, d.id).size * 50 + 10 - d.periodo,
  (ix, d) => d.creditos * 1000 * Math.max(1, 12 - d.periodo) + descendentes(ix, d.id).size * 50,
];
function simular(ix, st, semestres, horarios, turno, teto, peso, emOrdem) {
  const prazo = prazos(ix, st, semestres), saida = [];
  if ([...prazo.values()].some(q => q < 1)) return null;
  let atual = { ...st };
  for (const [i, semestre] of semestres.entries()) {
    const { horario, certo } = horarioParecido(horarios, semestre), vez = periodoDaVez(ix, atual, semestre);
    const opcoes = [];
    for (const d of ix.values()) {
      if (situacao(ix, atual, d.id) !== 'liberada' || (d.abre && d.abre !== +semestre.slice(-1))) continue;
      const folga = prazo.get(d.id) - i - 1;
      if (folga > 0 && cedoDemais(d, vez)) continue;
      // O PPC deixa fazer o Estagio III antes do II, mas a sugestao segue a ordem quando da
      const anterior = x => ehEstagio(x) && x.id < d.id && !atual[x.id];
      const foraDeOrdem = emOrdem && ehEstagio(d) && [...ix.values()].some(anterior);
      if (certo && oferta(d, semestre, horario) === 'fora') continue;
      const turmas = turmasNoTurno(d, horario, turno) || (certo ? null : []);
      if (!turmas) continue;
      const valor = folga <= 0 ? 1e6 : peso(ix, d, folga) * (foraDeOrdem ? 0.2 : 1);
      opcoes.push({ d, valor, turmas, urgente: folga <= 0 });
    }
    const plano = montar(opcoes, teto, 1500);
    if (opcoes.some(o => o.urgente && !plano.has(o.d.id))) return null;
    atual = { ...atual, ...Object.fromEntries([...plano.keys()].map(id => [id, FEITA])) };
    saida.push({ semestre, ids: [...plano.keys()].sort((a, b) => a - b), plano, certo, temHorario: !!horario });
  }
  return [...ix.keys()].every(id => atual[id] === FEITA) ? saida : null;
}
// Plano semestre a semestre para terminar em n semestres, com a menor carga que resolve. null se nao achou
export function planoAte(ix, st, atual, n, horarios, { turno = null, teto = 32 } = {}) {
  const semestres = [];
  for (let s = atual; semestres.length < n + 2;) semestres.push(s = proximoSemestre(s));
  let falta = 0;
  for (const d of ix.values()) if (st[d.id] !== FEITA) falta += d.creditos;
  for (const emOrdem of [true, false]) for (let c = Math.ceil(falta / n); c <= teto; c++) {
    // Com o prazo folgado as urgencias mudam, e as vezes sai um caminho mais leve que acaba em n do mesmo jeito
    for (const folga of [0, 1, 2]) for (const peso of PESOS) {
      const p = simular(ix, st, semestres.slice(0, n + folga), horarios, turno, c, peso, emOrdem);
      if (p && p.slice(n).every(s => !s.ids.length)) return p.slice(0, n);
    }
  }
  return null;
}
// O menor n que o planoAte resolve, ou null
export function formaturaMaisCedo(ix, st, atual, horarios, opcoes = {}) {
  const teto = opcoes.teto || 32, min = Math.max(1, minimoSemestres(ix, st, atual, teto).semestres);
  for (let n = min; n <= min + 8; n++) if (planoAte(ix, st, atual, n, horarios, opcoes)) return n;
  return null;
}
// Em quantos semestres (1 = o proximo) termina quem cursar estas materias no proximo. null se nao achou
export function fimComPlano(ix, st, atual, ids, horarios, opcoes = {}) {
  const depois = { ...st, ...Object.fromEntries(ids.map(i => [i, FEITA])) };
  if ([...ix.keys()].every(i => depois[i] === FEITA)) return 1;
  const n = formaturaMaisCedo(ix, depois, proximoSemestre(atual), horarios, opcoes);
  return n == null ? null : n + 1;
}
// O sugerir olha so para o proximo semestre, e o plano dele pode empurrar a formatura. Se empurrar, parte do
// caminho mais curto e completa com o objetivo pedido. 'leve' fica so com o que nao
// pode esperar, e 'equilibrado' e o primeiro passo do caminho, que divide a carga.
// adiantou: true quando precisou trocar
export function sugerirNoPrazo(ix, st, atual, horarios, opcoes) {
  const leve = opcoes.objetivo === 'leve', igual = opcoes.objetivo === 'equilibrado', prox = proximoSemestre(atual);
  const { horario, certo } = horarioParecido(horarios, prox);
  const pedir = mais => sugerir(ix, st, prox, horario, { ...opcoes, certo, ...mais });
  const r = pedir(leve || igual ? { objetivo: 'regular' } : {});
  if (!r.plano?.size || opcoes.objetivo === 'completar') return r;
  const min = formaturaMaisCedo(ix, st, atual, horarios, opcoes);
  const noPrazo = plano => {
    const n = fimComPlano(ix, st, atual, [...plano.keys()], horarios, opcoes);
    return n != null && n <= min;
  };
  if (min == null || (!leve && !igual && noPrazo(r.plano))) return r;
  const [primeiro] = planoAte(ix, st, atual, min, horarios, opcoes), base = new Map(primeiro.plano);
  if (igual) return { ...r, plano: base, fora: [] };
  // Tira o que pode esperar, comecando pelas que nada depende delas
  const cred = () => [...base.keys()].reduce((a, i) => a + ix.get(i).creditos, 0);
  const solta = i => descendentes(ix, i).size * 10 - ix.get(i).creditos;
  for (const i of [...base.keys()].sort((a, b) => solta(a) - solta(b))) {
    if (leve && cred() - ix.get(i).creditos < (opcoes.minimo || 1)) continue;
    const sem = new Map([...base].filter(([k]) => k !== i));
    if (noPrazo(sem)) base.delete(i);
  }
  if (leve) return { ...r, plano: base, fora: [] };
  const cheio = pedir({ fixas: base });
  if (cheio.plano && noPrazo(cheio.plano)) return { ...cheio, adiantou: true };
  return { ...r, plano: primeiro.plano, fora: r.fora.filter(i => !primeiro.plano.has(i)), adiantou: true };
}
// O que muda se o aluno repetir as reprovadas, em vez de passar em tudo que esta cursando.
// fim: semestres ate acabar as materias (null se nao achou). presas: liberadas so para quem passa.
// atrasoDoisTurnos: o atraso que sobra se quem repete aceitar turmas de manha e de noite, ou null se nao ajuda
export function compararCenarios(ix, st, atual, reprovadas, horarios, opcoes = {}) {
  const prox = proximoSemestre(atual);
  const cenario = quais => {
    const dep = fechar(st, quais), livres = [...ix.values()].filter(d => situacao(ix, dep, d.id) === 'liberada');
    const abertas = [...ix.values()].filter(d => dep[d.id] !== FEITA);
    const fim = abertas.length ? formaturaMaisCedo(ix, dep, atual, horarios, opcoes) : 0;
    const caminho = fim ? planoAte(ix, dep, atual, fim, horarios, opcoes) : [];
    return {
      fim, pico: Math.max(0, ...caminho.map(s => s.ids.reduce((a, i) => a + ix.get(i).creditos, 0))),
      creditos: abertas.reduce((a, d) => a + d.creditos, 0),
      livres: livres.map(d => d.id),
      abrem: livres.filter(d => oferta(d, prox, horarios[prox]) === 'sim').length,
    };
  };
  const passa = cenario(new Set()), repete = cenario(reprovadas);
  // A busca do caminho nao e exata: sem isto, repetir poderia parecer mais rapido que passar
  if (passa.fim != null && repete.fim != null) repete.fim = Math.max(passa.fim, repete.fim);
  const presas = passa.livres.filter(id => !repete.livres.includes(id));
  const atraso = passa.fim == null || repete.fim == null ? null : repete.fim - passa.fim;
  let atrasoDoisTurnos = null;
  if (atraso > 0 && opcoes.turno) {
    const n = formaturaMaisCedo(ix, fechar(st, reprovadas), atual, horarios, { ...opcoes, turno: null });
    if (n != null && n < repete.fim) atrasoDoisTurnos = Math.max(0, n - passa.fim);
  }
  return { passa, repete, presas, atraso, atrasoDoisTurnos };
}
