// Legt alles beim ersten Öffnen ab, danach läuft die App ohne Netz.
// Bei jeder Änderung an Inhalten oder Code die Versionsnummer erhöhen.
// Die Tonpakete liegen getrennt im Speicher „rd-ton“ (siehe ton.js), damit sie nicht jedes Mal neu laden.
const V = 'rd-uebersetzer-11';
const SPRACHEN = ['de', 'en', 'fr', 'ar', 'uk', 'ru', 'tr', 'fa', 'ro', 'it', 'es'];
const DATEIEN = ['./', 'index.html', 'app.js', 'bericht.js', 'ton.js', 'style.css', 'manifest.json',
  'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png',
  'data/sprachen.json', 'data/fragen.json', 'data/bericht.json', 'data/hinweise.json', ...SPRACHEN.map(s => `data/texte.${s}.json`)];
self.addEventListener('install', e => e.waitUntil(caches.open(V)
  .then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(k => Promise.all(k.filter(x => x.startsWith('rd-uebersetzer-') && x !== V).map(x => caches.delete(x))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/ton/')) return;
  e.respondWith(caches.open(V).then(async c => {
    const da = await c.match(e.request, { ignoreSearch: true });
    if (da) return da;
    const r = await fetch(e.request);
    if (r.ok) e.waitUntil(c.put(e.request, r.clone())); // hat das Gerät etwas gelöscht, liegt es danach wieder bereit
    return r;
  }));
});
