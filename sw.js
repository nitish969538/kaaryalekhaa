// Network first, so a new version on GitHub shows up straight away; saved copy when offline.
const CACHE = 'kaaryalekhaa-v1', LIBS = 'kaaryalekhaa-libs';
const FILES = ['./', 'index.html', 'app.js', 'smart.js', 'site.js', 'cloud-sdk.js', 'firebase-config.js', 'manifest.webmanifest', 'icon.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  // Only remove this app's old caches: other sites on the same github.io address share this storage
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kaaryalekhaa-') && k !== CACHE && k !== LIBS).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = e.request.url; if (e.request.method !== 'GET') return;
  // Fonts and the Firebase library have a version in their address and never change
  if (/^https:\/\/(www\.gstatic\.com\/firebasejs\/|fonts\.googleapis\.com\/|fonts\.gstatic\.com\/)/.test(u)) {
    e.respondWith(caches.open(LIBS).then(async c => (await c.match(u)) || fetch(u, { mode: 'cors', credentials: 'omit' }).then(r => { if (r.ok) c.put(u, r.clone()); return r; })));
    return;
  }
  if (!u.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || Response.error())));
});
