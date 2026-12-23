// Planilha do progresso (.xlsx), feita e lida sem biblioteca. Um .xlsx e um zip com arquivos XML dentro.
// Nada aqui mexe na pagina, para os testes usarem as mesmas funcoes.
import { CURSANDO, FEITA, contarHoras, situacao } from './logica.js';

export const TIPO_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const MAX_ABERTO = 20e6; // um zip pequeno pode esconder um arquivo gigante
const DIA = 86400000, EXCEL_1970 = 25569; // o Excel guarda data como dias contados desde 1900
const NOME_SITUACAO = { [FEITA]: 'Feita', [CURSANDO]: 'Cursando' };
const LER_SITUACAO = {
  '': '', 'a fazer': '', feita: FEITA, feito: FEITA, concluida: FEITA, aprovada: FEITA, aprovado: FEITA,
  cursando: CURSANDO,
};

const normal = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()
  .replace(/\s+/g, ' ');

// ---------- zip ----------
const CRC = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
const crc = b => (b.reduce((c, x) => CRC[(c ^ x) & 255] ^ (c >>> 8), -1) ^ -1) >>> 0;
const numeros = l => l.flatMap(([n, bytes]) => Array.from({ length: bytes }, (_, i) => (n >>> (8 * i)) & 255));

// arquivos: { nome: texto }. Guarda sem comprimir: a planilha tem poucos KB
export function zipar(arquivos) {
  const utf8 = new TextEncoder(), corpo = [], indice = [], conta = l => l.reduce((a, x) => a + x.length, 0);
  for (const [nome, texto] of Object.entries(arquivos)) {
    const n = utf8.encode(nome), b = utf8.encode(texto), inicio = conta(corpo);
    const comum = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x21, 2], [crc(b), 4], [b.length, 4], [b.length, 4],
      [n.length, 2], [0, 2]];
    corpo.push(numeros([[0x04034b50, 4], ...comum]), n, b);
    indice.push(numeros([[0x02014b50, 4], [20, 2], ...comum, [0, 2], [0, 2], [0, 2], [0, 4], [inicio, 4]]), n);
  }
  const total = Object.keys(arquivos).length;
  const fim = numeros([[0x06054b50, 4], [0, 4], [total, 2], [total, 2], [conta(indice), 4], [conta(corpo), 4], [0, 2]]);
  const partes = [...corpo, ...indice, fim], saida = new Uint8Array(conta(partes));
  let p = 0;
  for (const x of partes) { saida.set(x, p); p += x.length; }
  return saida;
}

async function inflar(b) {
  const leitor = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const partes = [];
  let total = 0;
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) return new Uint8Array(await new Blob(partes).arrayBuffer());
    total += value.length;
    if (total > MAX_ABERTO) { await leitor.cancel(); throw new Error('Arquivo grande demais'); }
    partes.push(value);
  }
}
// Devolve uma funcao que le um arquivo de dentro do zip, ou '' se ele nao existir
function abrirZip(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), utf8 = new TextDecoder(), onde = new Map();
  let fim = b.length - 22;
  while (fim >= 0 && v.getUint32(fim, true) !== 0x06054b50) fim--;
  if (fim < 0) throw new Error('Nao e um zip');
  let p = v.getUint32(fim + 16, true);
  for (let n = v.getUint16(fim + 10, true); n > 0; n--) {
    const tamanhoNome = v.getUint16(p + 28, true), nome = utf8.decode(b.subarray(p + 46, p + 46 + tamanhoNome));
    const metodo = v.getUint16(p + 10, true), tam = v.getUint32(p + 20, true);
    onde.set(nome, { metodo, tam, pos: v.getUint32(p + 42, true) });
    p += 46 + tamanhoNome + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return async nome => {
    const a = onde.get(nome);
    if (!a) return '';
    const inicio = a.pos + 30 + v.getUint16(a.pos + 26, true) + v.getUint16(a.pos + 28, true);
    const dados = b.subarray(inicio, inicio + a.tam);
    return utf8.decode(a.metodo ? await inflar(dados) : dados);
  };
}

// ---------- escrever ----------
// O XML 1.0 proibe estes caracteres, e o Excel recusaria o arquivo inteiro
const xml = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
  .replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const coluna = i => String.fromCharCode(65 + i);
