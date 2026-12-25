// Legt alles beim ersten Öffnen ab, danach läuft die App ohne Netz.
// Bei jeder Änderung an Inhalten oder Code die Versionsnummer erhöhen.
const V = 'rd-uebersetzer-2';
const DATEIEN = ['./', 'index.html', 'gemeinsam.js', 'gemeinsam.css', 'manifest.json', 'icon-180.png', 'icon-512.png',
  'data/sprachen.json', 'data/bericht.json', 'data/hinweise.json',
  'fragen/', 'fragen/style.css', 'fragen/app.js', 'fragen/data/fragen.json',
  'fragen/data/texte.de.json', 'fragen/data/texte.en.json', 'fragen/data/texte.ar.json',
  'bildtafeln/', 'bildtafeln/style.css', 'bildtafeln/app.js', 'bildtafeln/piktogramme.js', 'bildtafeln/data/tafeln.json',
  'bildtafeln/data/texte.de.json', 'bildtafeln/data/texte.en.json', 'bildtafeln/data/texte.ar.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(V)
  .then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(k => Promise.all(k.filter(x => x.startsWith('rd-uebersetzer-') && x !== V).map(x => caches.delete(x))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method === 'GET') e.respondWith(caches.open(V)
    .then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
