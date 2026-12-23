// Horas complementares e de extensao: o que falta, a lista e o registro.
// As contas ficam em logica.js. O certificado anexado fica so no aparelho, em arquivos.js.
import * as L from './logica.js';
import { acharArquivo, baixarCertificados, guardarCertificado } from './arquivos.js';

export const MAX_ATIVIDADES = 200;
const SITUACOES = { '': 'Ainda não entreguei', entregue: 'Entregue', validada: 'Validada', recusada: 'Recusada' };
// So a extensao conta nas duas contas: a das complementares e a do curso
const PAR = { ext: 'cur', cur: 'ext' };
const DATA = /^\d{4}-\d\d-\d\d$/;

// So aceita o que faz sentido. Os campos novos sao opcionais: quem ja usava nao perde nada
export function limparAtividade(a, tipoDe, novoId) {
  const nome = String(a?.nome ?? '').trim().slice(0, 120);
  const arredondar = (v, max) => Math.round(Math.min(max, +v) * 10) / 10, horas = arredondar(a?.horas, 999);
  if (!nome || !(horas > 0) || !tipoDe.has(a.tipo)) return null;
  const n = {
    id: typeof a.id === 'string' && /^\w{1,20}$/.test(a.id) ? a.id : novoId(), tipo: a.tipo, nome, horas,
    data: DATA.test(a.data) ? a.data : '', link: L.linkSeguro(a.link),
  };
  if (typeof a.fora === 'boolean') n.fora = a.fora;
  if (a.situacao && Object.hasOwn(SITUACOES, a.situacao)) n.situacao = a.situacao;
  const temValidadas = a.validadas != null && a.validadas !== '' && +a.validadas >= 0;
  if (n.situacao === 'validada' && temValidadas) n.validadas = arredondar(a.validadas, 999);
  const par = PAR[tipoDe.get(a.tipo).grupo];
  if (par && tipoDe.get(a.tambem)?.grupo === par) n.tambem = a.tambem;
  const arquivos = Array.isArray(a.arquivos) ? a.arquivos.filter(i => /^[\w-]{8,40}$/.test(i)).slice(0, 5) : [];
  if (arquivos.length) n.arquivos = arquivos;
  return n;
}

// A conta em palavras. t: tipo; passo: o que contarHoras devolveu para a atividade
export function explicarConta(t, grupo, a, vale, passo) {
  const num = n => n.toLocaleString('pt-BR');
  if (a.situacao === 'recusada') return 'Recusada pela coordenação: não conta.';
  if (a.situacao === 'validada' && a.validadas != null) return 'Horas que a coordenação aceitou.';
  const inicio = t.cada ? `${num(a.horas)} × ${t.cada} h = ${num(passo.bruto)} h`
    : t.pct === 100 ? `${num(a.horas)} h, aproveita tudo` : `${t.pct}% de ${num(a.horas)} h = ${num(passo.bruto)} h`;
  if (!passo.limite) return `${inicio}.`;
  const doTipo = passo.limite === 'tipo', limite = doTipo ? t.limite : grupo.max;
  const onde = doTipo ? 'nesse tipo' : `em ${grupo.nome.toLowerCase()}`;
  if (!vale) return `${inicio}, mas você já chegou ao limite de ${limite} h ${onde}.`;
  if (passo.sobra === limite) return `${inicio}, mas o limite ${doTipo ? 'desse tipo' : onde} é ${limite} h.`;
  return `${inicio}, mas só cabiam mais ${num(vale)} h ${onde} (limite de ${limite} h).`;
}

// ---------- tela ----------
const $ = s => document.querySelector(s);
const SOBRE_CONTA = {
  ac: 'Palestras, cursos, estágio, pesquisa e projetos, divididos em três modalidades.',
  ext: 'Outra conta, só para o que você faz com ou para a comunidade.',
};
const NOME_CONTA = { ac: 'Horas complementares', ext: 'Extensão do curso' };
let app, esc, num, E = () => app.progresso();
let rasc = {}, busca = ''; // o que esta no formulario, para nao perder quando a janela redesenha

