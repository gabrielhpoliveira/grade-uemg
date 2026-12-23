// Arquivos do aluno: certificados, provas e trabalhos guardados so neste aparelho (IndexedDB).
// Nada daqui vai para o servidor nem entra no progresso da conta.
import { criarZip, lerZip } from './zip.js';
import { baixar } from './offline.js';

export const CLASSES = {
  certificado: 'Certificado', prova: 'Prova', trabalho: 'Trabalho', material: 'Material de aula',
  documento: 'Documento', outro: 'Outro',
};
const PISTAS = [
  ['certificado', /certific|declarac/], ['prova', /prova|avaliac/],
  ['trabalho', /trabalho|relatorio|lista|exercicio|tcc/],
  ['documento', /historico|matricula|comprovante|atestado/], ['material', /slide|aula|apostila|livro|resumo/],
];
// So estes abrem no navegador. Outros tipos podem ter codigo dentro, entao so da para baixar
const ABRE = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };
const TIPO_PACOTE = 'arquivos-grade-uemg', LISTA = 'arquivos.json';
export const MAX_ARQUIVO = 50e6;
const DATA = /^\d{4}-\d\d-\d\d$/;

// ---------- regras, sem tela ----------
const semAcento = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const extensao = nome => (/\.([a-z\d]{1,8})$/i.exec(nome)?.[1] || '').toLowerCase();
export const adivinharClasse = nome => PISTAS.find(([, r]) => r.test(semAcento(nome)))?.[0] || 'outro';
export const tipoSeguro = nome => ABRE[extensao(nome)] || 'application/octet-stream';
export const tamanho = n => n < 1e6 ? `${Math.max(1, Math.round(n / 1e3))} KB`
  : `${(n / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`;

