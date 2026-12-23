// Conta do aluno: login, tela da conta e envio do progresso para o servidor.
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CACHE = 'grade-uemg-conta';

export const conta = { existe: true, eu: null, expirou: false }; // eu: { id, nome, email, versao }
let app, pendente = null, enviando = false, relogio = null, avisou = false, tokenSenha = null;

async function api(metodo, rota, corpo, extra) {
  try {
    const r = await fetch('api/' + rota, { method: metodo, credentials: 'same-origin', cache: 'no-store', ...(corpo && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) }), ...extra });
    return { status: r.status, ...await r.json().catch(() => ({})) };
  } catch { return { status: 0 }; }
}
const erroDe = r => r.erro || 'Não consegui falar com o site. Confira a internet e tente de novo.';

// Copia local do que esta na conta: segura as mudancas se a internet cair ou a aba fechar antes da hora
function lerCache() { try { return JSON.parse(localStorage.getItem(CACHE)); } catch { return null; } }
function gravarCache(dados) { try { localStorage.setItem(CACHE, JSON.stringify({ ...conta.eu, dados, pendente: !!pendente })); } catch { /* sem espaco: segue so com o servidor */ } }
function largarCache() { try { localStorage.removeItem(CACHE); } catch { /* nada a apagar */ } }

export function guardar(estado) {
  pendente = JSON.parse(JSON.stringify(estado));
  gravarCache(pendente);
  clearTimeout(relogio); relogio = setTimeout(enviar, 700);
}
async function enviar(extra) {
  clearTimeout(relogio);
  if (!pendente || enviando || conta.expirou || !conta.eu) return;
  const lote = pendente, dono = conta.eu;
  enviando = true;
  const r = await api('PUT', 'dados', { conta: dono.id, versao: dono.versao, dados: lote }, extra);
  enviando = false;
  if (conta.eu !== dono) return;
  if (r.status === 200) {
    dono.versao = r.versao; avisou = false;
    if (pendente === lote) { pendente = null; gravarCache(lote); } else enviar();
  } else if (r.status === 409) {
    const meu = pendente;
    dono.versao = r.versao; pendente = null; gravarCache(r.dados);
    app.carregar(r.dados);
    app.toast('Outro aparelho salvou antes, e mostrei o que ele salvou.', 'Usar o deste aparelho', () => { app.carregar(meu); guardar(meu); });
  } else if (r.status === 401) expirar();
  else if (r.status === 403) location.reload(); // outra aba entrou em outra conta
  else if (r.status === 413) app.toast(erroDe(r));
  else {
    if (!avisou) app.toast('Sem conexão com a sua conta. Guardei neste aparelho e envio quando voltar.');
    avisou = true; relogio = setTimeout(enviar, 15000);
  }
}
function expirar() { conta.expirou = true; botao(); app.toast('Sua sessão terminou. Entre de novo para salvar as mudanças.', 'Entrar', () => abrir('entrar')); }

function botao() {
  const b = $('#conta');
  b.hidden = !conta.existe;
  b.textContent = conta.eu && !conta.expirou ? conta.eu.nome.split(' ')[0] : 'Entrar';
  b.classList.toggle('principal', !conta.eu || conta.expirou);
}
const separar = ({ id, nome, email, versao }) => ({ id, nome, email, versao });

// Depois de entrar ou criar: decide de onde vem o progresso
function entrou(r, turno) {
  const c = lerCache();
  conta.eu = separar(r); conta.expirou = false; pendente = null;
  if (c?.pendente && c.id === r.id) { conta.eu.versao = c.versao; app.carregar(c.dados); guardar(c.dados); }
  else if (r.dados) { app.carregar(r.dados); gravarCache(r.dados); }
  else guardar(app.adotar(turno)); // conta nova: leva o que ja estava marcado neste navegador
  botao();
}

