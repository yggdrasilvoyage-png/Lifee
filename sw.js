/* Change VERSION à chaque mise à jour du code, sinon le téléphone garde l'ancienne version. */
const VERSION = 'vie2027-v7';
const FICHIERS = ['./', 'index.html', 'style.css', 'app.js', 'manifest.json', 'icon-192.png', 'icon-512.png',
  'modules/finances.js', 'modules/sommeil.js', 'modules/sport.js', 'modules/repas.js', 'modules/bienetre.js', 'modules/personnel.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => { e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))); });