// So aceita o que faz sentido: serve para o formulario e para copia recebida. Devolve null se faltar o basico
export function limparArquivo(a) {
  const texto = (v, n) => String(v ?? '').trim().slice(0, n);
  const nome = texto(a?.nome, 200), id = a?.id;
  if (!nome || typeof id !== 'string' || !/^[\w-]{8,40}$/.test(id)) return null;
  return {
    id, nome, titulo: texto(a.titulo, 120) || nome, classe: Object.hasOwn(CLASSES, a.classe) ? a.classe : 'outro',
    materia: Number.isInteger(a.materia) && a.materia > 0 ? a.materia : 0,
    data: DATA.test(a.data) ? a.data : '', nota: texto(a.nota, 500),
  };
}
const ORDENS = {
  recentes: ['Mais recentes', (a, b) => b.data.localeCompare(a.data)],
  antigos: ['Mais antigos', (a, b) => (a.data || '9').localeCompare(b.data || '9')],
  nome: ['Nome', () => 0],
  classe: ['Classificação', (a, b) => CLASSES[a.classe].localeCompare(CLASSES[b.classe], 'pt-BR')],
};
// Com data escolhida, quem esta sem data fica de fora
export function filtrar(itens, { busca = '', classe = '', materia = 0, de = '', ate = '', ordem = 'recentes' } = {}) {
  const termos = semAcento(busca).split(/\s+/).filter(Boolean);
  return itens.filter(a => {
    const texto = semAcento(`${a.titulo} ${a.nome} ${a.nota}`);
    return termos.every(t => texto.includes(t)) && (!classe || a.classe === classe)
      && (!materia || a.materia === materia) && (!de || a.data >= de) && (!ate || (a.data && a.data <= ate));
  }).sort((a, b) => ORDENS[ordem][1](a, b) || a.titulo.localeCompare(b.titulo, 'pt-BR'));
}
// Pasta pela classificacao e nome com a data na frente, para ja sair em ordem. Nomes repetidos ganham numero
export function nomearNoPacote(itens) {
  const usados = new Set();
  return itens.map(a => {
    const limpo = a.titulo.replace(/[\u0000-\u001f<>:"/\\|?*]/g, ' ').replace(/\s+/g, ' ')
      .replace(/^[. ]+|[. ]+$/g, '');
    const ext = extensao(a.nome), fim = ext ? '.' + ext : '';
    const curto = ext && limpo.toLowerCase().endsWith(fim) ? limpo.slice(0, -fim.length) : limpo;
    const base = `${CLASSES[a.classe]}/${a.data ? a.data + ' ' : ''}${curto.slice(0, 80).trim() || 'arquivo'}`;
    let nome = base + fim;
    for (let n = 2; usados.has(nome.toLowerCase()); n++) nome = `${base} (${n})${fim}`;
    usados.add(nome.toLowerCase());
    return nome;
  });
}
// O Excel trata texto que comeca com estes sinais como formula
const celula = v => `"${String(v).replace(/^[=+\-@\t\r]/, '\'$&').replaceAll('"', '""')}"`;
export function montarLista(itens, nomeMateria) {
  const linhas = itens.map(a => [a.titulo, CLASSES[a.classe], a.materia ? nomeMateria(a.materia) : '',
    a.data.split('-').reverse().join('/'), a.nota, a.nome]);
  return '\ufeff' + [['Nome', 'Classificação', 'Matéria', 'Data', 'Observação', 'Arquivo original'], ...linhas]
    .map(l => l.map(celula).join(';')).join('\r\n') + '\r\n';
}
// Um ZIP que serve para entregar (pastas e lista para o Excel) e para abrir de novo no site
export function montarPacote(itens, nomeMateria) {
  const nomes = nomearNoPacote(itens);
  const arquivos = itens.map((a, i) => ({ ...limparArquivo(a), caminho: nomes[i] }));
  return criarZip([
    [LISTA, JSON.stringify({ tipo: TIPO_PACOTE, versao: 1, arquivos }, null, 1)],
    ['lista.csv', montarLista(itens, nomeMateria)],
    ...itens.map((a, i) => [nomes[i], a.blob]),
  ]);
}
// Devolve { itens, ruins } ou null se nao for um pacote do site. Quem ja esta em "tem" nao e lido de novo
export async function lerPacote(zip, tem = new Set()) {
  let partes, lista;
  try {
    partes = await lerZip(zip);
    lista = JSON.parse(new TextDecoder().decode(await partes.get(LISTA)()));
  } catch { return null; }
  if (lista?.tipo !== TIPO_PACOTE || !Array.isArray(lista.arquivos)) return null;
  const itens = [], vistos = new Set(tem);
  let ruins = 0, repetidos = 0;
  for (const x of lista.arquivos) {
    const a = limparArquivo(x);
    if (a && vistos.has(a.id)) { repetidos++; continue; }
    try {
      const bytes = await partes.get(x.caminho)();
      if (!a || bytes.length > MAX_ARQUIVO) throw new Error('fora do limite');
      itens.push({ ...a, blob: new Blob([bytes], { type: tipoSeguro(a.nome) }) });
      vistos.add(a.id);
    } catch { ruins++; }
  }
  return { itens, ruins, repetidos };
}

// ---------- guardar no aparelho ----------
let banco = null;
function abrirBanco() {
  return banco ||= new Promise((ok, erro) => {
    const p = indexedDB.open('grade-uemg-arquivos', 1);
    p.onupgradeneeded = () => p.result.createObjectStore('arquivos', { keyPath: 'id' });
    p.onsuccess = () => ok(p.result);
    p.onerror = () => { banco = null; erro(p.error); };
  });
}
// Tudo em uma transacao so: ou grava todos, ou nenhum
async function noBanco(modo, fn) {
  const db = await abrirBanco();
  return new Promise((ok, erro) => {
    const t = db.transaction('arquivos', modo), r = fn(t.objectStore('arquivos'));
    t.oncomplete = () => ok(r?.result);
    t.onabort = () => erro(t.error);
  });
}
const gravar = lista => noBanco('readwrite', s => { for (const a of lista) s.put(a); });
const tirar = ids => noBanco('readwrite', s => { for (const id of ids) s.delete(id); });

// ---------- tela ----------
const $ = s => document.querySelector(s);
const FILTRO = { busca: '', classe: '', materia: 0, de: '', ate: '', ordem: 'recentes' };
let app, esc, itens = [], falhou = false, filtro = { ...FILTRO };
let marcados = new Set(), editando = null, ocupado = false;

const hoje = (d = new Date()) => d.toLocaleDateString('sv-SE');
const dataBR = d => d.split('-').reverse().join('/');
// ---------- certificados das horas ----------
export const acharArquivo = id => itens.find(a => a.id === id);
// Guarda um arquivo que veio do registro de uma atividade. Devolve o id, ou avisa e devolve vazio
export async function guardarCertificado(f, titulo, data) {
  if (!f.size || f.size > MAX_ARQUIVO) {
    app.toast(`O arquivo precisa ter até ${tamanho(MAX_ARQUIVO)} e não pode estar vazio.`);
    return '';
  }
  const a = limparArquivo({
    id: novoId(), nome: f.name.slice(-200), titulo, classe: 'certificado', data: data || hoje(),
  });
  let id = '';
  await tentar(async () => {
    await mudar([{ ...a, blob: new Blob([f], { type: tipoSeguro(f.name) }) }]);
    ({ id } = a);
    navigator.storage?.persist?.();
  }, NAO_SALVOU);
  return id;
}
export const baixarCertificados = ids => tentar(async () => {
  const v = ids.map(acharArquivo).filter(Boolean);
  baixar(`certificados-${hoje()}.zip`, 'application/zip', await montarPacote(v, nomeMateria));
  app.toast(`ZIP com ${quantos(v.length)} pronto.`);
}, 'Não deu para montar o ZIP. Tente com menos arquivos.');

const quantos = n => `${n} ${n === 1 ? 'arquivo' : 'arquivos'}`;
const nomeMateria = id => app.materias().find(d => d.id === id)?.nome || '';
const visiveis = () => filtrar(itens, filtro);
// Sem nada marcado, as acoes valem para a lista inteira que esta na tela
function alvos() {
  const v = visiveis(), m = v.filter(a => marcados.has(a.id));
  return m.length ? m : v;
}
const opcoes = (pares, atual) => pares.map(([v, t]) =>
  `<option value="${v}" ${String(v) === String(atual) ? 'selected' : ''}>${esc(t)}</option>`).join('');
const dasMaterias = () => app.materias().map(d => [d.id, d.nome]);

async function tentar(fn, falha) {
  if (ocupado) return;
  ocupado = true;
  try { await fn(); } catch (e) {
    app.toast(e?.name === 'QuotaExceededError' ? 'Não há espaço neste aparelho. Nada foi mudado.' : falha);
  } finally { ocupado = false; }
}
async function mudar(novos, msg, desfazer) {
  await gravar(novos);
  const por = new Map([...itens, ...novos].map(a => [a.id, a]));
  itens = [...por.values()];
  pintarArquivos();
  if (msg) app.toast(msg, desfazer && 'Desfazer', desfazer);
}
async function apagar(ids) {
  await tirar(ids);
  itens = itens.filter(a => !ids.includes(a.id));
  ids.forEach(i => marcados.delete(i));
  if (ids.includes(editando)) editando = null;
  pintarArquivos();
}
const NAO_SALVOU = 'Não deu para salvar. O navegador pode estar em modo privado ou sem espaço.';
const devolver = antes => () => tentar(() => mudar(antes, 'Pronto, voltou como estava.'), NAO_SALVOU);

const novoId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),
  b => b.toString(16).padStart(2, '0')).join('');