export async function iniciar(a) {
  app = a;
  const c = lerCache(), r = await api('GET', 'eu');
  if (r.status === 200) entrou(r);
  else if (r.status === 401) {
    if (c?.pendente) app.toast('Sua sessão terminou com mudanças por enviar. Entre de novo para salvar.', 'Entrar', () => abrir('entrar'));
    else largarCache();
  } else if (r.status === 404) conta.existe = false;
  else if (c?.id) { conta.eu = separar(c); app.carregar(c.dados); if (c.pendente) guardar(c.dados); }
  botao();
  const m = location.hash.match(/^#senha=([\w-]{20,})$/);
  if (m && conta.existe) { tokenSenha = m[1]; history.replaceState(null, '', location.pathname); abrir('link'); }
}
// Voltou para a aba: ve se outro aparelho mudou algo
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'hidden') return void enviar({ keepalive: true });
  if (!conta.eu || conta.expirou || pendente || enviando) return;
  const dono = conta.eu, r = await api('GET', 'eu');
  if (conta.eu !== dono || pendente || enviando) return;
  if (r.status === 401) return expirar();
  if (r.status !== 200) return;
  if (r.id !== dono.id) return location.reload();
  if (r.versao > dono.versao && r.dados) { dono.versao = r.versao; gravarCache(r.dados); app.carregar(r.dados); }
});
addEventListener('online', () => enviar());

