import * as L from './logica.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CHAVE = 'grade-uemg-engcomp';
const DIAS = ['', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const fmt = s => { const [a, n] = s.split('/'); return `${n}º semestre de ${a}`; };
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const CHECK = '<span class="caixa"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.5 3.5L13 4.5"/></svg></span>';

let cur, ix, horarios = {}, E, alvo = null, desfazer = null, tToast;

const novo = () => ({ st: {}, atual: L.semestreDaData(new Date()), escolhas: {}, turmas: {}, naoPassei: [], turno: 'noturno', ac: 0, ext: 0, visto: false });
const SEM = /^20\d\d\/[12]$/;

// So aceita o que faz sentido: serve para o navegador e para link recebido
function limpar(o) {
  const n = novo();
  if (!o || typeof o !== 'object') return n;
  const ids = x => Object.fromEntries(Object.entries(x || {}).filter(([i, v]) => ix.has(+i) && typeof v === 'string'));
  n.st = Object.fromEntries(Object.entries(ids(o.st)).filter(([, v]) => v === L.FEITA || v === L.CURSANDO));
  n.escolhas = ids(o.escolhas); n.turmas = ids(o.turmas);
  if (SEM.test(o.atual)) n.atual = o.atual;
  if (Array.isArray(o.naoPassei)) n.naoPassei = o.naoPassei.filter(i => ix.has(i));
  if (o.turno === 'matutino') n.turno = 'matutino';
  for (const k of ['ac', 'ext']) n[k] = Math.max(0, Math.min(999, Math.round(+o[k]) || 0));
  n.visto = !!o.visto;
  return n;
}
function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(E)); }
  catch { toast('Seu navegador não deixou salvar. Use "Copiar meu link" para guardar o progresso.'); }
}
function mudar(fn, msg) {
  const antes = JSON.stringify(E);
  $('#toast').hidden = true; // um "Desfazer" antigo apagaria o que veio depois
  fn(); salvar(); pintar();
  if (msg) toast(msg, 'Desfazer', () => { E = limpar(JSON.parse(antes)); salvar(); pintar(); });
}
function toast(msg, acao, fn) {
  clearTimeout(tToast);
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${acao ? `<button>${esc(acao)}</button>` : ''}`;
  desfazer = fn; t.hidden = false;
  tToast = setTimeout(() => { t.hidden = true; }, acao ? 9000 : 5000);
}
$('#toast').addEventListener('click', e => { if (e.target.closest('button')) { $('#toast').hidden = true; desfazer?.(); } });

const nome = id => ix.get(id).nome;
const curto = id => ix.get(id).curto || nome(id);
// Pontos de hifenizacao: nem todo navegador traz dicionario de portugues
const SILABAS = ['Adminis|tração', 'Empreen|dedorismo', 'Compu|tadores', 'Compu|tacionais', 'Compu|tação', 'Micro|contro|ladores', 'Micro|proces|sadores', 'Supervi|sionado', 'Desenvol|vimento', 'Servo|mecanismo', 'Compi|ladores', 'Recupe|ração', 'Progra|mação', 'Funda|mentos', 'Organi|zação', 'Eletrô|nicos', 'Dispo|sitivos', 'Inteli|gentes', 'Introdu|ção', 'Probabi|lidade', 'Instru|mental', 'Distri|buídos', 'Operacio|nais', 'Aplica|ções', 'Infor|mação', 'Profis|sional', 'Metodo|logia', 'Diferen|ciais']
  .map(s => [s.replaceAll('|', ''), s.replaceAll('|', '\u00ad')]);
const hif = s => SILABAS.reduce((t, [a, b]) => t.replaceAll(a, b), s).replace(/ ([IVX]+)$/, '\u00a0$1');
const sit = id => L.situacao(ix, E.st, id);

function marcar(id, s) {
  const d = ix.get(id);
  // Marcou como feita/cursando com pre-requisito em aberto: provavelmente esqueceu de marcar o anterior
  const abertos = s ? [...L.ancestrais(ix, id)].filter(p => E.st[p] !== L.FEITA) : [];
  mudar(() => { if (s) E.st[id] = s; else delete E.st[id]; delete E.escolhas[id]; E.visto = true; });
  if (abertos.length) {
    toast(`${d.nome} pede ${abertos.length === 1 ? nome(abertos[0]) : plural(abertos.length, 'matéria anterior', 'matérias anteriores')} em aberto.`,
      abertos.length === 1 ? 'Marcar também' : 'Marcar todas',
      () => mudar(() => abertos.forEach(p => { E.st[p] = L.FEITA; delete E.escolhas[p]; }), 'Pré-requisitos marcados como feitos.'));
  }
}

function pintarResumo() {
  const ds = cur.disciplinas, soma = f => ds.filter(f).reduce((a, d) => a + d.creditos, 0);
  const tot = soma(() => 1), f = soma(d => E.st[d.id] === L.FEITA), c = soma(d => E.st[d.id] === L.CURSANDO);
  const conta = s => ds.filter(d => sit(d.id) === s).length;
  const m = L.minimoSemestres(ix, E.st, E.atual, cur.creditosMax);
  const zero = !Object.keys(E.st).length;
  $('#resumo').innerHTML = `
    <div class="barra" role="img" aria-label="${f} de ${tot} créditos feitos, ${c} em andamento"><i class="f" style="width:${f / tot * 100}%"></i><i class="c" style="width:${c / tot * 100}%"></i></div>
    <div class="numeros">
      <span><b>${f}</b> de ${tot} créditos feitos</span>
      <span><b>${conta('cursando')}</b> cursando</span>
      <span><b>${conta('liberada')}</b> liberadas</span>
      <span><b>${conta('travada')}</b> travadas</span>
      ${zero ? '' : m.semestres ? `<span title="${esc(m.cadeia.map(nome).join(' → '))}">Faltam pelo menos <b>${plural(m.semestres, 'semestre', 'semestres')}</b> depois deste</span>` : c ? '<span>Último semestre de matérias</span>' : '<span><b>Todas as matérias feitas</b></span>'}
    </div>
    ${zero ? `<div class="comeco"><label for="ate">Para começar rápido, já concluí tudo até o</label>
      <select id="ate">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(p => `<option value="${p}">${p}º período</option>`).join('')}</select>
      <button class="btn principal" data-acao="ate">Marcar</button><span class="suave">Depois ajuste uma por uma na grade.</span></div>` : ''}`;
}

function cartao(d) {
  const s = sit(d.id), falta = L.faltando(ix, E.st, d.id);
  const extra = s === 'travada' ? `Falta ${falta.map(curto).join(' e ')}` : `${d.creditos} créditos`;
  return `<article class="card ${s}" data-id="${d.id}">
    <button class="tick" data-acao="tick" aria-pressed="${s === 'feita'}" aria-label="${esc(d.nome)}: ${s === 'feita' ? 'feita, desmarcar' : 'marcar como feita'}">${CHECK}</button>
    <button class="abre" data-acao="abrir"><strong>${esc(hif(d.nome))}</strong><small>${s === 'cursando' ? 'Cursando' : esc(extra)}</small></button>
  </article>`;
}
function pintarGrade() {
  const ps = [...new Set(cur.disciplinas.map(d => d.periodo))];
  const rolagem = $('.rola')?.scrollLeft || 0;
  $('#grade').innerHTML = `
    <div class="legenda"><span><i class="feita"></i>Feita</span><span><i class="cursando"></i>Cursando</span><span><i class="liberada"></i>Pode cursar</span><span><i class="travada"></i>Travada por pré-requisito</span></div>
    <div class="rola"><div class="mapa">
      ${ps.map(p => {
        const ds = cur.disciplinas.filter(d => d.periodo === p), todas = ds.every(d => E.st[d.id] === L.FEITA);
        return `<section class="periodo" aria-label="${p}º período"><header><h2>${p}º</h2><button class="link" data-acao="periodo" data-p="${p}" data-on="${todas ? '' : 1}">${todas ? 'desmarcar' : 'marcar todas'}</button></header>${ds.map(cartao).join('')}</section>`;
      }).join('')}
      <svg class="fios" aria-hidden="true"></svg>
    </div></div>
    <div class="horas">
      <label>Atividades complementares <input type="number" min="0" max="999" inputmode="numeric" data-horas="ac" value="${E.ac}"> de ${cur.horasComplementares} h</label>
      <label>Extensão <input type="number" min="0" max="999" inputmode="numeric" data-horas="ext" value="${E.ext}"> de ${cur.horasExtensao} h</label>
    </div>`;
  $('.rola').scrollLeft = rolagem;
}

// Acende a cadeia da materia e desenha as ligacoes
function focar(id) {
  const mapa = $('.mapa'), svg = $('.fios');
  if (!mapa) return;
  mapa.classList.toggle('foco', !!id);
  svg.innerHTML = '';
  mapa.querySelectorAll('.card').forEach(c => c.classList.remove('na', 'alvo'));
  if (!id) return;
  const na = new Set([id, ...L.ancestrais(ix, id), ...L.descendentes(ix, id)]);
  const el = i => mapa.querySelector(`.card[data-id="${i}"]`);
  na.forEach(i => el(i).classList.add('na'));
  if (alvo === id) el(id).classList.add('alvo');
  if (matchMedia('(max-width:900px)').matches) return;
  const o = mapa.getBoundingClientRect(), up = new Set([id, ...L.ancestrais(ix, id)]), down = new Set([id, ...L.descendentes(ix, id)]);
  let ds = '';
  for (const i of na) for (const p of ix.get(i).pre) {
    if (!(up.has(i) && up.has(p)) && !(down.has(i) && down.has(p))) continue;
    const a = el(p).getBoundingClientRect(), b = el(i).getBoundingClientRect();
    const x1 = a.right - o.left, y1 = a.top + a.height / 2 - o.top, x2 = b.left - o.left, y2 = b.top + b.height / 2 - o.top, m = x2 - 6;
    ds += `<path d="M${x1} ${y1}H${m}V${y2}H${x2}"/><circle cx="${x1}" cy="${y1}" r="3"/><circle cx="${x2}" cy="${y2}" r="3"/>`;
  }
  svg.innerHTML = ds;
}

const quando = t => {
  const por = {};
  t.aulas.forEach(([d, h]) => (por[d] ||= []).push(h));
  return Object.entries(por).map(([d, hs]) => `${DIAS[d].toLowerCase()} ${hs[0]}${hs.length > 1 ? ` (${hs.length} aulas)` : ''}`).join(', ');
};
const rotulo = t => `${t.titulo ? t.titulo + ', ' : ''}${t.turno}${t.turma ? ' turma ' + t.turma : ''}, ${t.periodo}º período: ${quando(t)}`;
function turmaDe(id, h, guardada) {
  const ts = L.turmasDe(ix.get(id), h);
  return ts.find(t => t.id === guardada) || ts.find(t => t.turno === E.turno && t.periodo === ix.get(id).periodo) || ts.find(t => t.turno === E.turno) || ts[0];
}

function pintarDetalhe() {
  const p = $('#detalhe');
  document.body.classList.toggle('com-detalhe', !!alvo);
  p.hidden = !alvo;
  if (!alvo) return;
  const d = ix.get(alvo), s = E.st[d.id] || '';
  const chips = (l, vazio) => l.length ? `<div class="chips">${l.map(i => `<button class="${sit(i)}" data-acao="ir" data-id="${i}">${esc(nome(i))}</button>`).join('')}</div>` : `<p class="suave">${vazio}</p>`;
  const h = horarios[E.atual], ts = L.turmasDe(d, h), tot = L.descendentes(ix, d.id).size;
  p.innerHTML = `
    <div class="cab"><div><h2>${esc(d.nome)}</h2><p class="suave">${d.periodo}º período, ${d.creditos} créditos, ${d.horas} horas${d.abre ? `. Costuma abrir no ${d.abre}º semestre do ano` : ''}</p></div>
      <button class="btn" data-acao="fechar">Fechar</button></div>
    <div class="seg" role="group" aria-label="Situação">
      ${[['', 'A fazer'], [L.CURSANDO, 'Cursando'], [L.FEITA, 'Feita']].map(([v, t]) => `<button data-acao="situacao" data-v="${v}" aria-pressed="${s === v}">${t}</button>`).join('')}</div>
    <div class="liga"><div><h3>Precisa de</h3>${chips(d.pre, 'Nenhum pré-requisito.')}</div>
      <div><h3>Libera${tot > d.abreCaminho.length ? ` (${tot} no total, contando as seguintes)` : ''}</h3>${chips(d.abreCaminho, 'Não trava nenhuma outra.')}</div></div>
    ${d.nota ? `<p>${esc(d.nota)}</p>` : ''}
    ${ts.length && d.tipo !== 'OP' ? `<div><h3>Turmas no ${fmt(E.atual)}</h3>${ts.map(t => `<p>${esc(rotulo(t))}. ${esc(t.professor)}, sala ${esc(t.sala)}</p>`).join('')}</div>` : ''}
    ${d.tipo === 'OP' ? `<details><summary>Optativas previstas no PPC</summary><p>${cur.optativas.map(esc).join(', ')}.</p></details>` : ''}`;
}

function pintarPlano() {
  const prox = L.proximoSemestre(E.atual), h = horarios[prox];
  const cursando = cur.disciplinas.filter(d => E.st[d.id] === L.CURSANDO);
  const nao = new Set(E.naoPassei.filter(i => E.st[i] === L.CURSANDO));
  const dep = L.fechar(E.st, nao);
  const abertas = cur.disciplinas.filter(d => !dep[d.id]);
  const livres = abertas.filter(d => L.situacao(ix, dep, d.id) === 'liberada');
  // Limpa escolhas que deixaram de valer (ex.: desmarcou um pre-requisito)
  for (const i of Object.keys(E.escolhas)) if (!livres.some(d => d.id === +i)) delete E.escolhas[i];
  const peso = d => L.descendentes(ix, d.id).size;
  const g = { sim: [], outro: [], fora: [] };
  livres.forEach(d => g[L.oferta(d, prox, h)].push(d));
  Object.values(g).forEach(l => l.sort((a, b) => peso(b) - peso(a) || a.periodo - b.periodo || a.id - b.id));
  const travadas = abertas.filter(d => !livres.includes(d));
  const item = d => {
    const on = d.id in E.escolhas, n = peso(d), ts = L.turmasDe(d, h), t = on && turmaDe(d.id, h, E.escolhas[d.id]);
    return `<li><label><input type="checkbox" data-escolha="${d.id}" ${on ? 'checked' : ''}><span><b>${esc(d.nome)}</b><small>${d.periodo}º período${n ? `, destrava ${plural(n, 'matéria', 'matérias')} pela frente` : ''}</small></span></label>
      ${on && ts.length > 1 ? `<select data-turma="${d.id}" aria-label="Turma de ${esc(d.nome)}">${ts.map(x => `<option value="${x.id}" ${x === t ? 'selected' : ''}>${esc(rotulo(x))}</option>`).join('')}</select>` : ''}
      <span class="cr">${d.creditos} cr</span></li>`;
  };
  const lista = l => `<ul class="lista">${l.map(item).join('')}</ul>`;
  const esc_ = Object.keys(E.escolhas).map(Number), cred = esc_.reduce((a, i) => a + ix.get(i).creditos, 0);
  const av = [];
  if (cred > cur.creditosMax) av.push(`Passou do limite de ${cur.creditosMax} créditos por semestre.`);
  if (cred && cred < cur.creditosMin) av.push(`O mínimo por semestre é ${cur.creditosMin} créditos.`);
  if (esc_.filter(i => [52, 59, 65].includes(i)).length > 1) av.push('Os estágios precisam ser feitos em semestres diferentes.');
  if (h) {
    const temas = esc_.filter(i => ix.get(i).tipo === 'OP').map(i => turmaDe(i, h, E.escolhas[i])?.titulo).filter(Boolean);
    if (new Set(temas).size < temas.length) av.push('Você escolheu a mesma optativa duas vezes. Troque a turma de uma delas.');
    const vistos = new Set();
    for (const [a, b, dia, hr] of L.conflitos(esc_.map(i => [i, turmaDe(i, h, E.escolhas[i])]).filter(x => x[1]))) {
      if (vistos.has(a + '-' + b)) continue; vistos.add(a + '-' + b);
      av.push(`${nome(a)} e ${nome(b)} batem na ${DIAS[dia].toLowerCase()} às ${hr}.`);
    }
  }
  $('#plano').innerHTML = `<div class="duas"><div>
    ${cursando.length ? `<div class="bloco"><h2>Como termina o ${fmt(E.atual)}</h2><p class="suave">Desmarque as que você acha que não vai passar e veja o que trava no próximo.</p>
      <ul class="lista">${cursando.map(d => {
        const presas = nao.has(d.id) ? [...L.descendentes(ix, d.id)].filter(i => !dep[i]).length : 0;
        return `<li><label><input type="checkbox" data-passei="${d.id}" ${nao.has(d.id) ? '' : 'checked'}><span><b>${esc(d.nome)}</b><small>${nao.has(d.id) ? `Vai repetir${presas ? `, segura ${plural(presas, 'matéria', 'matérias')} pela frente` : ''}` : 'Vou passar'}</small></span></label></li>`;
      }).join('')}</ul></div>` : ''}
    <div class="bloco"><h2>Você pode cursar no ${fmt(prox)}</h2>
      <p class="suave">${h ? 'Pelo horário publicado pela UEMG.' : 'O horário desse semestre ainda não está no site. A lista usa o semestre em que cada matéria costuma abrir.'} As que mais destravam vêm primeiro.</p>
      ${g.sim.length ? lista(g.sim) : '<p class="vazio">Nenhuma matéria liberada que costume abrir nesse semestre.</p>'}</div>
    ${g.fora.length ? `<div class="bloco"><h2>Liberadas, mas fora do horário publicado</h2><p class="suave">TCC e estágio às vezes não aparecem no quadro. Confirme com a coordenação.</p>${lista(g.fora)}</div>` : ''}
    ${g.outro.length ? `<details class="bloco"><summary>Liberadas, mas costumam abrir só no outro semestre (${g.outro.length})</summary>${lista(g.outro)}</details>` : ''}
    ${travadas.length ? `<details class="bloco"><summary>Ainda travadas (${travadas.length})</summary><ul class="lista">${travadas.map(d => `<li><span style="flex:1"><b>${esc(d.nome)}</b><small>Falta ${esc(L.faltando(ix, dep, d.id).map(nome).join(' e '))}</small></span><span class="cr">${d.periodo}º</span></li>`).join('')}</ul></details>` : ''}
  ${esc_.length ? `<div class="mini"><span><b>${cred}</b> créditos no plano${av.length ? `, ${plural(av.length, 'aviso', 'avisos')}` : ''}</span><button class="btn principal" data-acao="verplano">Ver plano</button></div>` : ''}
  </div>
  <aside class="lado"><h2>Seu plano</h2>
    <p><span class="total">${cred}</span> de até ${cur.creditosMax} créditos</p>
    ${esc_.length ? `<ul>${esc_.map(i => `<li>${esc(nome(i))}</li>`).join('')}</ul>` : '<p class="suave">Marque na lista as matérias que quer pegar.</p>'}
    ${av.map(a => `<p class="alerta">${esc(a)}</p>`).join('')}
    <button class="btn principal" data-acao="virar" ${esc_.length || cursando.length ? '' : 'disabled'}>Virar para o ${fmt(prox)}</button>
    <p class="suave">${cursando.length ? 'As marcadas como "vou passar" viram feitas e o plano vira o que você está cursando.' : 'O plano vira o que você está cursando.'}</p>
  </aside></div>`;
}

let fH = { sem: null, ver: null };
function pintarHorario() {
  const sems = Object.keys(horarios).sort().reverse();
  if (!fH.sem || !horarios[fH.sem]) fH.sem = horarios[E.atual] ? E.atual : sems[0];
  const h = horarios[fH.sem];
  if (!h) { $('#horario').innerHTML = '<p class="vazio">Nenhum horário cadastrado ainda.</p>'; return; }
  const minhas = cur.disciplinas.filter(d => E.st[d.id] === L.CURSANDO && fH.sem === E.atual);
  const ps = [...new Set(h.turmas.map(t => t.periodo))].sort((a, b) => a - b);
  if (fH.ver === null || (fH.ver === 'minhas' && !minhas.length)) fH.ver = minhas.length ? 'minhas' : String(ps[0]);
  const meu = fH.ver === 'minhas';
  const linhas = meu ? minhas.map(d => [d.id, turmaDe(d.id, h, E.turmas[d.id])]).filter(x => x[1])
    : h.turmas.filter(t => t.turno === E.turno && String(t.periodo) === fH.ver).map(t => [t.id, t]);
  const cel = {};
  for (const [k, t] of linhas) for (const [d, hr] of t.aulas) (cel[hr] ||= {}), (cel[hr][d] ||= []).push([k, t]);
  const horas = Object.keys(cel).sort((a, b) => parseInt(a.replace(':', '')) - parseInt(b.replace(':', '')));
  const dias = [1, 2, 3, 4, 5].concat(linhas.some(([, t]) => t.aulas.some(a => a[0] === 6)) ? 6 : []);
  const nm = t => t.disciplina === 'OP' ? `Optativa: ${t.titulo}` : nome(t.disciplina);
  // No celular: aulas seguidas da mesma turma viram um item so
  const blocos = d => {
    const bs = [];
    for (const [k, t] of linhas) for (const [dd, hr] of t.aulas) if (dd === d) {
      const u = bs.findLast(b => b.k === k);
      const bate = meu && cel[hr][d].length > 1;
      if (u && horas.indexOf(hr) - horas.indexOf(u.ate) === 1) { u.ate = hr; u.n++; u.bate ||= bate; } else bs.push({ k, t, de: hr, ate: hr, n: 1, bate });
    }
    return bs.sort((a, b) => horas.indexOf(a.de) - horas.indexOf(b.de)).map(b => `<li><b class="cr">${b.de}</b><button class="aula ${b.bate ? 'bate' : ''}" ${typeof b.t.disciplina === 'number' ? `data-acao="ir" data-id="${b.t.disciplina}"` : ''}>${esc(nm(b.t))}${b.t.turma ? ` (${esc(b.t.turma)})` : ''}<small>${plural(b.n, 'aula', 'aulas')}${b.bate ? ', choque de horário' : ''}. ${esc(b.t.professor)}, sala ${esc(b.t.sala)}</small></button></li>`).join('');
  };
  const sem = meu ? minhas.filter(d => !L.turmasDe(d, h).length) : [];
  const multi = meu ? minhas.filter(d => L.turmasDe(d, h).length > 1) : [];
  $('#horario').innerHTML = `
    <div class="filtros">
      <label>Semestre<select data-f="sem">${sems.map(s => `<option value="${s}" ${s === fH.sem ? 'selected' : ''}>${fmt(s)}</option>`).join('')}</select></label>
      <label>Turno<select data-f="turno">${['noturno', 'matutino'].map(t => `<option value="${t}" ${t === E.turno ? 'selected' : ''}>${t[0].toUpperCase() + t.slice(1)}</option>`).join('')}</select></label>
      <label>Mostrar<select data-f="ver">${minhas.length ? `<option value="minhas" ${meu ? 'selected' : ''}>As que estou cursando</option>` : ''}${ps.map(p => `<option value="${p}" ${String(p) === fH.ver ? 'selected' : ''}>${p}º período</option>`).join('')}</select></label>
    </div>
    ${horas.length ? `<div class="quadro-rola"><table class="quadro"><thead><tr><th scope="col">Hora</th>${dias.map(d => `<th scope="col">${DIAS[d]}</th>`).join('')}</tr></thead><tbody>
      ${horas.map(hr => `<tr><th scope="row">${hr}</th>${dias.map(d => `<td>${(cel[hr][d] || []).map(([, t], _, l) => {
        const c = typeof t.disciplina === 'number' && E.st[t.disciplina] === L.CURSANDO && fH.sem === E.atual;
        return `<button class="aula ${c && !meu ? 'cursando' : ''} ${l.length > 1 && meu ? 'bate' : ''}" ${typeof t.disciplina === 'number' ? `data-acao="ir" data-id="${t.disciplina}"` : ''}>${esc(nm(t))}${t.turma ? ` (${esc(t.turma)})` : ''}<small>${esc(t.professor)}, sala ${esc(t.sala)}</small></button>`;
      }).join('')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="dias">${dias.filter(d => horas.some(hr => cel[hr][d])).map(d => `<div><h2>${DIAS[d]}</h2><ul class="lista">${blocos(d)}</ul></div>`).join('')}</div>` : '<p class="vazio">Nenhuma aula para mostrar com esses filtros.</p>'}
    ${linhas.some(([, t]) => t.obs) ? `<p class="suave">${linhas.filter(([, t]) => t.obs).map(([, t]) => esc(`${nm(t)}: ${t.obs}`)).join('<br>')}</p>` : ''}
    ${sem.length ? `<p class="suave">Sem horário no quadro: ${sem.map(d => esc(d.nome)).join(', ')}.</p>` : ''}
    ${multi.length ? `<div class="bloco" style="margin-top:24px"><h2>Sua turma em cada matéria</h2><p class="suave">Mude aqui se você faz alguma em outro turno ou período.</p><ul class="lista">${multi.map(d => { const t = turmaDe(d.id, h, E.turmas[d.id]); return `<li><span style="flex:1;min-width:0"><b>${esc(d.nome)}</b><select data-minha="${d.id}" aria-label="Turma de ${esc(d.nome)}">${L.turmasDe(d, h).map(x => `<option value="${x.id}" ${x === t ? 'selected' : ''}>${esc(rotulo(x))}</option>`).join('')}</select></span></li>`; }).join('')}</ul></div>` : ''}`;
}

let aba = 'grade';
function pintar() {
  // Mantem o foco do teclado depois de redesenhar
  const a = document.activeElement, k = a?.dataset || {};
  const card = a?.closest?.('.card')?.dataset.id;
  const sel = card && k.acao ? `.card[data-id="${card}"] [data-acao="${k.acao}"]`
    : k.escolha ? `[data-escolha="${k.escolha}"]` : k.passei ? `[data-passei="${k.passei}"]` : k.f ? `[data-f="${k.f}"]`
    : k.turma ? `[data-turma="${k.turma}"]` : k.minha ? `[data-minha="${k.minha}"]` : k.p ? `[data-p="${k.p}"]` : k.acao === 'situacao' ? `[data-acao="situacao"][data-v="${k.v}"]` : null;
  const abertos = [...document.querySelectorAll('#plano details')].map(d => d.open && d.querySelector('summary').textContent.split('(')[0]);
  pintarResumo();
  document.querySelectorAll('[role=tab]').forEach(t => { const on = t.dataset.aba === aba; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $('#' + t.dataset.aba).hidden = !on; });
  if (aba === 'grade') pintarGrade();
  if (aba === 'plano') { pintarPlano(); document.querySelectorAll('#plano details').forEach(d => { d.open = abertos.includes(d.querySelector('summary').textContent.split('(')[0]); }); }
  if (aba === 'horario') pintarHorario();
  pintarDetalhe();
  if (aba === 'grade') focar(alvo);
  if (sel) $(sel)?.focus({ preventScroll: true });
}
function irAba(a) { aba = a; alvo = null; pintar(); }

document.addEventListener('click', e => {
  const tab = e.target.closest('[role=tab]');
  if (tab) return irAba(tab.dataset.aba);
  const b = e.target.closest('[data-acao]');
  if (!b) return;
  const id = +(b.dataset.id || b.closest('.card')?.dataset.id || alvo);
  const f = {
    tick: () => marcar(id, E.st[id] === L.FEITA ? '' : L.FEITA),
    abrir: () => { alvo = alvo === id ? null : id; pintarDetalhe(); focar(alvo); },
    ir: () => { alvo = id; pintarDetalhe(); if (aba === 'grade') { focar(id); $(`.card[data-id="${id}"]`).scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' }); } },
    fechar: () => { const v = alvo; alvo = null; pintarDetalhe(); if (aba === 'grade') { focar(null); $(`.card[data-id="${v}"] .abre`)?.focus({ preventScroll: true }); } },
    situacao: () => marcar(alvo, b.dataset.v),
    verplano: () => $('.lado').scrollIntoView({ behavior: 'smooth', block: 'center' }),
    periodo: () => { const p = +b.dataset.p, on = !!b.dataset.on; mudar(() => { cur.disciplinas.filter(d => d.periodo === p).forEach(d => { if (on) { E.st[d.id] = L.FEITA; delete E.escolhas[d.id]; } else delete E.st[d.id]; }); }, `${p}º período ${on ? 'marcado como feito' : 'desmarcado'}.`); },
    ate: () => { const n = +$('#ate').value; mudar(() => cur.disciplinas.filter(d => d.periodo <= n).forEach(d => { E.st[d.id] = L.FEITA; }), `Tudo até o ${n}º período marcado como feito.`); },
    virar: () => {
      const prox = L.proximoSemestre(E.atual);
      mudar(() => {
        E.st = L.fechar(E.st, new Set(E.naoPassei));
        E.turmas = {};
        for (const [i, t] of Object.entries(E.escolhas)) { E.st[i] = L.CURSANDO; const tt = turmaDe(+i, horarios[prox], t); if (tt) E.turmas[i] = tt.id; }
        E.escolhas = {}; E.naoPassei = []; E.atual = prox; fH = { sem: null, ver: null };
      }, `Pronto, você está no ${fmt(prox)}.`);
      scrollTo({ top: 0, behavior: 'smooth' });
    },
  }[b.dataset.acao];
  f?.();
});
document.addEventListener('change', e => {
  const t = e.target, k = t.dataset;
  if (k.escolha) mudar(() => { if (t.checked) E.escolhas[k.escolha] = ''; else delete E.escolhas[k.escolha]; });
  else if (k.turma) mudar(() => { E.escolhas[k.turma] = t.value; });
  else if (k.minha) mudar(() => { E.turmas[k.minha] = t.value; });
  else if (k.passei) mudar(() => { const i = +k.passei; E.naoPassei = t.checked ? E.naoPassei.filter(x => x !== i) : [...E.naoPassei, i]; });
  else if (k.horas) mudar(() => { E[k.horas] = Math.max(0, Math.min(999, Math.round(+t.value) || 0)); });
  else if (k.f === 'turno') mudar(() => { E.turno = t.value; E.turmas = {}; });
  else if (k.f) { fH[k.f] = t.value; if (k.f === 'sem') fH.ver = null; pintarHorario(); $(`[data-f="${k.f}"]`).focus(); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && alvo) return $('[data-acao=fechar]').click();
  if (e.target.role === 'tab' && ['ArrowRight', 'ArrowLeft'].includes(e.key)) {
    const ts = [...document.querySelectorAll('[role=tab]')], n = ts[(ts.indexOf(e.target) + (e.key === 'ArrowRight' ? 1 : ts.length - 1)) % ts.length];
    irAba(n.dataset.aba); n.focus();
  }
});
document.addEventListener('pointerover', e => {
  if (aba !== 'grade' || alvo || e.pointerType !== 'mouse') return;
  const c = e.target.closest?.('.card');
  focar(c ? +c.dataset.id : null);
});
addEventListener('resize', () => { if (aba === 'grade') focar(alvo); });

// O progresso vai depois do #, que o navegador nao envia ao servidor
function link() {
  const l = s => Object.keys(E.st).filter(i => E.st[i] === s).join('.');
  return `${location.origin}${location.pathname}#g=${l(L.FEITA)}_${l(L.CURSANDO)}_${E.atual.replace('/', '-')}_${E.turno[0]}_${E.ac}_${E.ext}`;
}
$('#compartilhar').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(link()); toast('Link copiado. Abra no celular ou guarde como cópia do seu progresso.'); }
  catch { prompt('Copie o link com o seu progresso:', link()); }
});
function lerLink() {
  const m = location.hash.match(/^#g=([\d.]*)_([\d.]*)_(20\d\d-[12])_([nm])_(\d+)_(\d+)$/);
  if (!m) return;
  history.replaceState(null, '', location.pathname);
  const st = {};
  m[1].split('.').filter(Boolean).forEach(i => { st[i] = L.FEITA; });
  m[2].split('.').filter(Boolean).forEach(i => { st[i] = L.CURSANDO; });
  const n = limpar({ st, atual: m[3].replace('-', '/'), turno: m[4] === 'm' ? 'matutino' : 'noturno', ac: m[5], ext: m[6] });
  if (JSON.stringify(n.st) === JSON.stringify(E.st)) return;
  const tinha = Object.keys(E.st).length;
  if (tinha && !confirm('Este link traz outro progresso. Substituir o que está salvo neste navegador?')) return;
  E = n; salvar();
}

const pega = async u => { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error(u); return r.json(); };
try {
  const [c, sems] = await Promise.all([pega('dados/curriculo.json'), pega('dados/semestres.json')]);
  cur = c; ix = L.indexar(c);
  (await Promise.all(sems.map(s => pega(`dados/horario-${s.replace('/', '-')}.json`).catch(() => null)))).forEach(h => { if (h) horarios[h.semestre] = h; });
  let salvo = null;
  try { salvo = JSON.parse(localStorage.getItem(CHAVE)); } catch { /* sem dados salvos */ }
  E = limpar(salvo);
  lerLink();
  $('#rodape').innerHTML = `<p>Matérias e pré-requisitos do <a href="${esc(c.ppc.url)}">${esc(c.ppc.titulo)}</a>. Horários da <a href="${esc(c.horariosUrl)}">página da UEMG Divinópolis</a>.</p>
    <p>Site feito por aluno, sem vínculo oficial com a UEMG. Na matrícula, vale o que a coordenação confirmar. Seu progresso fica salvo só neste navegador.</p>`;
  pintar();
} catch (err) {
  console.error(err);
  $('#grade').innerHTML = '<p class="vazio">Não deu para carregar as matérias. Confira a internet e recarregue a página.</p>';
}
