// App code: newest first, saved copy when offline. Workout files never change under a name, so saved copy first.
// Videos always stream from AthleanX and are never stored.
const C = 'ironlog-v5', SHELL = ['./', 'app.js', 'store.js', 'methods.js', 'extra.js', 'moves.js', 'figure.js', 'watch.js', 'credits.js', 'styles.css', 'manifest.webmanifest', 'data/vault.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const net = () => fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); } return r; });
  const saved = () => caches.match(e.request, { ignoreSearch: true });
  e.respondWith(/\.(bin|jpg|webp)$/.test(u.pathname) ? saved().then(r => r || net()) : net().catch(() => saved().then(r => r || Response.error())));
});