function adicionar(lista) {
  const cabem = [...lista].filter(f => f.size && f.size <= MAX_ARQUIVO), fora = lista.length - cabem.length;
  const novos = cabem.map(f => ({
    ...limparArquivo({
      id: novoId(),
      nome: f.name.slice(-200), titulo: f.name.replace(/\.[^.]+$/, ''), classe: adivinharClasse(f.name),
      data: hoje(new Date(f.lastModified || Date.now())),
    }), blob: new Blob([f], { type: tipoSeguro(f.name) }),
  }));
  const aviso = fora ? ` ${quantos(fora)} de fora: vazio ou com mais de ${tamanho(MAX_ARQUIVO)}.` : '';
  if (!novos.length) return app.toast(`Nada guardado.${aviso}`);
  return tentar(async () => {
    filtro = { ...FILTRO };
    await mudar(novos);
    marcados = new Set(novos.length > 1 ? novos.map(a => a.id) : []);
    editando = novos.length === 1 ? novos[0].id : null;
    pintarArquivos();
    app.toast(`${quantos(novos.length)} neste aparelho. Confira a classificação e a data.${aviso}`);
    navigator.storage?.persist?.(); // pede ao navegador para nao apagar quando faltar espaco
  }, NAO_SALVOU);
}
const abrirPacote = f => tentar(async () => {
  const r = await lerPacote(f, new Set(itens.map(a => a.id)));
  if (!r) return app.toast('Esse ZIP não foi baixado daqui. Para guardar o próprio ZIP, use "Adicionar arquivos".');
  if (r.itens.length) await mudar(r.itens);
  app.toast([`${quantos(r.itens.length)} de volta.`, r.repetidos && `${r.repetidos} já estavam aqui.`,
    r.ruins && `${r.ruins} com defeito ficaram de fora.`].filter(Boolean).join(' '));
}, NAO_SALVOU);

