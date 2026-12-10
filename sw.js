// Mystic Tarot Service Worker. Path-independent: works at a domain root or any subfolder.
const VERSION = 'v5';
const SHELL = 'mystic-tarot-shell-' + VERSION;
const BASE = new URL('./', self.registration.scope).href;
const APP_SHELL = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png',
  'icon-maskable-512.png', 'apple-touch-icon.png'].map(p => new URL(p, BASE).href);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => Promise.all(APP_SHELL.map(u => c.add(u).catch(() => {}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(k => k.startsWith('mystic-tarot-shell-') && k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Stale-while-revalidate: instant from cache, refreshed in the background for next time.
function swr(cacheName, req, opts) {
  return caches.open(cacheName).then(cache => cache.match(req, opts).then(hit => {
    const net = fetch(req).then(res => {
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    });
    if (hit) { net.catch(() => {}); return hit; }
    return net;
  }));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!/^https?:$/.test(url.protocol)) return;

  if (url.origin !== location.origin) return; // card art is stored by the page itself (see index.html)

  e.respondWith(swr(SHELL, req, { ignoreSearch: true }).catch(() =>
    caches.match(new URL('index.html', BASE).href).then(r => r || new Response('Offline', { status: 503 }))));
});

