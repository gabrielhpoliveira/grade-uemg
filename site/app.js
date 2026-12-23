import * as L from './logica.js';
import { conta, guardar, iniciar } from './conta.js';
import * as O from './offline.js';
import { TEXTOS, janelaTexto } from './textos.js';
import * as R from './relatorio.js';
import * as P from './planilha.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CHAVE = 'grade-uemg-engcomp';
// So existe no arquivo baixado para usar sem internet: { site, data, arquivos }
const embutido = JSON.parse($('#embutido')?.textContent || 'null');
const DIAS = ['', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const fmt = s => { const [a, n] = s.split('/'); return `${n}º semestre de ${a}`; };
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const CHECK = '<span class="caixa"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.5 3.5L13 4.5"/></svg></span>';

const TURNO = { matutino: 'Manhã', noturno: 'Noite' };
let cur, ix, tab, tipoDe, horarios = {}, E, alvo = null, desfazer = null, tToast;

const novo = () => ({ st: {}, atual: L.semestreDaData(new Date()), escolhas: {}, turmas: {}, naoPassei: [], turno: 'noturno', atividades: [], visto: false });
const novoId = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(36)).join('');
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
  if (Array.isArray(o.atividades)) n.atividades = o.atividades.map(limparAtividade).filter(Boolean).slice(0, MAX_ATIVIDADES);
  // Antes o site guardava so o total de horas: vira um item na lista
  else for (const [k, tipo] of [['ac', 'v1'], ['ext', 'v2']]) if (+o[k] > 0) n.atividades.push(limparAtividade({ tipo, nome: 'Horas que eu já tinha anotado', horas: +o[k] }));
  n.visto = !!o.visto;
  return n;
}
const MAX_ATIVIDADES = 200;
function limparAtividade(a) {
  const nome = String(a?.nome ?? '').trim().slice(0, 120), horas = Math.round(Math.min(999, +a?.horas) * 10) / 10;
  if (!nome || !(horas > 0) || !tipoDe.has(a.tipo)) return null;
  return { id: typeof a.id === 'string' && /^\w{1,20}$/.test(a.id) ? a.id : novoId(), tipo: a.tipo, nome, horas, data: /^\d{4}-\d\d-\d\d$/.test(a.data) ? a.data : '', link: L.linkSeguro(a.link) };
}
function salvar() {
  if (conta.eu) return guardar(E);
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
      <div class="turno"><span id="r-turno">Estudo de</span><div class="seg" role="group" aria-labelledby="r-turno">${Object.entries(TURNO).map(([v, t]) => `<button data-acao="turno" data-turno="${v}" aria-pressed="${E.turno === v}">${t.toLowerCase()}</button>`).join('')}</div></div>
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
  const rolagem = $('.rola')?.scrollLeft || 0, hs = L.contarHoras(tab, E.atividades);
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
      <span>Atividades complementares: <b>${num(hs.ac)}</b> de ${cur.horasComplementares} h</span>
      <span>Extensão: <b>${num(hs.ext)}</b> de ${cur.horasExtensao} h</span>
      <button class="link" data-acao="atividades">Registrar atividades</button>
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
const rotulo = t => `${t.titulo ? t.titulo + ', ' : ''}${TURNO[t.turno].toLowerCase()}${t.turma ? ' turma ' + t.turma : ''}, ${t.periodo}º período: ${quando(t)}`;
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
    ${sit(d.id) === 'travada' ? `<p><button class="btn" data-acao="vercaminho">Ver o caminho até ela</button></p>` : ''}
    ${d.nota ? `<p>${esc(d.nota)}</p>` : ''}
    ${ts.length && d.tipo !== 'OP' ? `<div><h3>Turmas no ${fmt(E.atual)}</h3>${ts.map(t => `<p>${esc(rotulo(t))}. ${esc(t.professor)}, sala ${esc(t.sala)}</p>`).join('')}</div>` : ''}
    ${d.tipo === 'OP' ? `<details><summary>Optativas previstas no PPC</summary><p>${cur.optativas.map(esc).join(', ')}.</p></details>` : ''}`;
}

// ---------- montar o semestre ----------
const OBJETIVOS = {
  regular: ['Ficar em dia', 'Primeiro as atrasadas, depois as do seu período.'],
  maximo: ['Pegar o máximo', 'O maior número de créditos que couber, sem deixar as atrasadas para trás.'],
  completar: ['Completar meu plano', 'Mantém o que você marcou e enche com o que couber.'],
};
let soTurno = true, recado = null, meta = 0; // meta: em quantos semestres quer se formar; 0 = o mais cedo
const turnoAceito = () => soTurno ? E.turno : null;
const listar = ids => ids.map(curto).join(', ');
function sugerirPlano(objetivo) {
  const prox = L.proximoSemestre(E.atual), h = horarios[prox], fixas = new Map();
  if (objetivo === 'completar') {
    for (const [i, t] of Object.entries(E.escolhas)) fixas.set(+i, turmaDe(+i, h, t) || null);
  }
  const st = L.fechar(E.st, new Set(E.naoPassei));
  const r = L.sugerir(ix, st, prox, h, { objetivo, turno: turnoAceito(), teto: cur.creditosMax, fixas });
  if (!r.plano) return toast('As que você marcou já batem ou passam do limite. Desmarque uma e tente de novo.');
  if (!r.plano.size) return toast('Não achei matéria liberada para esse semestre.');
  const partes = [];
  if (objetivo === 'regular') partes.push(`Usei as atrasadas e as do ${r.vez}º período.`);
  const fora = r.fora.filter(i => ix.get(i).periodo <= r.vez); // as adiantadas nao fazem falta agora
  if (fora.length) partes.push(`Ficou de fora, por ${h ? 'choque ou ' : ''}limite de créditos: ${listar(fora)}.`);
  if (r.outroTurno.length) partes.push(`Só tem turma no outro turno: ${listar(r.outroTurno)}.`);
  const semHora = h ? [...r.plano].filter(([, t]) => !t).map(([i]) => i) : [];
  if (semHora.length) partes.push(`Sem horário no quadro, confira o choque: ${listar(semHora)}.`);
  if (!h) partes.push('O horário ainda não saiu, então não deu para conferir choque.');
  mudar(() => {
    E.escolhas = Object.fromEntries([...r.plano].map(([i, t]) => [i, t?.id || '']));
    recado = { texto: partes.join(' '), de: JSON.stringify(E.escolhas) };
  }, `Plano montado com ${plural(r.plano.size, 'matéria', 'matérias')}.`);
}
function blocoMontar(prox, temPlano) {
  const vale = recado?.de === JSON.stringify(E.escolhas);
  return `<div class="bloco montar"><h2>Montar o ${fmt(prox)} para mim</h2>
    <p class="suave">Escolha um objetivo. Dá para mudar tudo depois na lista.</p>
    <ul class="lista">${Object.entries(OBJETIVOS).filter(([k]) => k !== 'completar' || temPlano).map(([k, [t, d]]) =>
    `<li><span class="oque"><b>${t}</b><small>${d}</small></span>
      <button class="btn" data-acao="montar" data-objetivo="${k}" aria-label="Montar: ${t}">Montar</button>
    </li>`).join('')}</ul>
    <label class="opcao"><input type="checkbox" data-soturno ${soTurno ? 'checked' : ''}>
      Só turmas da ${TURNO[E.turno].toLowerCase()}</label>
    ${vale && recado.texto ? `<p class="recado" role="status">${esc(recado.texto)}</p>` : ''}</div>`;
}
let memoria = {}; // o calculo ate a formatura so roda de novo quando algo que ele usa muda
function blocoFormatura(st) {
  const chave = JSON.stringify([st, E.atual, turnoAceito()]);
  const op = { turno: turnoAceito(), teto: cur.creditosMax };
  if (cur.disciplinas.every(d => st[d.id] === L.FEITA)) { memoria = {}; return ''; }
  if (memoria.chave !== chave) memoria = { chave, min: L.formaturaMaisCedo(ix, st, E.atual, horarios, op), planos: {} };
  const { min, planos } = memoria;
  if (!min) return '';
  const n = Math.min(min + 6, Math.max(min, meta || min));
  const plano = planos[n] ||= L.planoAte(ix, st, E.atual, n, horarios, op);
  memoria.mostrado = plano;
  const fins = [];
  for (let s = E.atual, i = 1; i <= min + 6; i++) { s = L.proximoSemestre(s); if (i >= min) fins.push([i, s]); }
  const cr = ids => ids.reduce((a, i) => a + ix.get(i).creditos, 0);
  return `<div class="bloco"><h2>Até a formatura</h2>
    <p class="suave">Um caminho possível, com a menor carga por semestre que achei para o prazo.</p>
    <label class="campo prazo">Quero terminar as matérias no<select data-meta>${fins.map(([i, s]) =>
    `<option value="${i}" ${i === n ? 'selected' : ''}>${fmt(s)}${i === min ? ', o mais cedo que achei' : ''}</option>`)
    .join('')}</select></label>
    ${plano ? `<ol class="lista">${plano.map((s, i) => `<li><span class="oque"><b>${fmt(s.semestre)}</b>
      <small>${s.ids.length ? esc(s.ids.map(nome).join(', ')) : 'Nenhuma matéria'}</small>
      ${i ? '' : '<button class="link" data-acao="usarcaminho">Usar no meu plano</button>'}</span>
      <span class="cr">${cr(s.ids)} cr</span></li>`).join('')}</ol>`
    : '<p class="vazio">Não achei um caminho para esse prazo. Escolha outro semestre.</p>'}
    <p class="suave dica">É uma estimativa: semestre sem horário publicado usa o último parecido, se houver.
      As turmas mudam.
      Horas complementares e extensão são contadas à parte.</p></div>`;
}

let comparado = {}; // como a memoria da formatura: so refaz a conta quando algo muda
function blocoComparar(nao) {
  if (!nao.size) return '<p class="suave dica">Ao desmarcar uma, aparece aqui o que muda até a formatura.</p>';
  const chave = JSON.stringify([E.st, E.atual, [...nao], turnoAceito()]);
  if (comparado.chave !== chave) {
    const op = { turno: turnoAceito(), teto: cur.creditosMax };
    comparado = { chave, r: L.compararCenarios(ix, E.st, E.atual, nao, horarios, op) };
  }
  const { passa, repete, presas, atraso, atrasoDoisTurnos } = comparado.r;
  const fim = n => {
    if (n == null) return 'Não achei um caminho';
    let s = E.atual;
    for (let i = 0; i < n; i++) s = L.proximoSemestre(s);
    return fmt(s);
  };
  const lado = (titulo, c) => `<section class="meta"><h3>${titulo}</h3>
    <p>Matérias até o <b>${fim(c.fim)}</b></p>
    <p class="suave">${plural(c.abrem, 'matéria', 'matérias')} para escolher no próximo semestre</p></section>`;
  const efeito = atraso == null ? 'Não deu para estimar o atraso.'
    : atraso ? `Repetir atrasa a formatura em ${plural(atraso, 'semestre', 'semestres')}.`
      : 'Repetir não atrasa a formatura, se você encaixar as que faltam nos próximos semestres.';
  const menor = plural(atrasoDoisTurnos, 'semestre', 'semestres');
  const saida = atrasoDoisTurnos == null ? ''
    : atrasoDoisTurnos ? ` Com turmas nos dois turnos, o atraso cai para ${menor}.`
      : ' Com alguma turma no outro turno, dá para não atrasar.';
  return `<div class="comparar" role="status"><div class="metas">
      ${lado('Se passar em todas', passa)}${lado(`Se repetir ${esc(listar([...nao]))}`, repete)}</div>
    <p><b>${efeito}</b>${saida}${presas.length ? ` Ficam travadas no próximo: ${esc(listar(presas))}.` : ''}</p>
    <p class="suave dica">É uma estimativa, pelo caminho mais curto que achei
      e pelos últimos horários publicados.</p></div>`;
}
let destino = 0, avisos = []; // destino: a materia em que o aluno quer chegar
function blocoDestino(st, prox) {
  const travadas = cur.disciplinas.filter(d => L.situacao(ix, st, d.id) === 'travada');
  if (!travadas.length) return '';
  if (!travadas.some(d => d.id === destino)) destino = 0;
  const passos = destino ? L.caminhoAte(ix, st, E.atual, destino, horarios) : [];
  const folga = (m, s) => m.ate === s ? '' : ` (pode ficar até o ${fmt(m.ate)})`;
  const op = d => `<option value="${d.id}" ${d.id === destino ? 'selected' : ''}>${esc(d.nome)}</option>`;
  const agora = passos[0]?.semestre === prox ? passos[0].materias.map(m => m.id) : [];
  const falta = agora.filter(i => !(i in E.escolhas));
  return `<div class="bloco" id="destino"><h2>Chegar em uma matéria</h2>
    <p class="suave">Escolha uma que está travada e veja o que cursar antes, e quando.</p>
    <label class="campo prazo">Quero cursar<select data-destino><option value="">Escolha a matéria</option>
      ${travadas.map(op).join('')}
    </select></label>
    ${passos.length ? `<ol class="lista">${passos.map(p => `<li><span class="oque"><b>${fmt(p.semestre)}</b>
      <small>${p.materias.map(m => esc(nome(m.id)) + folga(m, p.semestre)).join(', ')}</small>
      </span></li>`).join('')}</ol>
    ${falta.length ? '<p><button class="btn" data-acao="usardestino">Pôr as primeiras no meu plano</button></p>' : ''}
    <p class="suave dica">É o mais cedo pelos pré-requisitos e pelo semestre em que cada uma costuma abrir.
      Não confere choque nem limite de créditos dos semestres seguintes.
      ${passos.some(p => p.materias.some(m => L.ehEstagio(ix.get(m.id))))
    ? 'Estágio, pelo PPC, só do 7º período em diante.' : ''}</p>` : ''}</div>`;
}
function imprimir() {
  const prox = L.proximoSemestre(E.atual), h = horarios[prox], hs = L.contarHoras(tab, E.atividades);
  const cr = ids => ids.reduce((a, i) => a + ix.get(i).creditos, 0), ids = Object.keys(E.escolhas).map(Number);
  const com = s => cur.disciplinas.filter(d => E.st[d.id] === s).map(d => d.id);
  const turma = i => { const t = turmaDe(i, h, E.escolhas[i]); return t ? rotulo(t) : 'Sem horário publicado'; };
  $('.relatorio').innerHTML = R.montarRelatorio({
    curso: esc(cur.curso), data: dataBR(hoje()), turno: TURNO[E.turno].toLowerCase(), semestre: fmt(prox),
    resumo: [`${cr(com(L.FEITA))} de ${cr([...ix.keys()])} créditos feitos`,
      `Atividades complementares: ${num(hs.ac)} de ${cur.horasComplementares} h`,
      `Extensão: ${num(hs.ext)} de ${cur.horasExtensao} h`],
    cursando: com(L.CURSANDO).map(i => esc(nome(i))),
    plano: ids.map(i => ({ nome: esc(nome(i)), creditos: ix.get(i).creditos, turma: esc(turma(i)) })),
    creditos: cr(ids), avisos: avisos.map(esc),
    caminho: (memoria.mostrado || []).filter(s => s.ids.length)
      .map(s => ({ semestre: fmt(s.semestre), materias: esc(s.ids.map(nome).join(', ')), creditos: cr(s.ids) })),
  });
  print();
}

// ---------- relatorio do que falta e planilha ----------
function imprimirFalta() {
  const ds = cur.disciplinas, hs = L.contarHoras(tab, E.atividades), soma = (l, k) => l.reduce((a, d) => a + d[k], 0);
  const faltam = ds.filter(d => !E.st[d.id]), cursando = ds.filter(d => E.st[d.id] === L.CURSANDO);
  const m = L.minimoSemestres(ix, E.st, E.atual, cur.creditosMax);
  const conta = (nomeConta, tem, pede) => [nomeConta, ...[tem, pede, Math.max(0, pede - tem)].map(h => `${num(h)} h`)];
  $('.relatorio').innerHTML = R.montarFalta({
    curso: esc(cur.curso), data: dataBR(hoje()), turno: TURNO[E.turno].toLowerCase(),
    resumo: [`${soma(ds.filter(d => E.st[d.id] === L.FEITA), 'creditos')} de ${soma(ds, 'creditos')} créditos feitos`,
      `${plural(cursando.length, 'matéria', 'matérias')} em andamento`,
      `${plural(faltam.length, 'matéria', 'matérias')} por fazer: ${soma(faltam, 'creditos')} créditos
        e ${num(soma(faltam, 'horas'))} horas de aula`,
      ...(m.semestres ? [`Pelo menos ${plural(m.semestres, 'semestre', 'semestres')} depois do ${fmt(E.atual)}`] : [])],
    cursando: cursando.map(d => esc(d.nome)),
    materias: faltam.map(d => [`${d.periodo}º`, esc(d.nome), d.creditos, sit(d.id) === 'liberada' ? 'Pode cursar'
      : `Falta ${esc(L.faltando(ix, E.st, d.id).map(nome).join(' e '))}`]),
    horas: [conta('Atividades complementares', hs.ac, cur.horasComplementares),
      conta('Extensão', hs.ext, cur.horasExtensao)],
    atividades: E.atividades.map(a => {
      const t = tipoDe.get(a.tipo), informado = t.cada ? plural(a.horas, 'item', 'itens') : `${num(a.horas)} h`;
      return [esc(a.nome), esc(t.nome), a.data && dataBR(a.data), informado, `${num(hs.vale[a.id])} h`];
    }),
  });
  $('#relatorios').close();
  print();
}
let planilha = null; // a que foi aberta e espera o aluno conferir: { materias, atividades }
async function abrirPlanilha(campo) {
  const [f] = campo.files, falha = m => { $('#relatorios').close(); toast(m); };
  campo.value = '';
  if (!f) return;
  let p = null;
  try { if (f.size < 5e6) p = await P.lerPlanilha(new Uint8Array(await f.arrayBuffer()), ix, tab); }
  catch { return falha('Não consegui ler esse arquivo. Salve a planilha como .xlsx e tente de novo.'); }
  if (!p) return falha('Não achei as colunas Matéria e Situação nem a lista de atividades nesse arquivo.');
  const { avisos: atencao } = p, materias = [...p.materias].filter(([i, s]) => (E.st[i] || '') !== s);
  let atividades = p.atividades && p.atividades.map(a => {
    const limpa = limparAtividade(a);
    if (!limpa) atencao.push(`Atividades, linha ${a.linha}: preencha a atividade, o tipo da lista e as horas.`);
    else if (a.link && !limpa.link) atencao.push(`Atividades, linha ${a.linha}: o link não é um endereço da web.`);
    return limpa;
  }).filter(Boolean);
  if (atividades?.length > MAX_ATIVIDADES) {
    atencao.push(`Só cabem ${MAX_ATIVIDADES} atividades. As últimas ficam de fora.`);
    atividades = atividades.slice(0, MAX_ATIVIDADES);
  }
  const semId = l => JSON.stringify(l.map(a => ({ ...a, id: '' })));
  if (atividades && semId(atividades) === semId(E.atividades)) atividades = null;
  const quais = s => materias.filter(x => x[1] === s).map(([i]) => esc(nome(i)));
  const grupo = (t, l) => l.length ? [`<b>${t}:</b> ${l.join(', ')}`] : [];
  const antes = E.atividades.length;
  planilha = { materias, atividades };
  $('#relatorios').innerHTML = R.janelaConferir({
    mudancas: [...grupo('Ficam feitas', quais(L.FEITA)), ...grupo('Ficam cursando', quais(L.CURSANDO)),
      ...grupo('Voltam para a fazer', quais('')),
      ...(atividades ? [`<b>Atividades:</b> a lista de ${antes} dá lugar à da planilha,
        com ${atividades.length}`] : [])],
    avisos: atencao.map(esc), nada: !materias.length && !atividades,
  });
}
function usarPlanilha() {
  const { materias, atividades } = planilha;
  $('#relatorios').close();
  rasc = {};
  mudar(() => {
    for (const [i, s] of materias) { if (s) E.st[i] = s; else delete E.st[i]; delete E.escolhas[i]; }
    if (atividades) E.atividades = atividades;
    E.visto = true;
  }, 'Planilha aberta. O que ela tem está na tela.');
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
  const noPlano = h ? Object.keys(E.escolhas).map(i => [+i, turmaDe(+i, h, E.escolhas[i])]).filter(x => x[1]) : [];
  const urgentes = new Set(L.naoPodemEsperar(ix, dep, E.atual, horarios, cur.creditosMax));
  const item = d => {
    const bate = d.id in E.escolhas ? [] : L.bateCom(d, h, turnoAceito(), noPlano);
    const on = d.id in E.escolhas, n = peso(d), ts = L.turmasDe(d, h), t = on && turmaDe(d.id, h, E.escolhas[d.id]);
    const soOutro = ts.length && d.tipo !== 'OP' && !ts.some(x => x.turno === E.turno);
    return `<li><label><input type="checkbox" data-escolha="${d.id}" ${on ? 'checked' : ''}><span><b>${esc(d.nome)}</b><small>${d.periodo}º período${n ? `, destrava ${plural(n, 'matéria', 'matérias')} pela frente` : ''}${soOutro ? `. Só tem turma de ${TURNO[ts[0].turno].toLowerCase()}` : ''}${bate.length
      ? `<span class="nao-cabe">Bate com ${esc(bate.map(curto).join(' e '))}</span>` : ''}
      ${urgentes.has(d.id) ? '<span class="urgente">Se ficar para depois, atrasa a formatura</span>' : ''}
      </small></span></label>
      ${on && ts.length > 1 ? `<select data-turma="${d.id}" aria-label="Turma de ${esc(d.nome)}">${ts.map(x => `<option value="${x.id}" ${x === t ? 'selected' : ''}>${esc(rotulo(x))}</option>`).join('')}</select>` : ''}
      <span class="cr">${d.creditos} cr</span></li>`;
  };
  const lista = l => `<ul class="lista">${l.map(item).join('')}</ul>`;
  const esc_ = Object.keys(E.escolhas).map(Number), cred = esc_.reduce((a, i) => a + ix.get(i).creditos, 0);
  const av = [];
  if (cred > cur.creditosMax) av.push(`Passou do limite de ${cur.creditosMax} créditos por semestre.`);
  if (cred && cred < cur.creditosMin) av.push(`O mínimo por semestre é ${cur.creditosMin} créditos.`);
  if (esc_.filter(i => L.ehEstagio(ix.get(i))).length > 1) av.push('Os estágios precisam ser feitos em semestres diferentes.');
  if (h) {
    const temas = esc_.filter(i => ix.get(i).tipo === 'OP').map(i => turmaDe(i, h, E.escolhas[i])?.titulo).filter(Boolean);
    if (new Set(temas).size < temas.length) av.push('Você escolheu a mesma optativa duas vezes. Troque a turma de uma delas.');
    const vistos = new Set();
    for (const [a, b, dia, hr] of L.conflitos(esc_.map(i => [i, turmaDe(i, h, E.escolhas[i])]).filter(x => x[1]))) {
      if (vistos.has(a + '-' + b)) continue; vistos.add(a + '-' + b);
      av.push(`${nome(a)} e ${nome(b)} batem na ${DIAS[dia].toLowerCase()} às ${hr}.`);
    }
  }
  avisos = av;
  $('#plano').innerHTML = `<div class="duas"><div>
    ${cursando.length ? `<div class="bloco"><h2>Como termina o ${fmt(E.atual)}</h2><p class="suave">Desmarque as que você acha que não vai passar e veja o que trava no próximo.</p>
      <ul class="lista">${cursando.map(d => {
        const presas = nao.has(d.id) ? [...L.descendentes(ix, d.id)].filter(i => !dep[i]).length : 0;
        return `<li><label><input type="checkbox" data-passei="${d.id}" ${nao.has(d.id) ? '' : 'checked'}><span><b>${esc(d.nome)}</b><small>${nao.has(d.id) ? `Vai repetir${presas ? `, segura ${plural(presas, 'matéria', 'matérias')} pela frente` : ''}` : 'Vou passar'}</small></span></label></li>`;
      }).join('')}</ul>${blocoComparar(nao)}</div>` : ''}
    ${livres.length ? blocoMontar(prox, Object.keys(E.escolhas).length > 0) : ''}
    <div class="bloco"><h2>Você pode cursar no ${fmt(prox)}</h2>
      <p class="suave">${h ? 'Pelo horário publicado pela UEMG.' : 'O horário desse semestre ainda não está no site. A lista usa o semestre em que cada matéria costuma abrir.'} As que mais destravam vêm primeiro.</p>
      ${g.sim.length ? lista(g.sim) : '<p class="vazio">Nenhuma matéria liberada que costume abrir nesse semestre.</p>'}</div>
    ${g.fora.length ? `<div class="bloco"><h2>Liberadas, mas fora do horário publicado</h2><p class="suave">TCC e estágio às vezes não aparecem no quadro. Confirme com a coordenação.</p>${lista(g.fora)}</div>` : ''}
    ${g.outro.length ? `<details class="bloco"><summary>Liberadas, mas costumam abrir só no outro semestre (${g.outro.length})</summary>${lista(g.outro)}</details>` : ''}
    ${travadas.length ? `<details class="bloco"><summary>Ainda travadas (${travadas.length})</summary><ul class="lista">${travadas.map(d => `<li><span style="flex:1"><b>${esc(d.nome)}</b><small>Falta ${esc(L.faltando(ix, dep, d.id).map(nome).join(' e '))}</small></span><span class="cr">${d.periodo}º</span></li>`).join('')}</ul></details>` : ''}
  ${blocoDestino(dep, prox)}
  ${blocoFormatura(dep)}
  ${esc_.length ? `<div class="mini"><span><b>${cred}</b> créditos no plano${av.length ? `, ${plural(av.length, 'aviso', 'avisos')}` : ''}</span><button class="btn principal" data-acao="verplano">Ver plano</button></div>` : ''}
  </div>
  <aside class="lado"><h2>Seu plano</h2>
    <p><span class="total">${cred}</span> de até ${cur.creditosMax} créditos</p>
    ${esc_.length ? `<ul>${esc_.map(i => `<li>${esc(nome(i))}</li>`).join('')}</ul>` : '<p class="suave">Marque na lista as matérias que quer pegar.</p>'}
    ${av.map(a => `<p class="alerta">${esc(a)}</p>`).join('')}
    <button class="btn principal" data-acao="virar" ${esc_.length || cursando.length ? '' : 'disabled'}>Virar para o ${fmt(prox)}</button>
    <p class="suave">${cursando.length ? 'As marcadas como "vou passar" viram feitas e o plano vira o que você está cursando.' : 'O plano vira o que você está cursando.'}</p>
    <button class="btn" data-acao="imprimir">Imprimir ou salvar em PDF</button>
  </aside></div>`;
}

let fH = { sem: null, ver: null, turno: null };
function pintarHorario() {
  const turno = fH.turno || E.turno;
  const sems = Object.keys(horarios).sort().reverse();
  if (!fH.sem || !horarios[fH.sem]) fH.sem = horarios[E.atual] ? E.atual : sems[0];
  const h = horarios[fH.sem];
  if (!h) { $('#horario').innerHTML = '<p class="vazio">Nenhum horário cadastrado ainda.</p>'; return; }
  const minhas = cur.disciplinas.filter(d => E.st[d.id] === L.CURSANDO && fH.sem === E.atual);
  const ps = [...new Set(h.turmas.map(t => t.periodo))].sort((a, b) => a - b);
  if (fH.ver === null || (fH.ver === 'minhas' && !minhas.length)) fH.ver = minhas.length ? 'minhas' : String(ps[0]);
  const meu = fH.ver === 'minhas';
  const linhas = meu ? minhas.map(d => [d.id, turmaDe(d.id, h, E.turmas[d.id])]).filter(x => x[1])
    : h.turmas.filter(t => t.turno === turno && String(t.periodo) === fH.ver).map(t => [t.id, t]);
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
      ${meu ? '' : `<label>Turno<select data-f="turno">${Object.entries(TURNO).map(([v, t]) => `<option value="${v}" ${v === turno ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`}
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

// ---------- atividades complementares e de extensao ----------
const num = n => n.toLocaleString('pt-BR');
const dataBR = d => d.split('-').reverse().join('/');
const hoje = () => new Date().toLocaleDateString('sv-SE'); // AAAA-MM-DD no fuso do aluno
let rasc = {}; // o que esta no formulario, para nao perder quando a tela redesenha
const NOME_CONTA = { ac: 'Complementares', ext: 'Extensão' };
function dicaTipo() {
  const t = tipoDe.get(rasc.tipo);
  if (!t) return 'O tipo define quanto das horas é aproveitado.';
  const vale = t.cada ? `Cada uma vale ${t.cada} h.` : t.limite ? `Aproveita ${t.pct}% das horas, até ${t.limite} h somando todas desse tipo.` : 'Entra com o total informado.';
  return `${vale} Comprovante: ${t.comprovante[0].toLowerCase() + t.comprovante.slice(1)}.`;
}
const rotuloHoras = () => tipoDe.get(rasc.tipo)?.cada ? 'Quantidade' : 'Horas';
function pintarAtividades() {
  const r = L.contarHoras(tab, E.atividades), edita = E.atividades.some(a => a.id === rasc.id);
  const grupos = c => tab.grupos.filter(g => g.conta === c);
  const quadro = (c, total) => `<section class="meta"><h2>${NOME_CONTA[c]}</h2><p><span class="total">${num(r[c])}</span> de ${total} h</p>
    <div class="barra" role="img" aria-label="${num(r[c])} de ${total} horas"><i class="f" style="width:${Math.min(100, r[c] / total * 100)}%"></i></div>
    ${c === 'ac' ? `<dl>${grupos(c).filter(g => g.max || r.noGrupo[g.id]).map(g => `<div><dt>${g.nome}</dt><dd>${num(r.noGrupo[g.id] || 0)}${g.max ? ` de até ${g.max}` : ''} h</dd></div>`).join('')}</dl><p class="suave">O PPC pede pelo menos uma atividade de cada: extensão, ensino e pesquisa.</p>`
      : '<p class="suave">São as horas de extensão do curso, separadas das complementares.</p>'}</section>`;
  const lista = c => {
    const as = E.atividades.filter(a => tab.grupos.find(g => g.id === tipoDe.get(a.tipo).grupo).conta === c).sort((a, b) => b.data.localeCompare(a.data));
    return as.length ? `<div class="bloco"><h2>${NOME_CONTA[c]}</h2><ul class="lista">${as.map(a => {
      const t = tipoDe.get(a.tipo), g = tab.grupos.find(x => x.id === t.grupo), v = r.vale[a.id];
      return `<li><span class="oque"><b>${esc(a.nome)}</b><small>${c === 'ac' ? g.nome + ': ' : ''}${esc(t.nome)}${a.data ? `, ${dataBR(a.data)}` : ''}</small>${a.link ? `<a href="${esc(a.link)}" target="_blank" rel="noopener noreferrer">${esc(new URL(a.link).hostname.replace(/^www\./, ''))}</a>` : ''}</span>
        <span class="cr">${t.cada ? plural(a.horas, 'item', 'itens') : num(a.horas) + ' h'}, ${v ? `vale ${num(v)} h` : 'passou do limite'}</span>
        <span class="acoes"><button class="link" data-acao="editar" data-at="${a.id}" aria-label="Editar ${esc(a.nome)}">Editar</button><button class="link" data-acao="remover" data-at="${a.id}" aria-label="Remover ${esc(a.nome)}">Remover</button></span></li>`;
    }).join('')}</ul></div>` : '';
  };
  $('#atividades').innerHTML = `<div class="duas"><div>
      <div class="metas">${quadro('ac', cur.horasComplementares)}${quadro('ext', cur.horasExtensao)}</div>
      ${E.atividades.length ? lista('ac') + lista('ext') : '<p class="vazio bloco">Nenhuma atividade registrada. Anote palestras, cursos, monitoria e projetos para saber quanto falta.</p>'}
      <p class="suave">Estimativa pela tabela do ${esc(tab.fonte)}. Quem valida as horas é a coordenação.</p></div>
    <form class="lado" id="f-atividade" autocomplete="off"><h2>${edita ? 'Editar atividade' : 'Registrar atividade'}</h2>
      <label class="campo">O que você fez<input name="nome" maxlength="120" required value="${esc(rasc.nome || '')}"></label>
      <label class="campo">Tipo<select name="tipo" required><option value="">Escolha</option>${tab.grupos.map(g => `<optgroup label="${NOME_CONTA[g.conta]}${g.nome === NOME_CONTA[g.conta] || g.id === 'cur' ? '' : ': ' + g.nome.toLowerCase()}">${tab.tipos.filter(t => t.grupo === g.id).map(t => `<option value="${t.id}" ${t.id === rasc.tipo ? 'selected' : ''}>${esc(t.nome)}</option>`).join('')}</optgroup>`).join('')}</select></label>
      <p class="suave dica" id="dica-tipo">${esc(dicaTipo())}</p>
      <div class="par"><label class="campo"><span id="rot-horas">${rotuloHoras()}</span><input name="horas" type="number" min="0.5" max="999" step="0.5" inputmode="decimal" required value="${esc(rasc.horas ?? '')}"></label>
        <label class="campo">Data (opcional)<input name="data" type="date" value="${esc(rasc.data || '')}"></label></div>
      <label class="campo">Link do certificado (opcional)<input name="link" inputmode="url" maxlength="500" placeholder="drive.google.com/..." value="${esc(rasc.link || '')}"></label>
      <p class="alerta" role="alert" hidden></p>
      <button class="btn principal">${edita ? 'Salvar mudanças' : 'Registrar'}</button>${edita ? '<button type="button" class="btn" data-acao="cancelar">Cancelar</button>' : ''}</form></div>`;
}
document.addEventListener('input', e => {
  if (e.target.form?.id !== 'f-atividade') return;
  rasc[e.target.name] = e.target.value;
  if (e.target.name === 'tipo') { $('#dica-tipo').textContent = dicaTipo(); $('#rot-horas').textContent = rotuloHoras(); }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'f-atividade') return;
  e.preventDefault();
  const falha = m => { const a = e.target.querySelector('.alerta'); a.textContent = m; a.hidden = false; };
  const a = limparAtividade(rasc), i = E.atividades.findIndex(x => x.id === rasc.id);
  if (!a) return falha('Preencha o que você fez, o tipo e as horas.');
  if (rasc.link?.trim() && !a.link) return falha('Esse link não parece um endereço da web. Copie de novo.');
  if (i < 0 && E.atividades.length >= MAX_ATIVIDADES) return falha(`O limite é de ${MAX_ATIVIDADES} atividades.`);
  rasc = {};
  mudar(() => { if (i < 0) E.atividades.push(a); else E.atividades[i] = a; }, i < 0 ? 'Atividade registrada.' : 'Atividade atualizada.');
  $('#f-atividade [name=nome]').focus({ preventScroll: true });
});

let aba = 'grade';
function pintar() {
  // Mantem o foco do teclado depois de redesenhar
  const a = document.activeElement, k = a?.dataset || {};
  const card = a?.closest?.('.card')?.dataset.id;
  const sel = card && k.acao ? `.card[data-id="${card}"] [data-acao="${k.acao}"]`
    : k.escolha ? `[data-escolha="${k.escolha}"]` : k.passei ? `[data-passei="${k.passei}"]` : k.f ? `[data-f="${k.f}"]`
    : k.turma ? `[data-turma="${k.turma}"]` : k.minha ? `[data-minha="${k.minha}"]` : k.p ? `[data-p="${k.p}"]` : k.objetivo ? `[data-objetivo="${k.objetivo}"]` : k.acao === 'turno' ? `[data-acao="turno"][data-turno="${k.turno}"]` : k.acao === 'situacao' ? `[data-acao="situacao"][data-v="${k.v}"]` : null;
  const abertos = [...document.querySelectorAll('#plano details')].map(d => d.open && d.querySelector('summary').textContent.split('(')[0]);
  pintarResumo();
  document.querySelectorAll('[role=tab]').forEach(t => { const on = t.dataset.aba === aba; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $('#' + t.dataset.aba).hidden = !on; });
  if (aba === 'grade') pintarGrade();
  if (aba === 'plano') { pintarPlano(); document.querySelectorAll('#plano details').forEach(d => { d.open = abertos.includes(d.querySelector('summary').textContent.split('(')[0]); }); }
  if (aba === 'horario') pintarHorario();
  if (aba === 'atividades') pintarAtividades();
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
    turno: () => { const t = b.dataset.turno; if (t === E.turno) return; mudar(() => { E.turno = t; E.turmas = {}; for (const i in E.escolhas) E.escolhas[i] = ''; fH.turno = null; }, `Turmas da ${TURNO[t].toLowerCase()} em primeiro lugar.`); },
    atividades: () => { irAba('atividades'); scrollTo({ top: 0 }); },
    editar: () => { rasc = { ...E.atividades.find(a => a.id === b.dataset.at) }; pintarAtividades(); $('#f-atividade').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); $('#f-atividade [name=nome]').focus({ preventScroll: true }); },
    cancelar: () => { rasc = {}; pintarAtividades(); },
    remover: () => { const i = b.dataset.at; if (rasc.id === i) rasc = {}; mudar(() => { E.atividades = E.atividades.filter(a => a.id !== i); }, 'Atividade removida.'); },
    montar: () => sugerirPlano(b.dataset.objetivo),
    usarcaminho: () => {
      const st = L.fechar(E.st, new Set(E.naoPassei)), n = +$('[data-meta]').value;
      const op = { turno: turnoAceito(), teto: cur.creditosMax };
      const [s] = memoria.planos[n] || L.planoAte(ix, st, E.atual, n, horarios, op);
      mudar(() => { E.escolhas = Object.fromEntries([...s.plano].map(([i, t]) => [i, (s.certo && t?.id) || ''])); },
        `Plano do ${fmt(s.semestre)} montado.`);
    },
    offline: () => {
      const d = $('#offline');
      d.innerHTML = embutido ? O.janelaArquivo(dataBR(embutido.data), esc(embutido.site)) : O.janelaSite();
      d.showModal();
      if (!embutido) O.guardarSite();
    },
    fecharoffline: () => $('#offline').close(),
    baixarsite: async () => {
      b.disabled = true;
      const dados = { site: location.origin + location.pathname, data: hoje(), arquivos };
      try { await O.baixarSite(dados); $('#offline').close(); toast('Arquivo baixado. Abra com dois cliques.'); }
      catch { $('#offline').close(); toast('Não deu para baixar. Confira a internet e tente de novo.'); }
    },
    relatorios: () => {
      const d = $('#relatorios');
      planilha = null;
      d.innerHTML = R.janelaRelatorios();
      if (!d.open) d.showModal();
    },
    fecharrelatorios: () => $('#relatorios').close(),
    imprimirfalta: imprimirFalta,
    baixarplanilha: () => {
      O.baixar(`grade-uemg-${hoje()}.xlsx`, P.TIPO_XLSX, P.criarPlanilha(cur, ix, tab, E, dataBR(hoje())));
      $('#relatorios').close(); toast('Planilha baixada. Depois de preencher, abra por aqui.');
    },
    usarplanilha: usarPlanilha,
    texto: () => abrirTexto(b.dataset.texto),
    imprimir,
    vercaminho: () => { destino = alvo; irAba('plano'); $('#destino')?.scrollIntoView({ block: 'start' }); },
    usardestino: () => {
      const [p] = L.caminhoAte(ix, L.fechar(E.st, new Set(E.naoPassei)), E.atual, destino, horarios);
      mudar(() => p.materias.forEach(m => { E.escolhas[m.id] ??= ''; }), 'Matérias colocadas no seu plano.');
    },
    fechartexto: () => $('#textos').close(),
    instalar: () => { $('#offline').close(); O.instalar(); },
    baixarcopia: () => {
      const eu = conta.eu ? { nome: conta.eu.nome, email: conta.eu.email } : undefined;
      O.baixar(`grade-uemg-copia-${hoje()}.json`, 'application/json', O.criarCopia(E, cur.curso, hoje(), eu));
      $('#offline').close(); $('#janela').close(); toast('Cópia baixada. Guarde em um lugar seguro.');
    },
    verplano: () => $('.lado').scrollIntoView({ behavior: 'smooth', block: 'center' }),
    periodo: () => { const p = +b.dataset.p, on = !!b.dataset.on; mudar(() => { cur.disciplinas.filter(d => d.periodo === p).forEach(d => { if (on) { E.st[d.id] = L.FEITA; delete E.escolhas[d.id]; } else delete E.st[d.id]; }); }, `${p}º período ${on ? 'marcado como feito' : 'desmarcado'}.`); },
    ate: () => { const n = +$('#ate').value; mudar(() => cur.disciplinas.filter(d => d.periodo <= n).forEach(d => { E.st[d.id] = L.FEITA; }), `Tudo até o ${n}º período marcado como feito.`); },
    virar: () => {
      const prox = L.proximoSemestre(E.atual);
      mudar(() => {
        E.st = L.fechar(E.st, new Set(E.naoPassei));
        E.turmas = {};
        for (const [i, t] of Object.entries(E.escolhas)) { E.st[i] = L.CURSANDO; const tt = turmaDe(+i, horarios[prox], t); if (tt) E.turmas[i] = tt.id; }
        E.escolhas = {}; E.naoPassei = []; E.atual = prox; fH = { sem: null, ver: null, turno: null };
      }, `Pronto, você está no ${fmt(prox)}.`);
      scrollTo({ top: 0, behavior: 'smooth' });
    },
  }[b.dataset.acao];
  f?.();
});
async function abrirCopia(campo) {
  const [f] = campo.files, p = f && f.size < 2e6 ? O.lerCopia(await f.text()) : null;
  campo.value = '';
  if (!f) return;
  $('#offline').close();
  if (!p) return toast('Esse arquivo não é uma cópia do progresso.');
  rasc = {}; alvo = null;
  mudar(() => { E = limpar(p); }, 'Cópia aberta. O progresso dela está na tela.');
}
function abrirTexto(qual) {
  const d = $('#textos');
  d.innerHTML = janelaTexto(qual);
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
// grade.../#privacidade e #termos: endereco para divulgar
function abrirPeloEndereco() {
  const qual = location.hash.slice(1);
  if (Object.hasOwn(TEXTOS, qual)) abrirTexto(qual);
}
addEventListener('hashchange', abrirPeloEndereco);
for (const d of ['#offline', '#textos', '#relatorios']) {
  $(d).addEventListener('click', e => { if (e.target === e.currentTarget) e.target.close(); });
}
document.addEventListener('change', e => {
  const t = e.target, k = t.dataset;
  if (t.id === 'abrir-copia') return void abrirCopia(t);
  if (t.id === 'abrir-planilha') return void abrirPlanilha(t);
  if ('soturno' in k) { soTurno = t.checked; pintar(); return $('[data-soturno]').focus({ preventScroll: true }); }
  if ('meta' in k) { meta = +t.value; pintar(); return $('[data-meta]').focus({ preventScroll: true }); }
  if ('destino' in k) { destino = +t.value; pintar(); return $('[data-destino]').focus({ preventScroll: true }); }
  if (k.escolha) mudar(() => { if (t.checked) E.escolhas[k.escolha] = ''; else delete E.escolhas[k.escolha]; });
  else if (k.turma) mudar(() => { E.escolhas[k.turma] = t.value; });
  else if (k.minha) mudar(() => { E.turmas[k.minha] = t.value; });
  else if (k.passei) mudar(() => { const i = +k.passei; E.naoPassei = t.checked ? E.naoPassei.filter(x => x !== i) : [...E.naoPassei, i]; });
  else if (k.f) { fH[k.f] = t.value; if (k.f === 'sem') fH.ver = null; pintarHorario(); $(`[data-f="${k.f}"]`).focus(); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && alvo && !$('dialog[open]')) return $('[data-acao=fechar]').click();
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
  const hs = L.contarHoras(tab, E.atividades), l = s => Object.keys(E.st).filter(i => E.st[i] === s).join('.');
  return `${embutido?.site || location.origin + location.pathname}#g=${l(L.FEITA)}_${l(L.CURSANDO)}_${E.atual.replace('/', '-')}_${E.turno[0]}_${Math.round(hs.ac)}_${Math.round(hs.ext)}`;
}
$('#compartilhar').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(link()); toast('Link copiado. Ele leva as matérias e o total de horas, sem a lista de atividades.'); }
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
  if (tinha && !confirm(`Este link traz outras matérias marcadas. Substituir as que estão ${conta.eu ? 'na sua conta' : 'salvas neste navegador'}?`)) return;
  if (E.atividades.length) n.atividades = E.atividades; // o link nao traz a lista, entao nao apaga a sua
  E = n; salvar();
}