function linha(a) {
  const mais = [CLASSES[a.classe], a.materia && nomeMateria(a.materia), a.data ? dataBR(a.data) : 'sem data'];
  const t = esc(a.titulo);
  const botao = (acao, nome) => `<button class="link" data-acao="${acao}" data-arq="${a.id}"
    aria-label="${nome} ${t}">${nome}</button>`;
  return `<li><label><input type="checkbox" data-marca="${a.id}" ${marcados.has(a.id) ? 'checked' : ''}
      aria-label="Marcar ${t}"><span class="oque"><b>${t}</b><small>${esc(mais.filter(Boolean).join(', '))}</small>
      ${a.nota ? `<small>${esc(a.nota)}</small>` : ''}</span></label>
    <span class="cr">${tamanho(a.blob.size)}</span><span class="acoes">
      ${ABRE[extensao(a.nome)] ? botao('arqabrir', 'Abrir') : ''}
      ${botao('arqbaixar', 'Baixar')}${botao('arqeditar', 'Editar')}</span></li>`;
}
function pintarLista() {
  const v = visiveis(), m = v.filter(a => marcados.has(a.id)), n = m.length || v.length;
  const soma = (m.length ? m : v).reduce((s, a) => s + a.blob.size, 0);
  const quais = m.length ? (n === 1 ? 'o marcado' : `os ${n} marcados`) : n === 1 ? 'o da lista' : `os ${n} da lista`;
  $('#lista-arquivos').innerHTML = !v.length ? `<p class="vazio">${itens.length
    ? 'Nenhum arquivo com esses filtros.'
    : 'Nenhum arquivo guardado. Comece pelos certificados que estão no e-mail e no celular.'}</p>`
    : `<div class="barra-arquivos">
      <label class="opcao"><input type="checkbox" data-marcatodos
        ${m.length === v.length ? 'checked' : ''}>Marcar todos</label>
      <span class="suave">${quantos(n)}${m.length ? (n === 1 ? ' marcado' : ' marcados') : ''}, ${tamanho(soma)}</span>
      <div class="botoes"><button class="btn principal" data-acao="arqpacote">Baixar ${quais}</button>
        ${navigator.canShare ? '<button class="btn" data-acao="arqenviar">Compartilhar</button>' : ''}
        <button class="btn" data-acao="arqrelatorio">Imprimir a lista</button></div>
      ${m.length ? `<div class="botoes"><select data-lote="classe" aria-label="Classificar os marcados">
          <option value="">Classificar como</option>${opcoes(Object.entries(CLASSES), '')}</select>
        <select data-lote="materia" aria-label="Matéria dos marcados"><option value="">Pôr na matéria</option>
          ${opcoes(dasMaterias(), '')}</select>
        <button class="btn perigo" data-acao="arqapagar">Apagar ${quais}</button></div>` : ''}
    </div><ul class="lista">${v.map(linha).join('')}</ul>`;
}
function painel() {
  const a = itens.find(x => x.id === editando);
  if (!a) return `<div class="lado"><h2>Guardar arquivos</h2>
    <p class="suave">Escolha um ou vários, ou arraste para esta página. Cabe até ${tamanho(MAX_ARQUIVO)} em cada um.</p>
    <label class="btn principal arquivo">Adicionar arquivos<input type="file" id="arq-novos" multiple></label>
    <p class="suave dica">Ficam só neste navegador, e não na sua conta. Limpar os dados do navegador apaga tudo:
      baixe uma cópia de vez em quando e guarde os originais.</p>
    <p class="suave dica">Quem usa este aparelho consegue ver. Não guarde nada em computador da faculdade.</p>
    <h2>Trazer de outro aparelho</h2>
    <p class="suave">Baixe a lista no outro aparelho e abra aqui o ZIP que ele gerou.</p>
    <label class="btn arquivo">Abrir ZIP
      <input type="file" id="arq-pacote" accept=".zip,application/zip"></label></div>`;
  return `<form class="lado" id="f-arquivo" autocomplete="off"><h2>Editar arquivo</h2>
    <p class="suave dica">${esc(a.nome)}</p>
    <label class="campo">Nome<input name="titulo" maxlength="120" required value="${esc(a.titulo)}"></label>
    <label class="campo">Classificação<select name="classe">
      ${opcoes(Object.entries(CLASSES), a.classe)}</select></label>
    <label class="campo">Matéria (opcional)<select name="materia"><option value="0">Nenhuma</option>
      ${opcoes(dasMaterias(), a.materia)}</select></label>
    <label class="campo">Data<input name="data" type="date" value="${a.data}"></label>
    <label class="campo">Observação (opcional)<input name="nota" maxlength="500" value="${esc(a.nota)}"></label>
    <button class="btn principal">Salvar</button>
    <button type="button" class="btn" data-acao="arqcancelar">Cancelar</button>
    <button type="button" class="btn perigo" data-acao="arqapagar" data-arq="${a.id}">Apagar</button></form>`;
}
export function pintarArquivos() {
  if ($('#arquivos').hidden) return;
  if (falhou) {
    $('#arquivos').innerHTML = `<p class="vazio">Este navegador não deixou guardar arquivos.
      Saia do modo privado ou use outro navegador.</p>`;
    return;
  }
  const campo = (rotulo, nome, dentro) => `<label>${rotulo}${dentro.replace('>', ` data-filtro="${nome}">`)}</label>`;
  const comMateria = dasMaterias().filter(([i]) => itens.some(a => a.materia === i));
  $('#arquivos').innerHTML = `<div class="duas"><div>
    ${itens.length ? `<div class="filtros">
      ${campo('Procurar', 'busca', `<input type="search" value="${esc(filtro.busca)}">`)}
      ${campo('Classificação', 'classe', `<select><option value="">Todas</option>
        ${opcoes(Object.entries(CLASSES), filtro.classe)}</select>`)}
      ${comMateria.length ? campo('Matéria', 'materia', `<select><option value="0">Todas</option>
        ${opcoes(comMateria, filtro.materia)}</select>`) : ''}
      ${campo('De', 'de', `<input type="date" value="${filtro.de}">`)}
      ${campo('Até', 'ate', `<input type="date" value="${filtro.ate}">`)}
      ${campo('Ordem', 'ordem', `<select>
        ${opcoes(Object.entries(ORDENS).map(([k, [t]]) => [k, t]), filtro.ordem)}</select>`)}
      <button class="btn" data-acao="arqlimpar">Limpar filtros</button></div>` : ''}
    <div id="lista-arquivos"></div></div>${painel()}</div>`;
  pintarLista();
}

