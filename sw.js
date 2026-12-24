// Service worker: deixa o app 100% offline depois da primeira abertura.
const VERSAO = 'brio-obras-v100';
const ARQUIVOS = ['./', 'index.html', 'app.css', 'app.js', 'manifest.webmanifest',
  'logo.png', 'logo-branco.png', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'dados-iniciais.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.searchParams.has('fresco')) return; // GitHub API e a busca de atualização passam direto
  // Cache primeiro (abre na hora, mesmo com sinal ruim na obra) e atualiza em segundo plano.
  e.respondWith(caches.open(VERSAO).then(async c => {
    const emCache = await c.match(e.request, { ignoreSearch: true });
    const daRede = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => null);
    return emCache || (await daRede) || c.match('index.html');
  }));
});
