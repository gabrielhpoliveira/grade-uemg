// Uso sem internet: arquivo unico para o computador, site guardado no celular e copia do progresso em JSON.
// As funcoes de montar e ler nao mexem na pagina, para os testes usarem as mesmas.
export const MODULOS = ['logica.js', 'conta.js', 'offline.js', 'textos.js', 'relatorio.js', 'zip.js', 'arquivos.js',
  'atividades.js', 'planilha.js', 'app.js'];
const TIPO_COPIA = 'copia-grade-uemg';
// O arquivo baixado nao pode se conectar a nada: quem confere o codigo ve aqui a garantia
const TRAVA = 'default-src \'none\'; script-src \'unsafe-inline\' data:; style-src \'unsafe-inline\'; '
  + 'img-src data:; base-uri \'none\'; form-action \'none\'';

// Junta tudo em um HTML que abre com dois cliques. Modulo nao carrega de arquivo solto, por isso vai embutido
export function montarArquivo({ html, css, icone, modulos, dados }) {
  const url = (tipo, s) => `data:${tipo};charset=utf-8,${encodeURIComponent(s)}`;
  const json = o => JSON.stringify(o).replaceAll('<', '\\u003c');
  const imports = {};
  for (const [nome, s] of Object.entries(modulos)) {
    imports['grade/' + nome] = url('text/javascript', s.replace(/from '\.\//g, 'from \'grade/'));
  }
  const cabeca = `<meta http-equiv="Content-Security-Policy" content="${TRAVA}">
<link rel="icon" href="${url('image/svg+xml', icone)}">
<style>${css}</style>
<script type="application/json" id="embutido">${json(dados)}</script>
<script type="importmap">${json({ imports })}</script>
<script type="module">import 'grade/app.js';</script>
</head>`;
  return html.replace(/<link [^>]*>\r?\n/g, '').replace(/<script [^>]*><\/script>\r?\n/g, '')
    .replace('</head>', () => cabeca);
}

// conta: { nome, email } de quem entrou, para o arquivo ter tudo que o site guarda da pessoa
export const criarCopia = (progresso, curso, data, conta) =>
  JSON.stringify({ tipo: TIPO_COPIA, versao: 1, curso, data, conta, progresso }, null, 1);
// Devolve o progresso, ou null se o arquivo for outra coisa
export function lerCopia(texto) {
  try {
    const c = JSON.parse(texto);
    return c?.tipo === TIPO_COPIA && c.progresso && typeof c.progresso === 'object' ? c.progresso : null;
  } catch { return null; }
}

export function baixar(nome, tipo, conteudo) {
  const a = document.createElement('a'), u = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  a.href = u; a.download = nome;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}
export async function baixarSite(dados) {
  const pega = async u => {
    const r = await fetch(u, { cache: 'no-cache' });
    if (!r.ok) throw new Error(u);
    return r.text();
  };
  const [html, css, icone, ...js] = await Promise.all(['./', 'estilo.css', 'icone.svg', ...MODULOS].map(pega));
  const modulos = Object.fromEntries(MODULOS.map((m, i) => [m, js[i]]));
  baixar('grade-uemg-sem-internet.html', 'text/html', montarArquivo({ html, css, icone, modulos, dados }));
}

// ---------- celular ----------
// So guarda o site para quem pediu ou ja instalou: os outros continuam recebendo sempre a versao mais nova
export async function guardarSite() {
  if (!navigator.serviceWorker) return false;
  try {
    await navigator.serviceWorker.register('servico.js');
    await navigator.serviceWorker.ready;
    return true;
  } catch { return false; }
}
let convite = null; // o Android deixa o site abrir o proprio pedido de instalacao
export function prepararCelular() {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; });
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) guardarSite();
}
export async function instalar() {
  const c = convite;
  convite = null;
  await c?.prompt();
}

// ---------- janela ----------
const COPIA = `<section><h3>Cópia do seu progresso</h3>
  <p class="suave">Um arquivo pequeno com tudo que você marcou, para guardar ou levar para outro aparelho.
    Os arquivos vão à parte, no ZIP da aba Arquivos.</p>
  <div class="botoes"><button class="btn" data-acao="baixarcopia">Baixar cópia</button>
    <label class="btn arquivo">Abrir cópia
      <input type="file" id="abrir-copia" accept=".json,application/json"></label></div>
  </section>`;
const FECHAR = '<button class="btn fechar" data-acao="fecharoffline">Fechar</button>';

export const janelaSite = () => `<div class="janela"><h2 id="t-offline">Usar sem internet</h2>
  <p>Sem entrar em uma conta, o que você marca fica só no seu aparelho.</p>
  <section><h3>No computador</h3>
    <p class="suave">Baixe um arquivo e abra com dois cliques. Não precisa instalar nada.</p>
    <button class="btn principal" data-acao="baixarsite">Baixar o arquivo</button></section>
  <section><h3>No celular</h3>
    ${convite ? `<p class="suave">Vira um aplicativo na tela inicial e abre sem internet.</p>
    <button class="btn" data-acao="instalar">Instalar</button>`
    : `<p class="suave"><b>Android:</b> no menu do Chrome, toque em "Adicionar à tela inicial".</p>
    <p class="suave"><b>iPhone:</b> no Safari, toque em Compartilhar e em "Adicionar à Tela de Início".</p>
    <p class="suave">Abra uma vez com internet. Depois ele funciona sem.</p>`}</section>
  ${COPIA}${FECHAR}</div>`;

export const janelaArquivo = (data, site) => `<div class="janela"><h2 id="t-offline">Versão sem internet</h2>
  <p>Este arquivo não se conecta a nada. O que você marca fica no navegador deste aparelho.</p>
  <p class="suave">Baixado em ${data}. Quando sair horário novo, baixe de novo em
    <a href="${site}" target="_blank" rel="noopener noreferrer">${site.replace(/^https?:\/\/|\/$/g, '')}</a>.</p>
  <p class="suave">Limpar os dados do navegador apaga o progresso, então guarde uma cópia.</p>
  ${COPIA}${FECHAR}</div>`;