function imprimirLista() {
  const v = alvos(), linhas = v.map(a => `<tr><td>${esc(a.titulo)}</td><td>${CLASSES[a.classe]}</td>
    <td>${esc(nomeMateria(a.materia))}</td><td>${dataBR(a.data)}</td><td>${esc(a.nota)}</td></tr>`).join('');
  $('.relatorio').innerHTML = `<h1>Meus arquivos</h1><p>${quantos(v.length)}, em ${dataBR(hoje())}.</p>
    <table><thead><tr><th>Nome</th><th>Classificação</th><th>Matéria</th><th>Data</th><th>Observação</th></tr></thead>
    <tbody>${linhas}</tbody></table>`;
  print();
}
async function compartilhar() {
  const v = alvos(), nomes = nomearNoPacote(v);
  const files = v.map((a, i) => new File([a.blob], nomes[i].split('/').pop(), { type: a.blob.type }));
  const naoDeu = 'Este aparelho não compartilha esses arquivos. Use "Baixar" e envie o ZIP.';
  if (!navigator.canShare({ files })) return app.toast(naoDeu);
  try { await navigator.share({ files }); } catch (e) { if (e.name !== 'AbortError') app.toast(naoDeu); }
}
const umDe = b => itens.find(a => a.id === b.dataset.arq);
// Entram na tabela de cliques do app.js
export const ACOES_ARQUIVOS = {
  arqabrir: b => {
    const u = URL.createObjectURL(umDe(b).blob);
    open(u, '_blank');
    setTimeout(() => URL.revokeObjectURL(u), 60000);
  },
  // Na lista de horas: foto de iPhone e outros tipos nao abrem no navegador, entao baixa
  arqver: b => ACOES_ARQUIVOS[ABRE[extensao(umDe(b).nome)] ? 'arqabrir' : 'arqbaixar'](b),
  arqbaixar: b => { const a = umDe(b); baixar(a.nome, a.blob.type, a.blob); },
  arqeditar: b => {
    editando = b.dataset.arq;
    pintarArquivos();
    $('#f-arquivo').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    $('#f-arquivo [name=titulo]').focus({ preventScroll: true });
  },
  arqcancelar: () => { editando = null; pintarArquivos(); },
  arqlimpar: () => { filtro = { ...FILTRO }; pintarArquivos(); },
  arqpacote: () => tentar(async () => {
    const v = alvos();
    baixar(`meus-arquivos-${hoje()}.zip`, 'application/zip', await montarPacote(v, nomeMateria));
    app.toast(`ZIP com ${quantos(v.length)} pronto. Ele também abre aqui em "Abrir ZIP".`);
  }, 'Não deu para montar o ZIP. Tente com menos arquivos.'),
  arqenviar: compartilhar,
  arqrelatorio: imprimirLista,
  arqapagar: b => tentar(async () => {
    const v = b.dataset.arq ? [umDe(b)] : alvos();
    await apagar(v.map(a => a.id));
    app.toast(`${quantos(v.length)} fora daqui.`, 'Desfazer', devolver(v));
  }, 'Não deu para apagar. Tente de novo.'),
};

