/* Change VERSION à chaque mise à jour du code, sinon le téléphone garde l'ancienne version. */
const VERSION = 'vie2027-v53';
const FICHIERS = ['./', 'modules/defis.js', 'modules/budget.js', 'modules/verre.js', 'modules/verre-sombre.js', 'index.html', 'style.css', 'theme.css', 'theme.js', 'onboarding.js', 'app.js', 'cartes.js', 'epub.js', 'manifest.json', 'icon-192.png', 'icon-512.png', 'img/logo.png',
  'modules/finances.js', 'modules/sommeil.js', 'modules/sport.js', 'data/exercices.js', 'data/conseils.js', 'img/ex/0.webp', 'img/ex/1.webp', 'img/ex/2.webp', 'img/ex/3.webp', 'img/ex/4.webp', 'img/ex/5.webp', 'img/ex/6.webp', 'img/ex/7.webp', 'img/ex/8.webp', 'img/ex/9.webp', 'img/ex/10.webp', 'img/ex/11.webp',  'modules/repas.js', 'modules/bienetre.js', 'modules/personnel.js', 'modules/priere.js', 'modules/jeux.js', 'img/priere-fond.jpg', 'img/banniere-sport.jpg', 'img/banniere-seance.jpg', 'img/banniere-taches.jpg', 'img/banniere-repas.jpg', 'img/banniere-habitude.jpg', 'img/banniere-jeux.jpg', 'modules/taches.js', 'modules/notes.js', 'modules/livres.js', 'modules/plus.js', 'modules/pas.js', 'modules/objectifs.js', 'modules/objectifs.js', 'img/banniere-sommeil.jpg', 'img/banniere-notes.jpg', 'img/banniere-livres.jpg', 'modules/habitudes.js', 'modules/profil.js',
  'img/sport/chat.png','img/sport/fente-g.png','img/sport/fente-d.png','img/sport/aiguille.png','img/sport/enfant.png','img/sport/curl.png','img/sport/presse.png','img/sport/rowing.png','img/sport/roulis.png','img/sport/squat.png','img/sport/pont.png','img/sport/planche.png','img/sport/fentes.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))));
  self.clients.claim();
});
/* Internet d'abord (toujours la dernière version), copie gardée seulement hors ligne. */
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copie = r.clone(); e.waitUntil(caches.open(VERSION).then(c => c.put(e.request, copie))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