// ---------- tela ----------
const campo = (rotulo, nome, tipo, auto, mais = '') => `<label class="campo">${rotulo}<input name="${nome}" type="${tipo}" autocomplete="${auto}" required ${mais}></label>`;
const NOVA = 'minlength="8" maxlength="200"';
const TELAS = {
  entrar: () => `<h2>Entrar</h2><form data-form="entrar">
      ${campo('E-mail', 'email', 'email', 'username')}${campo('Senha', 'senha', 'password', 'current-password')}
      <p class="alerta" role="alert" hidden></p><button class="btn principal">Entrar</button></form>
    <p>Ainda não tem conta? <button class="link" data-tela="criar">Criar conta</button></p>
    <p><button class="link" data-tela="esqueci">Esqueci a senha</button></p>`,
  esqueci: () => `<h2>Esqueci a senha</h2>
    <p class="suave">Digite o e-mail da sua conta. Você recebe um link para criar uma senha nova.</p>
    <form data-form="esqueci">${campo('E-mail', 'email', 'email', 'username', 'maxlength="200"')}
      <p class="alerta" role="alert" hidden></p><button class="btn principal">Enviar o link</button></form>
    <p><button class="link" data-tela="entrar">Voltar para entrar</button></p>`,
  enviado: () => `<h2>Confira seu e-mail</h2>
    <p role="status">Se existe uma conta com esse e-mail, o link chega em alguns minutos. Ele vale por 1 hora.</p>
    <p><b>Olhe também a pasta de spam.</b> O e-mail vem de "Grade UEMG". Se ele estiver lá, marque
      "Não é spam" para o link abrir.</p>
    <p class="suave">Não chegou? Confira se digitou o mesmo e-mail da sua conta.</p>
    <p><button class="link" data-tela="esqueci">Tentar de novo</button></p>`,
  criar: () => `<h2>Criar conta</h2><p class="suave">Seu progresso fica guardado e abre em qualquer aparelho. O que você já marcou aqui vai junto.</p><form data-form="criar">
      ${campo('Nome', 'nome', 'text', 'name', 'minlength="2" maxlength="80"')}${campo('E-mail', 'email', 'email', 'username', 'maxlength="200"')}${campo('Senha, com pelo menos 8 caracteres', 'senha', 'password', 'new-password', NOVA)}
      <fieldset class="campo"><legend>Em que turno você estuda?</legend><div class="seg">${[['matutino', 'Manhã'], ['noturno', 'Noite']].map(([v, t]) => `<label><input type="radio" name="turno" value="${v}" required ${app.turno() === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>
      <p class="alerta" role="alert" hidden></p><button class="btn principal">Criar conta</button></form>
    <p class="suave">Ao criar a conta, você concorda com os
      <button class="link" data-acao="texto" data-texto="termos">termos de uso</button>. Veja em
      <button class="link" data-acao="texto" data-texto="privacidade">privacidade</button> o que o site guarda.
      Dá para apagar tudo quando quiser.</p>
    <p>Já tem conta? <button class="link" data-tela="entrar">Entrar</button></p>`,
  conta: () => `<h2>${esc(conta.eu.nome)}</h2><p class="suave">${esc(conta.eu.email)}<br>${pendente ? 'Há mudanças esperando para ser enviadas.' : 'Tudo salvo na sua conta.'}</p>
    <p class="alerta" role="alert" hidden></p><button class="btn" data-sair>Sair</button>
    <details><summary>Baixar meus dados</summary><p class="suave">Um arquivo com seu nome, e-mail, matérias, planos e
      atividades. Ele também abre em "Usar sem internet".</p>
      <button class="btn" data-acao="baixarcopia">Baixar</button></details>
    <details><summary>Trocar a senha</summary><form data-form="senha"><input type="email" autocomplete="username" value="${esc(conta.eu.email)}" hidden>
      ${campo('Senha atual', 'senha', 'password', 'current-password')}${campo('Senha nova, com pelo menos 8 caracteres', 'nova', 'password', 'new-password', NOVA)}
      <p class="alerta" role="alert" hidden></p><button class="btn">Trocar a senha</button></form></details>
    <details><summary>Apagar a conta</summary><form data-form="apagar"><p class="suave">Apaga do site seu nome, e-mail, progresso e atividades. Não dá para desfazer.</p>
      ${campo('Senha atual', 'senha', 'password', 'current-password')}<p class="alerta" role="alert" hidden></p><button class="btn perigo">Apagar minha conta</button></form></details>`,
  link: () => `<h2>Criar senha nova</h2><form data-form="link">${campo('Senha nova, com pelo menos 8 caracteres', 'senha', 'password', 'new-password', NOVA)}
      <p class="alerta" role="alert" hidden></p><button class="btn principal">Salvar e entrar</button></form>
    <p><button class="link" data-tela="esqueci">Pedir outro link</button></p>`,
};
export function abrir(tela) {
  const d = $('#janela');
  d.innerHTML = `<div class="janela">${TELAS[tela]()}<button class="btn fechar" data-fechar aria-label="Fechar">Fechar</button></div>`;
  if (!d.open) d.showModal();
  d.querySelector('input:not([hidden])')?.focus();
}
const fechar = () => { $('#janela').close(); $('#janela').innerHTML = ''; };
function saiu(msg) { conta.eu = null; conta.expirou = false; pendente = null; clearTimeout(relogio); largarCache(); botao(); fechar(); app.semConta(); app.toast(msg); }

const ENVIOS = {
  entrar: async c => { const r = await api('POST', 'entrar', c); if (r.status === 200) { entrou(r); fechar(); app.toast(`Oi, ${r.nome.split(' ')[0]}. Seu progresso está aqui.`); } return r; },
  criar: async ({ turno, ...c }) => { const r = await api('POST', 'criar', c); if (r.status === 200) { entrou(r, turno); fechar(); app.toast('Conta criada. Seu progresso fica salvo nela.'); } return r; },
  senha: async c => { const r = await api('POST', 'senha', c); if (r.status === 200) { fechar(); app.toast('Senha trocada. Os outros aparelhos vão pedir a senha nova.'); } return r; },
  esqueci: async c => {
    const r = await api('POST', 'esqueci', c);
    if (r.status === 200) abrir('enviado');
    // O site chega ao ar antes do servidor, que e instalado a mao
    if (r.status === 404) r.erro = 'O envio de e-mail ainda não está ligado. Peça um link a quem cuida do site.';
    return r;
  },
  apagar: async c => { const r = await api('POST', 'apagar', c); if (r.status === 200) saiu('Conta apagada.'); return r; },
  link: async c => { const r = await api('POST', 'senha-link', { ...c, token: tokenSenha }); if (r.status === 200) { tokenSenha = null; entrou(r); fechar(); app.toast('Senha nova salva.'); } return r; },
};
async function sair(b) {
  b.disabled = true; await enviar();
  if (pendente && !confirm('Há mudanças que ainda não foram enviadas e vão se perder. Sair mesmo assim?')) return void (b.disabled = false);
  const r = await api('POST', 'sair', {});
  if (r.status === 200) return saiu('Você saiu da conta.');
  b.disabled = false; const e = $('#janela .alerta'); e.textContent = erroDe(r); e.hidden = false;
}
$('#conta').addEventListener('click', () => abrir(conta.eu && !conta.expirou ? 'conta' : 'entrar'));
$('#janela').addEventListener('click', e => {
  if (e.target === e.currentTarget || e.target.closest('[data-fechar]')) return fechar();
  const t = e.target.closest('[data-tela]');
  if (t) {
    const email = $('#janela [name=email]')?.value;
    abrir(t.dataset.tela);
    const novo = $('#janela [name=email]');
    if (email && novo) novo.value = email; // nao digitar de novo ao trocar de tela
    return;
  }
  const s = e.target.closest('[data-sair]'); if (s) sair(s);
});
$('#janela').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, b = f.querySelector('button.btn'), al = f.querySelector('.alerta');
  b.disabled = true; al.hidden = true;
  const r = await ENVIOS[f.dataset.form](Object.fromEntries(new FormData(f)));
  b.disabled = false;
  if (r.status !== 200) { al.textContent = erroDe(r); al.hidden = false; }
});