function ouvir() {
  document.addEventListener('input', e => {
    const k = e.target.dataset.filtro;
    if (!k) return;
    filtro[k] = k === 'materia' ? +e.target.value : e.target.value;
    pintarLista();
  });
  document.addEventListener('change', e => {
    const t = e.target, k = t.dataset;
    if (t.id === 'arq-novos') { const l = [...t.files]; t.value = ''; if (l.length) adicionar(l); }
    if (t.id === 'arq-pacote') { const [f] = t.files; t.value = ''; if (f) abrirPacote(f); }
    if (k.marca) {
      if (t.checked) marcados.add(k.marca); else marcados.delete(k.marca);
      pintarLista();
      $(`[data-marca="${k.marca}"]`)?.focus({ preventScroll: true });
    }
    if ('marcatodos' in k) {
      visiveis().forEach(a => { if (t.checked) marcados.add(a.id); else marcados.delete(a.id); });
      pintarLista();
      $('[data-marcatodos]').focus({ preventScroll: true });
    }
    if (k.lote && t.value) {
      const antes = alvos(), v = k.lote === 'materia' ? +t.value : t.value;
      tentar(() => mudar(antes.map(a => ({ ...a, [k.lote]: v })), `${quantos(antes.length)} com a mudança.`,
        devolver(antes)), NAO_SALVOU);
    }
  });
  document.addEventListener('submit', e => {
    if (e.target.id !== 'f-arquivo') return;
    e.preventDefault();
    const a = itens.find(x => x.id === editando), c = Object.fromEntries(new FormData(e.target));
    const novo = { ...limparArquivo({ ...a, ...c, materia: +c.materia }), blob: a.blob };
    tentar(async () => {
      await gravar([novo]);
      editando = null; // so fecha o formulario depois de salvar
      await mudar([novo], 'Arquivo atualizado.', devolver([a]));
    }, NAO_SALVOU);
  });
  const arrasta = e => !$('#arquivos').hidden && e.dataTransfer?.types.includes('Files');
  document.addEventListener('dragover', e => { if (arrasta(e)) e.preventDefault(); });
  document.addEventListener('drop', e => { if (arrasta(e)) { e.preventDefault(); adicionar(e.dataTransfer.files); } });
}
// a: { esc, toast, materias }
export async function iniciarArquivos(a) {
  app = a;
  esc = a.esc;
  ouvir();
  try { itens = await noBanco('readonly', s => s.getAll()); } catch { falhou = true; }
  pintarArquivos();
}