// O que a conta (conta.js) precisa mexer aqui
const semDesfazer = () => { $('#toast').hidden = true; desfazer = null; }; // desfazer nao pode misturar contas
const doNavegador = () => { try { return limpar(JSON.parse(localStorage.getItem(CHAVE))); } catch { return novo(); } };
const ponte = {
  toast, turno: () => E.turno,
  carregar: d => { semDesfazer(); E = limpar(d); if (!E.atividades.some(a => a.id === rasc.id)) delete rasc.id; pintar(); },
  adotar: turno => { semDesfazer(); E = doNavegador(); if (turno) E.turno = turno; try { localStorage.removeItem(CHAVE); } catch { /* sem dados salvos */ } pintar(); return E; },
  semConta: () => { semDesfazer(); rasc = {}; alvo = null; E = doNavegador(); pintar(); },
};

const arquivos = embutido?.arquivos || {}; // o que foi lido, para o arquivo sem internet levar igual
const pega = async u => {
  if (embutido) { if (arquivos[u]) return arquivos[u]; throw new Error(u); }
  const r = await fetch(u, { cache: 'no-cache' });
  if (!r.ok) throw new Error(u);
  return (arquivos[u] = await r.json());
};
try {
  const [c, sems, ativ] = await Promise.all([pega('dados/curriculo.json'), pega('dados/semestres.json'), pega('dados/atividades.json')]);
  tab = ativ; tipoDe = new Map(tab.tipos.map(t => [t.id, t])); cur = c; ix = L.indexar(c);
  (await Promise.all(sems.map(s => pega(`dados/horario-${s.replace('/', '-')}.json`).catch(() => null)))).forEach(h => { if (h) horarios[h.semestre] = h; });
  E = doNavegador();
  $('#rodape').innerHTML = `<p>Matérias e pré-requisitos do <a href="${esc(c.ppc.url)}">${esc(c.ppc.titulo)}</a>. Horários da <a href="${esc(c.horariosUrl)}">página da UEMG Divinópolis</a>.</p>
    <p>Site feito por aluno, sem vínculo oficial com a UEMG. Na matrícula, vale o que a coordenação confirmar. ${embutido ? 'O' : 'Sem conta, o'} progresso fica só neste navegador.</p>
    <p><button class="link" data-acao="texto" data-texto="privacidade">Privacidade</button>
      <button class="link" data-acao="texto" data-texto="termos">Termos de uso</button></p>`;
  if (embutido) { conta.existe = false; $('#b-offline').textContent = 'Guardar cópia'; } else O.prepararCelular();
  pintar();
  if (!embutido) await iniciar(ponte);
  if (location.hash.startsWith('#g=')) { lerLink(); pintar(); }
  abrirPeloEndereco();
} catch (err) {
  console.error(err);
  $('#grade').innerHTML = '<p class="vazio">Não deu para carregar as matérias. Confira a internet e recarregue a página.</p>';
}
