// Guarda o site no aparelho para abrir sem internet. So entra em acao para quem pediu ou instalou (offline.js).
// Uma versao inteira por vez: misturar arquivo novo com antigo deixaria a pagina em branco.
const PREFIXO = 'grade-uemg-', SEM_VERSAO = PREFIXO + 'sem-versao';
const ARQUIVOS = ['./', 'estilo.css', 'app.js', 'logica.js', 'conta.js', 'offline.js', 'textos.js', 'relatorio.js',
  'zip.js', 'arquivos.js', 'atividades.js', 'planilha.js',
  'icone.svg', 'icone-192.png', 'icone-512.png', 'icone-cheio.png', 'manifesto.json',
  'dados/curriculo.json', 'dados/semestres.json', 'dados/atividades.json'];

async function nomeAtual() {
  const r = await fetch('versao.txt', { cache: 'no-store' });
  return r.ok ? PREFIXO + (await r.text()).trim() : SEM_VERSAO;
}
async function pega(u) {
  const r = await fetch(u, { cache: 'no-cache' });
  if (!r.ok) throw new Error(u);
  return [u, r];
}
async function atualizar(sempre = false) {
  const nome = await nomeAtual();
  if (!sempre && nome !== SEM_VERSAO && await caches.has(nome)) return;
  const semestres = await (await pega('dados/semestres.json'))[1].json();
  const horarios = semestres.map(s => `dados/horario-${s.replace('/', '-')}.json`);
  const prontos = await Promise.all([...ARQUIVOS, ...horarios].map(pega));
  if (await nomeAtual() !== nome) throw new Error('O site mudou durante a copia');
  const nova = await caches.open(nome);
  await Promise.all(prontos.map(([u, r]) => nova.put(u, r)));
  const velhas = (await caches.keys()).filter(k => k.startsWith(PREFIXO) && k !== nome);
  await Promise.all(velhas.map(k => caches.delete(k)));
}
// Ao abrir: se este arquivo mudou, a lista tambem pode ter mudado, e quem baixa e o novo.
// Se ele saiu do site (publicacao desfeita), larga tudo para ninguem ficar preso na versao antiga
async function conferir() {
  const r = await fetch('servico.js', { cache: 'no-store' });
  if (r.status === 404) {
    await self.registration.unregister();
    const minhas = (await caches.keys()).filter(k => k.startsWith(PREFIXO));
    await Promise.all(minhas.map(k => caches.delete(k)));
    return;
  }
  await self.registration.update();
  if (self.registration.installing || self.registration.waiting) return;
  await atualizar();
}
async function responder(pedido) {
  const nome = (await caches.keys()).find(k => k.startsWith(PREFIXO));
  const alvo = pedido.mode === 'navigate' ? './' : pedido;
  return (nome && await (await caches.open(nome)).match(alvo, { ignoreSearch: true })) || fetch(pedido);
}

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(atualizar(true)); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/(api\/|versao\.txt)/.test(u.pathname)) return;
  e.respondWith(responder(e.request));
  // A versao nova aparece na proxima vez que abrir
  if (e.request.mode === 'navigate') e.waitUntil(conferir().catch(() => { /* sem internet: fica a guardada */ }));
});
