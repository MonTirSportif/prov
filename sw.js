/* MonTirSportif – site Prov : fonctionnement hors connexion (application installable).
   À chaque modification importante du site, augmenter VERSION pour que les téléphones récupèrent la nouvelle version. */
var VERSION = 'mts-prov-2026-12-26-qr-admin-son-menu-fin-details-aide-confirm-partage-feuille-serie-papier-avis-agenda2-recap-licence-itac';
var PRECACHE = [
  "./",
  "index.html",
  "c-est-nouveau.html",
  "a-propos.html",
  "plan-du-site.html",
  "match-apt-2026.html",
  "match-departemental-13-2026.html",
  "match-departemental-05-2026.html",
  "match-regional-10m-2026.html",
  "match-departemental-84-2026.html",
  "match-salon-2026.html",
  "match-sat-2026.html",
  "match-arbalete-rgx-2026.html",
  "resultats.html",
  "classements.html",
  "podiums.html",
  "mon-parcours.html",
  "js/parcours.js?v=20261226",
  "calendrier.html",
  "clubs.html",
  "js/agenda.js?v=1",
  "js/calendrier.js?v=20261226agenda",
  "podiums-arbalete.html",
  "js/podiums-arbalete.js?v=20261223harmo",
  "js/podiums.js?v=20261223liens",
  "js/podiums-pdf.js?v=20261226qr",
  "js/accueil.js?v=20261226qr",
  "js/resultats-tous.js?v=20261223harmo",
  "js/mts-ref.js?v=20261226qr",
  "js/resultats.js?v=20261223harmo",
  "js/classement.js?v=20261223pdclub",
  "js/assiduite.js?v=20261223pdclub",
  "js/plan-tir.js?v=20261223trois",
  "js/pdf-liste.js?v=20261226qr",
  "img/apt-logo.png",
  "img/pertuis-logo.png",
  "img/avignon-logo.png",
  "img/rognac-logo-hd.png",
  "img/vitrolles-logo.png",
  "img/aix-logo.png",
  "img/salon-logo.png",
  "img/aubagne-logo.png",
  "offline.html",
  "inscription-mode-emploi-club.html",
  "inscription-mode-emploi-tireur.html",
  "reglement-10m-2026-2027.html",
  "js/plan.js?v=20261223harmo",
  "img/matchs-en-provence-logo.png",
  "css/site.css?v=20261221menu",
  "css/prov.css?v=20261225sombre",
  "fonts/barlow-condensed-latin-600-normal.woff2",
  "fonts/barlow-condensed-latin-700-normal.woff2",
  "fonts/inter-latin-400-normal.woff2",
  "fonts/inter-latin-500-normal.woff2",
  "fonts/inter-latin-600-normal.woff2",
  "img/app/apple-touch-icon-v3.png",
  "img/app/icone-192-v3.png",
  "img/app/icone-512-v3.png",
  "img/logo.webp",
  "img/matchs-en-provence-mini.webp",
  "img/picto-prov.webp",
  "img/picto-prov.png",
  "img/icones.svg",
  "js/listen.js?v=20261223",
  "js/nav.js?v=20261224mlaic",
  "js/search.js?v=20261223harmo",
  "js/share.js?v=20261226partage",
  "js/qr.js?v=20261226qr",
  "affiche.html",
  "js/affiche.js?v=20261226qr",
  "manifest.webmanifest"
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return Promise.all(PRECACHE.map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('mts-prov-') === 0 && k !== VERSION; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function fromCache(req) {
  return caches.match(req).then(function (r) { return r || caches.match(req, { ignoreSearch: true }); });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return; /* Google, YouTube… : jamais interceptés */

  /* Pages : réseau d'abord (pour avoir la dernière version), sinon la copie enregistrée */
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
      return res;
    }).catch(function () {
      return fromCache(req).then(function (r) { return r || caches.match('offline.html'); });
    }));
    return;
  }

  /* Fichiers (CSS, JS, images, polices) : la copie enregistrée tout de suite, mise à jour en arrière-plan */
  if (/\.(pdf|mp4)$/i.test(url.pathname)) return; /* gros documents : pas enregistrés */
  /* Une adresse exacte déjà enregistrée sert tout de suite. Une nouvelle adresse (ex. site.css?v=nouvelle)
     passe par le réseau : changer le ?v= d'un fichier le met donc à jour immédiatement. */
  e.respondWith(caches.match(req).then(function (cached) {
    var net = fetch(req).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
      return res;
    });
    if (cached) { net.catch(function () {}); return cached; }
    return net.catch(function () { return caches.match(req, { ignoreSearch: true }); });
  }));
});