export const limparRascunho = () => { rasc = {}; if ($('#registro').open) $('#registro').close(); };
export const soltarRascunho = () => { if (!E().atividades.some(a => a.id === rasc.id)) delete rasc.id; };
const grupoDo = t => app.tab.grupos.find(g => g.id === t.grupo);
const contaDe = a => grupoDo(app.tipoDe.get(a.tipo)).conta;
const pendencias = () => L.pendenciasHoras(app.tab, E().atividades,
  { ac: app.cur.horasComplementares, ext: app.cur.horasExtensao }, E().entrada);
const juntar = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`;

function quadro(c, r) {
  const total = c === 'ac' ? app.cur.horasComplementares : app.cur.horasExtensao, val = r.validadas[c];
  const largura = n => `style="width:${Math.min(100, n / total * 100)}%"`;
  const barra = (n, max, texto) => `<div class="barra" role="img" aria-label="${texto}"><i class="f"
    style="width:${Math.min(100, n / max * 100)}%"></i></div>`;
  const p = pendencias(), fora = app.tab.regras.fora;
  return `<section class="meta"><h2>${NOME_CONTA[c]}</h2>
    <p class="suave dica">${SOBRE_CONTA[c]}</p>
    <p><span class="total">${num(r[c])}</span> de ${total} h</p>
    <div class="barra" role="img" aria-label="${num(r[c])} de ${total} horas, ${num(val)} já validadas">
      <i class="f" ${largura(val)}></i><i class="e" ${largura(Math.max(0, r[c] - val))}></i></div>
    <p class="suave dica">${val ? `<b>${num(val)} h</b> já validadas pela coordenação. O resto é estimativa.`
      : 'Estimativa: a coordenação ainda precisa validar.'}</p>
    ${c === 'ac' ? `<dl>${app.tab.grupos.filter(g => g.conta === c && g.max).map(g => {
      const n = r.noGrupo[g.id] || 0;
      return `<div><dt>${g.nome}</dt><dd>${num(n)} de até ${g.max} h</dd>
        ${barra(n, g.max, `${num(n)} de até ${g.max} horas`)}</div>`;
    }).join('')}
      <div><dt>Feitas fora da UEMG</dt><dd>${num(p.fora)} de no mínimo ${fora} h</dd>
        ${barra(p.fora, fora, `${num(p.fora)} de no mínimo ${fora} horas`)}</div></dl>` : ''}</section>`;
}

// O que falta, do mais importante para o menos
function avisos() {
  const p = pendencias(), as = E().atividades, sem = app.faltamSemestres(), l = [];
  const vazias = p.vazias.map(i => app.tab.grupos.find(g => g.id === i).nome.toLowerCase());
  const nomes = ids => {
    const tres = ids.slice(0, 3).map(i => `<button class="link" data-acao="editar" data-at="${i}">${
      esc(as.find(a => a.id === i).nome)}</button>`);
    return ids.length > 3 ? `${tres.join(', ')} e mais ${ids.length - 3}` : juntar(tres);
  };
  const ritmo = h => sem > 1 ? ` Dá cerca de ${num(Math.ceil(h / sem))} h por semestre, em ${sem} semestres.` : '';
  if (p.ac) l.push(`<b>Faltam ${num(p.ac)} h complementares.</b>${ritmo(p.ac)}${ideias('ac')}`);
  const r = L.contarHoras(app.tab, as), modalidades = app.tab.grupos.filter(g => g.conta === 'ac' && g.max);
  const cheias = modalidades.filter(g => (r.noGrupo[g.id] || 0) >= g.max * 0.8);
  if (p.ac && cheias.length) {
    const livres = modalidades.filter(g => !cheias.includes(g)).map(g => g.nome.toLowerCase());
    l.push(...cheias.map(g => {
      const cabe = Math.max(0, Math.round((g.max - r.noGrupo[g.id]) * 10) / 10);
      return `<b>${g.nome} ${cabe ? `quase no limite: só cabem mais ${num(cabe)} h` : 'chegou ao limite'}.</b>${
        livres.length ? ` Procure agora em ${livres.join(' ou ')}.` : ''}`;
    }));
  }
  if (vazias.length && !p.semModalidade) {
    l.push(vazias.length > 1 ? `<b>Faça atividades de outra modalidade.</b> Você ainda não tem nada em ${
      juntar(vazias)}. O curso pede pelo menos duas das três.`
      : `<b>Você ainda não tem nada em ${vazias[0]}.</b> Uma parte do PPC pede duas modalidades e outra pede
        as três. Pergunte à coordenação se precisa.`);
  }
  if (p.faltaFora && !p.semModalidade) {
    l.push(`<b>Faltam ${num(p.faltaFora)} h feitas fora da UEMG.</b> O curso pede ${app.tab.regras.fora} h em outros
      lugares, como cursos online, estágio e eventos.`);
  }
  if (p.ext) {
    l.push(p.extensaoDispensada ? `<b>Extensão: talvez você não precise.</b> Pelo PPC, as ${app.cur.horasExtensao} h
      só são obrigatórias para quem entrou a partir de 2020. Confirme com a coordenação.`
      : `<b>Faltam ${num(p.ext)} h de extensão do curso.</b>${ritmo(p.ext)}${ideias('ext')}`);
  }
  if (p.antes.length) l.push(`<b>Feito antes de você entrar no curso, pode não valer:</b> ${nomes(p.antes)}.`);
  if (p.semComprovante.length) l.push(`<b>Sem certificado:</b> ${nomes(p.semComprovante)}.`);
  if (p.semLugar.length) l.push(`<b>Diga se foi na UEMG ou fora:</b> ${nomes(p.semLugar)}.`);
  return l;
}
// Os tipos com mais espaco, um por modalidade nas complementares. Tocar ja abre o registro com o tipo
function ideias(c) {
  const vistos = new Set(), l = L.tiposComEspaco(app.tab, L.contarHoras(app.tab, E().atividades), c)
    .filter(({ g, livre }) => livre >= 5 && (c === 'ext' || !(vistos.has(g.id) || !vistos.add(g.id)))).slice(0, 3);
  return l.length ? `<br>Onde ainda cabe mais: ${l.map(({ t, livre }) => `<button class="link" data-acao="registrar"
    data-tipo="${t.id}">${esc(t.nome.toLowerCase())}</button>
    (rende ${t.pct}%, até ${num(livre)} h)`).join(', ')}.` : '';
}
function entrada() {
  const [ano] = app.hoje().split('-'), e = E().entrada || '', sems = [];
  for (let a = +ano; a >= ano - 12; a--) sems.push(`${a}/2`, `${a}/1`);
  if (e && !sems.includes(e)) sems.push(e);
  return `<label class="campo">Quando você entrou no curso<select data-entrada><option value="">Escolha</option>
    ${sems.map(s => `<option ${s === e ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
    <p class="suave dica">Só vale o que foi feito durante o curso.</p>`;
}
function painel() {
  const l = E().atividades.length ? avisos() : [];
  return `<aside class="lado falta"><h2>O que falta</h2>${!E().atividades.length
    ? `<p>Registre a primeira atividade para ver o que falta. São ${app.cur.horasComplementares} h complementares
        e ${app.cur.horasExtensao} h de extensão até o fim do curso.</p>`
    : l.length ? `<ul>${l.map(x => `<li>${x}</li>`).join('')}</ul>`
      : '<p><b>Tudo registrado.</b> Agora entregue os comprovantes e confirme com a coordenação.</p>'}
    ${entrada()}</aside>`;
}

function comprovantes(a) {
  const botao = i => {
    const f = acharArquivo(i);
    return f ? `<button class="link" data-acao="arqver" data-arq="${i}">Ver certificado</button>`
      : '<span>Certificado em outro aparelho</span>';
  };
  const link = a.link && `<a href="${esc(a.link)}" target="_blank" rel="noopener noreferrer">${
    esc(new URL(a.link).hostname.replace(/^www\./, ''))}</a>`;
  return [...(a.arquivos || []).map(botao), link].filter(Boolean).join(' ')
    || (a.situacao === 'validada' || /v$/.test(app.tipoDe.get(a.tipo).grupo) ? '' : 'Sem certificado');
}
function linha(a, r) {
  const t = app.tipoDe.get(a.tipo), g = grupoDo(t), v = r.vale[a.id], tb = app.tipoDe.get(a.tambem);
  const nome = esc(a.nome), onde = a.fora == null ? '' : a.fora ? 'fora da UEMG' : 'na UEMG';
  const mais = [g.max ? `${g.nome}: ${t.nome.toLowerCase()}` : t.nome, a.data && app.dataBR(a.data),
    onde, a.situacao && SITUACOES[a.situacao].toLowerCase()].filter(Boolean).join(', ');
  return `<li><span class="oque"><b>${nome}</b><small>${esc(mais)}</small>
      <small>${esc(explicarConta(t, g, a, v, r.passos[a.id]))}</small>
      ${tb ? `<small>Também ${tb.grupo === 'cur' ? 'na extensão do curso' : 'nas complementares'}: vale ${
        num(r.valeTambem[a.id])} h.</small>` : ''}
      <small class="prova">${comprovantes(a)}</small></span>
    <span class="vale">${num(v)} h</span>
    <span class="acoes"><button class="link" data-acao="editar" data-at="${a.id}"
        aria-label="Editar ${nome}">Editar</button>
      <button class="link" data-acao="remover" data-at="${a.id}" aria-label="Remover ${nome}">Remover</button></span>
    </li>`;
}
export function pintarAtividades() {
  const as = E().atividades, r = L.contarHoras(app.tab, as);
  const lista = c => {
    const l = as.filter(a => contaDe(a) === c).sort((a, b) => b.data.localeCompare(a.data));
    const titulo = c === 'ac' ? 'Minhas atividades' : 'Minhas atividades de extensão do curso';
    return l.length ? `<div class="bloco"><h2>${titulo}</h2>
      <ul class="lista">${l.map(a => linha(a, r)).join('')}</ul></div>` : '';
  };
  const guardados = as.flatMap(a => a.arquivos || []).filter(acharArquivo).length;
  $('#atividades').innerHTML = `<div class="topo-horas">
      <button class="btn principal" data-acao="registrar">Registrar atividade</button>
      ${as.length ? '<button class="btn" data-acao="imprimirhoras">Imprimir ou salvar em PDF</button>' : ''}
      ${guardados ? `<button class="btn" data-acao="baixarcertificados">Baixar ${
        app.plural(guardados, 'certificado', 'certificados')}</button>` : ''}</div>
    <div class="metas">${quadro('ac', r)}${quadro('ext', r)}</div>
    <div class="duas"><div>
      ${as.length ? lista('ac') + lista('ext') : `<div class="vazio bloco">
        <h2>Comece por um certificado que você já tem</h2>
        <p class="suave">Palestra, curso online, monitoria, estágio e projeto contam. O site mostra quanto cada um
          vale antes de salvar.</p></div>`}
      <p class="suave dica">Estimativa pela tabela do ${esc(app.tab.fonte)}.
        Quem valida as horas é a coordenação.</p>
    </div>${painel()}</div>`;
}

// ---------- registrar ----------
const vaga = (t, r) => {
  const g = grupoDo(t), livre = Math.min((t.limite ?? Infinity) - (r.noTipo[t.id] || 0),
    (g.max ?? Infinity) - (r.noGrupo[g.id] || 0));
  if (livre === Infinity) return '';
  return livre <= 0 ? 'você já chegou ao limite' : `ainda cabem ${num(Math.round(livre * 10) / 10)} h`;
};
const outras = () => E().atividades.filter(a => a.id !== rasc.id);
const regra = t => t.cada ? `cada um vale ${t.cada} h` : t.limite ? `${t.pct}% das horas, até ${t.limite} h` : '';
function escolhaDoTipo() {
  const t = app.tipoDe.get(rasc.tipo);
  if (t) {
    return `<div class="escolhido"><span><b>${esc(t.nome)}</b>
      <small>${esc([NOME_CONTA[grupoDo(t).conta], regra(t)].filter(Boolean).join(': '))}</small></span>
      <button type="button" class="btn" data-acao="trocartipo">Trocar</button></div>
      <p class="suave dica">
        Peça este comprovante: ${esc(t.comprovante[0].toLowerCase() + t.comprovante.slice(1))}.
        ${/^Palestras/.test(t.nome) ? `Extensionista ou de pesquisa? Veja no certificado quem organizou.
        Na dúvida, pergunte à coordenação.` : ''}</p>`;
  }
  return `<input type="search" data-buscatipo aria-label="Procurar o tipo" value="${esc(busca)}"
      placeholder="Procure: palestra, curso, estágio">
    <div class="tipos" id="tipos">${listaDeTipos()}</div>`;
}
function listaDeTipos() {
  const r = L.contarHoras(app.tab, outras()), achados = L.procurarTipos(app.tab, busca);
  if (!achados.length) return '<p class="suave">Nenhum tipo com essas palavras. Tente uma só, como "curso".</p>';
  return app.tab.grupos.map(g => {
    const ts = achados.filter(t => t.grupo === g.id);
    const titulo = g.max ? `${NOME_CONTA[g.conta]}: ${g.nome.toLowerCase()}`
      : g.id === 'cur' ? NOME_CONTA.ext : `${NOME_CONTA[g.conta]}: já validadas`;
    return ts.length ? `<h3>${titulo}</h3>${ts.map(t => `<button type="button" data-acao="escolhertipo"
      data-tipo="${t.id}"><b>${esc(t.nome)}</b>
      <small>${esc([regra(t), vaga(t, r)].filter(Boolean).join('; '))}</small></button>`).join('')}` : '';
  }).join('');
}
// Quanto a atividade vai valer, com o que esta preenchido ate agora
function previa() {
  const t = app.tipoDe.get(rasc.tipo), a = app.limparAtividade({ ...rasc, nome: rasc.nome || 'x', id: 'previa' });
  if (!t || !a) return 'Escolha o tipo e as horas para ver quanto vale.';
  const r = L.contarHoras(app.tab, [...outras(), a]), v = r.vale.previa;
  const antes = a.data && E().entrada && a.data < L.inicioDoSemestre(E().entrada)
    ? '<br><b>Essa data é de antes de você entrar no curso, então pode não valer.</b>' : '';
  return `<b>Vale ${num(v)} h.</b> ${esc(explicarConta(t, grupoDo(t), a, v, r.passos.previa))}${
    a.tambem ? ` ${t.grupo === 'ext' ? 'Na extensão do curso' : 'Nas complementares'}, vale mais ${
      num(r.valeTambem.previa)} h.` : PAR[t.grupo] ? ` Também pode contar ${
      t.grupo === 'ext' ? 'na extensão do curso' : 'nas complementares'}: escolha abaixo.` : ''}${antes}`;
}
const opcao = (nome, v, texto, on) => `<label><input type="radio" name="${nome}" value="${v}" ${on ? 'checked' : ''}>
  <span>${texto}</span></label>`;
function corpo() {
  const t = app.tipoDe.get(rasc.tipo), edita = E().atividades.some(a => a.id === rasc.id), sit = rasc.situacao || '';
  const anexos = (rasc.arquivos || []).map(i => `<li>${esc(acharArquivo(i)?.titulo || 'Arquivo em outro aparelho')}
    <button type="button" class="link" data-acao="soltararquivo" data-arq="${i}">Tirar</button></li>`).join('');
  return `<form class="janela" id="f-atividade" autocomplete="off">
    <h2 id="t-registro">${edita ? 'Editar atividade' : 'Registrar atividade'}</h2>
    <label class="campo">O que você fez<input name="nome" maxlength="120" required value="${esc(rasc.nome || '')}"
      placeholder="Ex.: Semana da Computação"></label>
    <div class="campo"><span>Tipo</span>${escolhaDoTipo()}</div>
    <div class="par"><label class="campo">${t?.cada ? 'Quantidade' : 'Horas do certificado'}
        <input name="horas" type="number"
        min="0.5" max="999" step="0.5" inputmode="decimal" required value="${esc(rasc.horas ?? '')}"></label>
      <label class="campo">Data (opcional)<input name="data" type="date" value="${esc(rasc.data || '')}"></label></div>
    <p class="recado" id="previa" aria-live="polite">${previa()}</p>
    <fieldset class="campo"><legend>Onde foi</legend><div class="seg">
      ${opcao('fora', 'nao', 'Na UEMG', rasc.fora === false)}
      ${opcao('fora', 'sim', 'Fora da UEMG', rasc.fora === true)}
      </div><span>Pelo menos ${app.tab.regras.fora} h complementares precisam ser fora da UEMG.</span></fieldset>
    ${PAR[t?.grupo] ? `<label class="campo">Contar também ${t.grupo === 'ext' ? 'na extensão do curso'
      : 'nas horas complementares'}<select name="tambem">
      <option value="">Não</option>${app.tab.tipos.filter(x => x.grupo === PAR[t.grupo]).map(x => `<option
        value="${x.id}"
        ${x.id === rasc.tambem ? 'selected' : ''}>${esc(x.nome)}</option>`).join('')}</select>
      <span>O PPC deixa contar nas duas. Entregue o comprovante em cada uma.</span></label>` : ''}
    <div class="campo"><span>Certificado (opcional)</span>${anexos ? `<ul class="anexos">${anexos}</ul>` : ''}
      <label class="btn arquivo">
        <span id="nome-anexo">${rasc.anexo ? esc(rasc.anexo.name) : 'Anexar PDF ou foto'}</span>
        <input type="file" id="anexo" accept="application/pdf,image/*"></label>
      <span>Fica só neste aparelho, na aba Arquivos. Guarde também o original.</span></div>
    <label class="campo">Ou o link do certificado<input name="link" inputmode="url" maxlength="500"
      placeholder="drive.google.com/..." value="${esc(rasc.link || '')}"></label>
    <div class="${sit === 'validada' ? 'par' : 'campo'}"><label class="campo">Situação<select name="situacao">
      ${Object.entries(SITUACOES).map(([v, s]) =>
      `<option value="${v}" ${v === sit ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
      ${sit === 'validada' ? `<label class="campo">Horas aceitas<input name="validadas" type="number" min="0" max="999"
        step="0.5" inputmode="decimal" value="${esc(rasc.validadas ?? '')}"></label>` : ''}</div>
    <p class="alerta" role="alert" hidden></p>
    <div class="botoes"><button class="btn principal">${edita ? 'Salvar mudanças' : 'Registrar'}</button>
      <button type="button" class="btn" data-acao="cancelar">Cancelar</button></div></form>`;
}
// Redesenha sem perder a rolagem. foco: o campo que recebe o teclado
function pintarRegistro(foco) {
  const d = $('#registro'), rolagem = d.scrollTop;
  d.innerHTML = corpo();
  if (!d.open) d.showModal();
  d.scrollTop = rolagem;
  if (foco) d.querySelector(foco)?.focus({ preventScroll: true });
}
async function salvarAtividade(form) {
  const falha = m => {
    const p = form.querySelector('.alerta');
    p.textContent = m; p.hidden = false; p.scrollIntoView({ block: 'center' });
  };
  if (!app.tipoDe.has(rasc.tipo)) return falha('Escolha o tipo da atividade na lista.');
  const a = app.limparAtividade(rasc), i = E().atividades.findIndex(x => x.id === rasc.id);
  if (!a) return falha('Preencha o que você fez, o tipo e as horas.');
  if (rasc.link?.trim() && !a.link) return falha('Esse link não parece um endereço da web. Copie de novo.');
  if (i < 0 && E().atividades.length >= MAX_ATIVIDADES) return falha(`O limite é de ${MAX_ATIVIDADES} atividades.`);
  if (rasc.anexo) {
    const id = await guardarCertificado(rasc.anexo, a.nome, a.data);
    if (!id) return falha('O arquivo não foi guardado. Tire o arquivo ou tente outro para continuar.');
    a.arquivos = [...(a.arquivos || []), id].slice(-5);
  }
  limparRascunho();
  app.mudar(() => { if (i < 0) E().atividades.push(a); else E().atividades[i] = a; },
    i < 0 ? 'Atividade registrada.' : 'Atividade atualizada.');
}

function imprimirHoras() {
  const as = E().atividades, r = L.contarHoras(app.tab, as), p = pendencias();
  const tabela = c => {
    const l = as.filter(a => contaDe(a) === c || a.tambem);
    return l.length ? `<h2>${NOME_CONTA[c]}: ${num(r[c])} de ${
      c === 'ac' ? app.cur.horasComplementares : app.cur.horasExtensao} h</h2>
      <table><thead><tr><th>Atividade</th><th>Tipo</th><th>Data</th><th>Conta</th><th>Vale</th>
        <th>Onde</th><th>Certificado</th><th>Situação</th></tr></thead>
      <tbody>${l.map(a => {
        const dupla = contaDe(a) !== c, t = app.tipoDe.get(dupla ? a.tambem : a.tipo), g = grupoDo(t);
        return `<tr><td>${esc(a.nome)}</td><td>${esc(g.max ? `${g.nome}: ${t.nome}` : t.nome)}</td>
          <td>${app.dataBR(a.data)}</td><td>${
            esc(dupla ? explicarConta(t, g, { horas: a.horas }, r.valeTambem[a.id], r.passosTambem[a.id])
            : explicarConta(t, g, a, r.vale[a.id], r.passos[a.id]))}</td>
          <td>${num((dupla ? r.valeTambem : r.vale)[a.id])} h</td>
          <td>${a.fora == null ? '' : a.fora ? 'Fora' : 'UEMG'}</td><td>${L.temComprovante(a) ? 'Sim' : 'Falta'}</td>
          <td>${SITUACOES[a.situacao || '']}</td></tr>`;
      }).join('')}</tbody></table>` : '';
  };
  $('.relatorio').innerHTML = `<h1>Minhas horas em ${esc(app.cur.curso)}</h1>
    <p>Nome: ______________________________________ Matrícula: ________________</p>
    <p>Feito em ${app.dataBR(app.hoje())}. Feitas fora da UEMG: ${num(p.fora)} h.</p>${tabela('ac')}${tabela('ext')}
    <p>Estimativa pela tabela do PPC. Esta folha não é a ficha oficial, que está nos apêndices D
      (complementares) e G (extensão) do PPC. Pergunte à coordenação o prazo e como entregar os comprovantes.</p>
    <p>Assinatura: ______________________________________</p>`;
  print();
}
// Entram na tabela de cliques do app.js
export const ACOES_ATIVIDADES = {
  registrar: b => {
    if (rasc.id) rasc = {};
    if (b.dataset.tipo) rasc.tipo = b.dataset.tipo;
    busca = '';
    pintarRegistro('[name=nome]');
  },
  editar: b => {
    rasc = { ...E().atividades.find(a => a.id === b.dataset.at) }; busca = '';
    pintarRegistro('[name=nome]');
  },
  cancelar: limparRascunho,
  remover: b => {
    const i = b.dataset.at, temArquivo = E().atividades.find(a => a.id === i).arquivos;
    app.mudar(() => { E().atividades = E().atividades.filter(a => a.id !== i); },
      temArquivo ? 'Atividade removida. O certificado continua em Arquivos.' : 'Atividade removida.');
  },
  escolhertipo: b => { delete rasc.tambem; rasc.tipo = b.dataset.tipo; pintarRegistro('[name=horas]'); },
  trocartipo: () => { delete rasc.tipo; busca = ''; pintarRegistro('[data-buscatipo]'); },
  soltararquivo: b => { rasc.arquivos = rasc.arquivos.filter(i => i !== b.dataset.arq); pintarRegistro('#anexo'); },
  baixarcertificados: () => baixarCertificados(E().atividades.flatMap(a => a.arquivos || [])),
  imprimirhoras: imprimirHoras,
};

export function iniciarAtividades(a) {
  app = a;
  ({ esc, num } = a);
  document.addEventListener('input', e => {
    const t = e.target;
    if ('buscatipo' in t.dataset) { busca = t.value; $('#tipos').innerHTML = listaDeTipos(); return; }
    if (t.form?.id !== 'f-atividade' || !t.name) return;
    rasc[t.name] = t.name === 'fora' ? t.value === 'sim' : t.value;
    if (t.name === 'situacao') return pintarRegistro('[name=situacao]');
    $('#previa').innerHTML = previa();
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if ('entrada' in t.dataset) {
      app.mudar(() => { if (t.value) E().entrada = t.value; else delete E().entrada; });
      $('[data-entrada]').focus({ preventScroll: true });
    }
    if (t.id === 'anexo') {
      [rasc.anexo] = t.files;
      $('#nome-anexo').textContent = rasc.anexo?.name || 'Anexar PDF ou foto';
    }
  });
  document.addEventListener('submit', e => {
    if (e.target.id !== 'f-atividade') return;
    e.preventDefault();
    salvarAtividade(e.target);
  });
}
