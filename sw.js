// Natus Farma · Diagnóstico de Atendimento — cache para abrir sem internet.
// Sempre tenta a versão nova primeiro (até 4 s); sem sinal, usa a cópia guardada.
// Não mexe nos dados das visitas (eles ficam no IndexedDB/localStorage do navegador).
const CACHE = 'natus-diagnostico-v2';
const ARQUIVOS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ARQUIVOS.map(a => c.add(a).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(redePrimeiro(r));
});
async function redePrimeiro(req) {
  const cache = await caches.open(CACHE);
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 4000);
  try {
    const res = await fetch(req.url, { signal: ctl.signal, cache: 'no-cache' });
    clearTimeout(t);
    if (res.ok) cache.put(req.url.split('?')[0], res.clone());
    return res;
  } catch (err) {
    clearTimeout(t);
    const c = await cache.match(req.url.split('?')[0]) || await cache.match(req, { ignoreSearch: true });
    if (c) return c;
    throw err;
  }
}
