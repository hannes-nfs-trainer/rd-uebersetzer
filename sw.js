// Legt alles beim ersten Öffnen ab, danach läuft die App ohne Netz.
// Bei jeder Änderung an Inhalten oder Code die Versionsnummer erhöhen.
// Die Tonpakete liegen getrennt im Speicher „rd-ton“ (siehe ton.js), damit sie nicht jedes Mal neu laden.
const V = 'rd-uebersetzer-4';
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
  if (e.request.method === 'GET') e.respondWith(caches.open(V)
    .then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