const CABECALHO = 1, DATA = 2;
// Texto vai como texto, e nunca como formula: um nome que comeca com "=" nao vira conta no Excel
function celula(v, linha, i) {
  const r = `r="${coluna(i)}${linha}"`;
  if (v == null || v === '') return '';
  if (typeof v === 'number') return `<c ${r}><v>${v}</v></c>`;
  if (v.data) return `<c ${r} s="${DATA}"><v>${Date.parse(v.data) / DIA + EXCEL_1970}</v></c>`;
  const estilo = linha === 1 ? ` s="${CABECALHO}"` : '';
  return `<c ${r}${estilo} t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
}
// listas: [{ onde: 'F2:F9', formula }] vira um menu de opcoes na celula
function folha({ larguras, linhas, listas = [] }) {
  const cols = larguras.map((l, i) => `<col min="${i + 1}" max="${i + 1}" width="${l}" customWidth="1"/>`).join('');
  const PRINCIPAL = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="${PRINCIPAL}"><sheetViews>
<sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView>
</sheetViews><cols>${cols}</cols><sheetData>${linhas.map((l, n) =>
    `<row r="${n + 1}">${l.map((v, i) => celula(v, n + 1, i)).join('')}</row>`).join('')}</sheetData>${listas.length
    ? `<dataValidations count="${listas.length}">${listas.map(x => `<dataValidation type="list" allowBlank="1"
 showErrorMessage="1" sqref="${x.onde}"><formula1>${xml(x.formula)}</formula1></dataValidation>`).join('')}
</dataValidations>` : ''}</worksheet>`;
}
function montarXlsx(folhas) {
  const CAB = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', TIPOS = 'application/vnd.openxmlformats-';
  const OFICIO = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const PACOTE = 'http://schemas.openxmlformats.org/package/2006';
  const PRINCIPAL = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const nomes = Object.keys(folhas), n = nomes.length, cada = f => nomes.map((x, i) => f(x, i + 1)).join('');
  const parte = (onde, tipo) =>
    `<Override PartName="${onde}" ContentType="${TIPOS}officedocument.spreadsheetml.${tipo}+xml"/>`;
  return zipar({
    '[Content_Types].xml': `${CAB}<Types xmlns="${PACOTE}/content-types">
<Default Extension="rels" ContentType="${TIPOS}package.relationships+xml"/><Default Extension="xml"
 ContentType="application/xml"/>${parte('/xl/workbook.xml', 'sheet.main')}${parte('/xl/styles.xml', 'styles')}
${cada((_, i) => parte(`/xl/worksheets/sheet${i}.xml`, 'worksheet'))}</Types>`,
    '_rels/.rels': `${CAB}<Relationships xmlns="${PACOTE}/relationships"><Relationship Id="rId1"
 Type="${OFICIO}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${CAB}<workbook xmlns="${PRINCIPAL}" xmlns:r="${OFICIO}"><sheets>${cada((x, i) =>
      `<sheet name="${xml(x)}" sheetId="${i}" r:id="rId${i}"/>`)}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${CAB}<Relationships xmlns="${PACOTE}/relationships">${cada((_, i) =>
      `<Relationship Id="rId${i}" Type="${OFICIO}/worksheet" Target="worksheets/sheet${i}.xml"/>`)}
<Relationship Id="rId${n + 1}" Type="${OFICIO}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': `${CAB}<styleSheet xmlns="${PRINCIPAL}"><numFmts count="1"><numFmt numFmtId="164"
 formatCode="dd/mm/yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/>
<sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill>
<fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders>
<cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1"/>
<xf xfId="0" numFmtId="164" applyNumberFormat="1"/></cellXfs></styleSheet>`,
    ...Object.fromEntries(nomes.map((x, i) => [`xl/worksheets/sheet${i + 1}.xml`, folha(folhas[x])])),
  });
}

const nomeDoTipo = (tab, t) => `${tab.grupos.find(g => g.id === t.grupo).nome}: ${t.nome}`;

// progresso: { st, atividades }. Devolve os bytes do .xlsx
export function criarPlanilha(cur, ix, tab, { st, atividades }, data) {
  const ds = cur.disciplinas, tipos = new Map(tab.tipos.map(t => [t.id, t])), horas = contarHoras(tab, atividades);
  const nome = id => ix.get(id).nome, agora = { liberada: 'Pode cursar', travada: 'Travada' };
  const creditos = f => ds.filter(f).reduce((a, d) => a + d.creditos, 0);
  const falta = (tem, pede) => Math.max(0, Math.round((pede - tem) * 10) / 10);
  const MAX_LINHAS = 201;
  return montarXlsx({
    'Matérias': {
      larguras: [9, 9, 52, 9, 8, 12, 60, 13],
      linhas: [['Código', 'Período', 'Matéria', 'Créditos', 'Horas', 'Situação', 'Pré-requisitos', 'Agora'],
        ...ds.map(d => [d.id, d.periodo, d.nome, d.creditos, d.horas, NOME_SITUACAO[st[d.id]] || 'A fazer',
          d.pre.map(nome).join(', '), agora[situacao(ix, st, d.id)]])],
      listas: [{ onde: `F2:F${ds.length + 1}`, formula: '"Feita,Cursando,A fazer"' }],
    },
    Atividades: {
      larguras: [48, 60, 20, 12, 48, 10],
      linhas: [['Atividade', 'Tipo', 'Horas ou quantidade', 'Data', 'Link', 'Vale (h)'],
        ...atividades.map(a => [a.nome, nomeDoTipo(tab, tipos.get(a.tipo)), a.horas, a.data && { data: a.data },
          a.link, horas.vale[a.id]])],
      listas: [{ onde: `B2:B${MAX_LINHAS}`, formula: `Tipos!$A$2:$A$${tab.tipos.length + 1}` }],
    },
    Resumo: {
      larguras: [36, 12, 12, 12],
      linhas: [[`${cur.curso}, ${data}`, 'Tem', 'Pede', 'Falta'],
        ...[['Créditos', creditos(d => st[d.id] === FEITA), creditos(() => true)],
          ['Matérias', ds.filter(d => st[d.id] === FEITA).length, ds.length],
          ['Horas complementares', horas.ac, cur.horasComplementares],
          ['Horas de extensão', horas.ext, cur.horasExtensao],
        ].map(([o, tem, pede]) => [o, tem, pede, falta(tem, pede)]),
        [], ['Para atualizar o site, mude a coluna Situação ou a aba Atividades, salve e abra o arquivo nele.'],
        ['Este resumo e as colunas Agora e Vale são do dia em que a planilha foi baixada.']],
    },
    Tipos: {
      larguras: [70, 14, 12, 60],
      linhas: [['Tipo', 'Aproveita (%)', 'Limite (h)', 'Comprovante'],
        ...tab.tipos.map(t => [nomeDoTipo(tab, t), t.pct, t.limite, t.comprovante])],
    },
  });
}

// ---------- ler ----------
const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'' };
const desfazer = s => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (tudo, h, d, nome) => {
  if (nome) return ENTIDADES[nome] ?? tudo;
  const c = h ? parseInt(h, 16) : +d;
  return c <= 0x10ffff ? String.fromCodePoint(c) : '';
});
const atributo = (s, nome) => desfazer(s.match(new RegExp(`(?:^|\\s)${nome}="([^"]*)"`))?.[1] ?? '');
const cada = (s, nome) => [...s.matchAll(new RegExp(`<${nome}(\\s[^>]*?)?(?:/>|>([\\s\\S]*?)</${nome}>)`, 'g'))]
  .map(([, at = '', dentro = '']) => [at, dentro]);
// Um texto pode vir em pedacos, com formatacao diferente em cada um
const textoDe = s => cada(s.replace(/<rPh[\s\S]*?<\/rPh>/g, ''), 't').map(([, t]) => desfazer(t)).join('');
const posicao = ref => [...ref.replace(/\d+$/, '')].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1;

function linhasDa(folhaXml, comuns) {
  return cada(folhaXml, 'row').map(([at, dentro], n) => {
    const valores = [];
    for (const [a, c] of cada(dentro, 'c')) {
      const ref = atributo(a, 'r'), tipo = atributo(a, 't'), v = desfazer(cada(c, 'v')[0]?.[1] ?? '');
      const i = ref ? posicao(ref) : valores.length;
      valores[i] = tipo === 's' ? comuns[+v] : tipo === 'inlineStr' ? textoDe(c) : v;
    }
    return { n: +atributo(at, 'r') || n + 1, valores };
  });
}
async function lerFolhas(bytes) {
  const le = abrirZip(bytes), livro = await le('xl/workbook.xml');
  const destinos = new Map(cada(await le('xl/_rels/workbook.xml.rels'), 'Relationship')
    .map(([a]) => [atributo(a, 'Id'), atributo(a, 'Target')]));
  const comuns = cada(await le('xl/sharedStrings.xml'), 'si').map(([, s]) => textoDe(s)), saida = [];
  for (const [a] of cada(livro, 'sheet').slice(0, 20)) {
    const alvo = destinos.get(atributo(a, 'r:id')) || '';
    saida.push(linhasDa(await le(alvo.startsWith('/') ? alvo.slice(1) : `xl/${alvo}`), comuns));
  }
  return saida;
}
// Acha a tabela pelo cabecalho, e nao pelo nome da aba nem pela ordem das colunas.
// serve diz se as posicoes achadas bastam (-1 e coluna que nao existe)
function tabela(folhas, colunas, serve) {
  for (const linhas of folhas) for (const [i, { valores }] of linhas.slice(0, 10).entries()) {
    const nomes = Array.from(valores, normal);
    const pos = colunas.map(c => nomes.findIndex(x => x === c || x.startsWith(`${c} `)));
    if (serve(pos)) {
      return linhas.slice(i + 1).map(l => ({ n: l.n, campos: pos.map(p => String(l.valores[p] ?? '').trim()) }))
        .filter(l => l.campos.some(Boolean));
    }
  }
  return null;
}
function lerData(s) {
  if (/^\d+(\.\d+)?$/.test(s)) return +s > 20000 && +s < 80000
    ? new Date(Math.floor(+s - EXCEL_1970) * DIA).toISOString().slice(0, 10) : '';
  const br = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  const iso = br ? `${br[3]}-${br[2].padStart(2, '0')}-${br[1].padStart(2, '0')}` : s;
  const d = /^\d{4}-\d\d-\d\d$/.test(iso) ? new Date(iso) : NaN;
  return !isNaN(d) && d.toISOString().startsWith(iso) ? iso : '';
}

// Devolve { materias: Map de id para situacao ('' e a fazer), atividades: [...] ou null, avisos: [texto] }.
// null quando nao ha nenhuma das duas tabelas. As atividades ainda passam pela limpeza de quem chamou
export async function lerPlanilha(bytes, ix, tab) {
  const folhas = await lerFolhas(bytes), avisos = [], materias = new Map();
  const linhasM = tabela(folhas, ['situacao', 'codigo', 'materia'], ([s, c, m]) => s >= 0 && (c >= 0 || m >= 0));
  const linhasA = tabela(folhas, ['atividade', 'tipo', 'horas', 'data', 'link'], p => Math.min(...p.slice(0, 3)) >= 0);
  if (!linhasM && !linhasA) return null;
  const porNome = new Map([...ix.values()].map(d => [normal(d.nome), d.id]));
  for (const { n, campos: [sit, codigo, nome] } of linhasM || []) {
    const peloNome = porNome.get(normal(nome)), id = codigo && ix.has(+codigo) ? +codigo : peloNome;
    const s = LER_SITUACAO[normal(sit)];
    // Ordenar so uma coluna no Excel troca as linhas: melhor recusar que marcar a materia errada
    if (peloNome && id !== peloNome) avisos.push(`Matérias, linha ${n}: o código não é o de ${nome}.`);
    else if (!id) avisos.push(`Matérias, linha ${n}: não achei a matéria ${nome || codigo || 'sem nome'}.`);
    else if (s === undefined) avisos.push(`Matérias, linha ${n}: use Feita, Cursando ou A fazer.`);
    else materias.set(id, s);
  }
  const tipos = new Map(tab.tipos.map(t => [normal(nomeDoTipo(tab, t)), t.id]));
  const atividades = linhasA && linhasA.map(({ n, campos: [nome, tipo, horas, data, link] }) => {
    const dia = lerData(data);
    if (data && !dia) avisos.push(`Atividades, linha ${n}: não entendi a data, e ela ficou vazia.`);
    return { linha: n, nome, tipo: tipos.get(normal(tipo)), horas: +horas.replace(',', '.'), data: dia, link };
  });
  return { materias, atividades, avisos };
}
