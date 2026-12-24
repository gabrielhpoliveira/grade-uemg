// Arquivos do aluno: certificados, provas e trabalhos guardados so neste aparelho (IndexedDB).
// Nada daqui vai para o servidor nem entra no progresso da conta.
import { criarZip, lerZip } from './zip.js';
import { baixar } from './offline.js';

export const CLASSES = {
  certificado: 'Certificado', prova: 'Prova', trabalho: 'Trabalho', material: 'Material de aula',
  documento: 'Documento', outro: 'Outro',
};
const PISTAS = [
  ['documento', /matricula|historico/],
  ['certificado', /certific|declarac/], ['prova', /prova|avaliac|(^|[^a-z\d])p\d([^\d]|$)/],
  ['trabalho', /trabalho|(^|[^a-z])trab([^a-z]|$)|relatorio|lista|exercicio|tcc/],
  ['documento', /comprovante|atestado/], ['material', /slide|aula|apostila|livro|resumo/],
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
// Aluno escreve "calculo 2", "Calculo II" e "calc_2": numero romano vira algarismo e o resto vira espaco
const ROMANOS = { i: 1, ii: 2, iii: 3, iv: 4, v: 5 };
const palavras = s => semAcento(s).replace(/([a-z])(\d)/g, '$1 $2').split(/[^a-z\d]+/).filter(Boolean)
  .map(p => String(ROMANOS[p] || p));
const cheias = s => palavras(s).filter(p => !/^(de|do|da|dos|e|a|para)$/.test(p));
// POO 1, EDO e AOC nao estao no nome da materia, mas e assim que o aluno escreve
function sigla(nome, minimo = 3) {
  const ps = cheias(nome), num = /^\d$/.test(ps.at(-1)) ? ps.pop() : '';
  return ps.length >= minimo ? `${ps.map(p => p[0]).join('')} ${num}`.trim() : '';
}
// Todas as formas de chamar a materia: nome, apelido e sigla
export const nomesDe = d => [d.nome, d.curto, sigla(d.nome), d.nome === 'Equações Diferenciais' && 'EDO']
  .filter(Boolean);
// Procura o nome da materia dentro do nome do arquivo, com as palavras juntas: "P1 Fisica 3" nao e Fisica I.
// Vale a de nome mais longo; 0 quando nenhuma aparece
// Nas que o aluno esta cursando (cursando: Set de ids), aceita sem o numero: "slides sistemas digitais"
export function adivinharMateria(nome, materias, cursando = new Set()) {
  const junto = t => ` ${cheias(t).join(' ')} `, texto = junto(nome);
  const formas = d => {
    const l = nomesDe(d), ps = cheias(d.nome);
    if (!cursando.has(d.id)) return l;
    // "SD2" e "metodos numericos" so valem para quem esta cursando: soltos, serviriam para mais de uma
    return [...l, ...l.map(n => n.replace(/ ([IVX]+|\d)$/, '')), sigla(d.nome, 2),
      ps.length > 2 && ps.slice(0, 2).join(' ')].filter(Boolean);
  };
  const tamanhoDe = d => formas(d).filter(n => texto.includes(junto(n)))
    .reduce((m, n) => Math.max(m, n.length), 0);
  const [melhor] = materias.map(d => [d.id, tamanhoDe(d)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  return melhor ? melhor[0] : 0;
}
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
// materia: 0 mostra todas e -1 as que estao sem materia. Com data escolhida, quem esta sem data fica de fora
export function filtrar(itens, { busca = '', classe = '', materia = 0, de = '', ate = '', ordem = 'recentes' } = {},
  nomeDe = () => '') {
  const termos = palavras(busca);
  return itens.filter(a => {
    const texto = palavras(`${a.titulo} ${a.nome} ${a.nota} ${nomeDe(a.materia)} ${CLASSES[a.classe]}`);
    // Numero precisa ser igual, senao "2" acharia 2026
    return termos.every(t => texto.some(p => /^\d+$/.test(t) ? p === t : p.includes(t)))
      && (!classe || a.classe === classe)
      && (!materia || a.materia === Math.max(0, materia))
      && (!de || a.data >= de) && (!ate || (a.data && a.data <= ate));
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
let recentes = new Set(), marcados = new Set(), editando = null, ocupado = false;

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
// Os que acabaram de entrar ficam em cima, para conferir
const nomesBusca = id => nomesDe(app.materias().find(d => d.id === id) || {}).join(' ');
const visiveis = () => filtrar(itens, filtro, nomesBusca).sort((a, b) => recentes.has(b.id) - recentes.has(a.id));
const POUCOS = 5; // ate aqui a lista cabe na tela e os filtros so atrapalham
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
  const igual = f => itens.some(a => a.nome === f.name.slice(-200) && a.blob.size === f.size);
  const validos = [...lista].filter(f => f.size && f.size <= MAX_ARQUIVO), fora = lista.length - validos.length;
  const cabem = validos.filter(f => !igual(f)), repetidos = validos.length - cabem.length;
  const novos = cabem.map(f => ({
    ...limparArquivo({
      id: novoId(),
      nome: f.name.slice(-200), titulo: f.name.replace(/\.[^.]+$/, ''), classe: adivinharClasse(f.name),
      materia: adivinharMateria(f.name, app.materias(), app.cursando()),
      data: hoje(new Date(f.lastModified || Date.now())),
    }), blob: new Blob([f], { type: tipoSeguro(f.name) }),
  }));
  const jaTem = repetidos ? ` ${quantos(repetidos)} de fora: já estava aqui.` : '';
  const aviso = jaTem + (fora ? ` ${quantos(fora)} de fora: vazio ou com mais de ${tamanho(MAX_ARQUIVO)}.` : '');
  if (!novos.length) return app.toast(`Nada guardado.${aviso}`);
  return tentar(async () => {
    filtro = { ...FILTRO };
    await mudar(novos);
    marcados.clear();
    recentes = new Set(novos.map(a => a.id));
    editando = novos.length === 1 ? novos[0].id : null;
    pintarArquivos();
    app.toast(`${quantos(novos.length)} neste aparelho. Confira a classificação, a matéria e a data.${aviso}`);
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
  const mais = [extensao(a.nome).toUpperCase(), CLASSES[a.classe], a.materia && nomeMateria(a.materia),
    a.data ? dataBR(a.data) : 'sem data'];
  const t = esc(a.titulo);
  const botao = (acao, nome) => `<button class="link" data-acao="${acao}" data-arq="${a.id}"
    aria-label="${nome} ${t}">${nome}</button>`;
  return `<li><label><input type="checkbox" data-marca="${a.id}" ${marcados.has(a.id) ? 'checked' : ''}
      aria-label="Marcar ${t}"><span class="oque"><b>${t}</b>
      ${recentes.has(a.id) ? `<small class="urgente">Novo${a.materia ? '' : ', sem matéria'}</small>` : ''}
      <small>${esc(mais.filter(Boolean).join(', '))}</small>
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
    ? 'Nenhum arquivo com essa busca. <button class="link" data-acao="arqlimpar">Mostrar todos</button>'
    : 'Nenhum arquivo guardado. Comece pelas provas, listas e certificados que estão no celular.'}</p>`
    : `<div class="barra-arquivos ${m.length ? 'marcada' : ''}">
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
        <button class="link" data-acao="arqapagar">Apagar ${quais}</button></div>` : ''}
    </div><ul class="lista">${v.map(linha).join('')}</ul>`;
}
// O que foi digitado e ainda nao foi salvo, por arquivo: trocar de aba ou de arquivo nao pode apagar
const rascunhos = new Map();
function painel() {
  const guardado = itens.find(x => x.id === editando), rasc = rascunhos.get(editando);
  const a = guardado && { ...guardado, ...rasc };
  if (!a) return `<div class="lado ${itens.length ? 'guardar' : ''}"><h2>Guardar arquivos</h2>
    <p class="suave some">Escolha um ou vários, ou arraste para esta página. Cabe até ${tamanho(MAX_ARQUIVO)}
      em cada um.</p>
    <label class="btn principal arquivo">Adicionar arquivos<input type="file" id="arq-novos" multiple></label>
    <p class="suave dica">Ficam só neste navegador, e não na sua conta. Limpar os dados do navegador apaga tudo:
      baixe uma cópia de vez em quando e guarde os originais.</p>
    <p class="suave dica some">Quem usa este aparelho consegue ver. Não guarde nada em computador da faculdade.</p>
    <details><summary>Trazer de outro aparelho</summary>
    <p class="suave">No outro aparelho, baixe todos os arquivos. Depois abra aqui o ZIP.</p>
    <label class="btn arquivo">Abrir ZIP
      <input type="file" id="arq-pacote" accept=".zip,application/zip"></label></details></div>`;
  return `<form class="lado" id="f-arquivo" autocomplete="off"><h2>Editar arquivo</h2>
    <p class="suave dica">${esc(a.nome)}</p>
    ${rasc ? '<p class="alerta">Você mudou este arquivo e ainda não salvou.</p>' : ''}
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
  const filtrando = JSON.stringify({ ...filtro, busca: '' }) !== JSON.stringify(FILTRO);
  const filtravel = itens.length > POUCOS || filtrando || filtro.busca;
  const comMateria = dasMaterias().filter(([i]) => itens.some(a => a.materia === i));
  if (itens.some(a => !a.materia)) comMateria.unshift([-1, 'Sem matéria']);
  $('#arquivos').innerHTML = `<div class="duas"><div>
    ${filtravel ? `<div class="filtros">
      ${campo('Procurar', 'busca', `<input type="search" placeholder="Nome, matéria ou tipo"
        value="${esc(filtro.busca)}">`)}
      <details class="mais-filtros" ${filtrando ? 'open' : ''}><summary>Mais filtros</summary><div class="filtros">
      ${campo('Classificação', 'classe', `<select><option value="">Todas</option>
        ${opcoes(Object.entries(CLASSES), filtro.classe)}</select>`)}
      ${comMateria.length ? campo('Matéria', 'materia', `<select><option value="0">Todas</option>
        ${opcoes(comMateria, filtro.materia)}</select>`) : ''}
      ${campo('De', 'de', `<input type="date" value="${filtro.de}">`)}
      ${campo('Até', 'ate', `<input type="date" value="${filtro.ate}">`)}
      ${campo('Ordem', 'ordem', `<select>
        ${opcoes(Object.entries(ORDENS).map(([k, [t]]) => [k, t]), filtro.ordem)}</select>`)}
      <button class="btn" data-acao="arqlimpar">Limpar filtros</button></div></details></div>` : ''}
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
// Fechar o formulario devolve a tela para o arquivo que estava sendo editado
const voltarPara = id => {
  const b = $(`[data-acao=arqeditar][data-arq="${id}"]`);
  b?.scrollIntoView({ block: 'center' });
  b?.focus({ preventScroll: true });
};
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
  arqbaixar: b => {
    const a = umDe(b), [caminho] = nomearNoPacote([{ ...a, data: '' }]);
    baixar(caminho.split('/')[1], a.blob.type, a.blob);
  },
  arqeditar: b => {
    editando = b.dataset.arq;
    pintarArquivos();
    $('#f-arquivo').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    $('#f-arquivo [name=titulo]').focus({ preventScroll: true });
  },
  arqcancelar: () => {
    const id = editando;
    editando = null;
    rascunhos.delete(id);
    pintarArquivos();
    voltarPara(id);
  },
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
    app.toast(`${quantos(v.length)} ${v.length === 1 ? 'apagado' : 'apagados'}.`, 'Desfazer', devolver(v));
  }, 'Não deu para apagar. Tente de novo.'),
};

function ouvir() {
  document.addEventListener('input', e => {
    const k = e.target.dataset.filtro, f = e.target.form;
    if (f?.id === 'f-arquivo') rascunhos.set(editando, Object.fromEntries(new FormData(f)));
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
      rascunhos.delete(novo.id);
      editando = null; // so fecha o formulario depois de salvar
      await mudar([novo], 'Arquivo atualizado.', devolver([a]));
      voltarPara(novo.id);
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
