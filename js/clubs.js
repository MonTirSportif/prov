/* MonTirSportif – site Prov : annuaire des clubs de tir : Provence d'abord, et toute la France (clubs.html).
   Tout est lu dans la table « clubs » de la base. Aucune personne, aucun téléphone, aucun e-mail.
   Carte : Leaflet et Plan IGN, chargés après la liste ; la liste donne les mêmes informations. */
(function () {
  var SB = window.MTS_SB, zone = document.getElementById('clubs-liste'); if (!SB || !zone) return;
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function cle(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').replace(/\bste\b/g, 'sainte').replace(/\bst\b/g, 'saint').trim(); }
  function pl(n, m) { return n + '\u00a0' + m + (n > 1 ? 's' : ''); }
  /* villes de l'annuaire FFTir en capitales : écrites normalement */
  function ville(v) {
    return String(v || '').toLowerCase().replace(/\bste\b/g, 'sainte').replace(/\bst\b/g, 'saint').replace(/[a-zà-ÿ]+/g, function (m, i) {
      return i && /^(de|des|du|la|le|les|en|et|sur|d|l)$/.test(m) ? m : m.charAt(0).toUpperCase() + m.slice(1);
    });
  }
  var DEP = {}, REG = {}, PAS = 48, montres = PAS;
  /* l'API rend 1000 lignes au plus : lecture par tranches */
  function tout(q, deja) { deja = deja || []; return SB.get(q + '&limit=1000&offset=' + deja.length).then(function (l) { deja = deja.concat(l); return l.length === 1000 ? tout(q, deja) : deja; }); }
  var F = $('clubs-form'), C = [], moi = null, carte = null;
  function lieux(c) { return c.stands || [{ nom: '', adresse: c.adresse, code_postal: c.code_postal, ville: c.ville }]; }
  function maps(c, s) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([s.adresse || c.nom, [s.code_postal, s.ville].filter(Boolean).join(' ')].filter(Boolean).join(', ')); }
  function km(c) {
    if (!moi || typeof c.lat !== 'number') return null;
    var r = Math.PI / 180, a = Math.pow(Math.sin((c.lat - moi[0]) * r / 2), 2) + Math.cos(c.lat * r) * Math.cos(moi[0] * r) * Math.pow(Math.sin((c.lon - moi[1]) * r / 2), 2);
    return 12742 * Math.asin(Math.sqrt(a));
  }
  function fiche(c) {
    var d = km(c), nv = ' <span class="cl-cache">(nouvel onglet)</span>', qui = '<span class="cl-cache"> : ' + esc(c.nom) + '</span>', L = lieux(c), P = c.distances.concat(c.pratiques);
    return '<li class="card cl" id="club-' + esc(c.numero_fftir) + '" tabindex="-1"><h3>' + esc(c.nom) + (c.abreviation ? ' <span class="cl-ab">' + esc(c.abreviation) + '</span>' : '') + '</h3>' +
      '<p class="cl-v"><b>' + (c.ville ? esc(ville(c.ville)) : 'Ville non renseignée') + '</b> · ' + esc(DEP[c.departement] || '') + ' (' + esc(c.departement) + ')' + (d === null ? '' : ' · à ' + (d < 1 ? 'moins de 1' : 'environ ' + Math.round(d)) + '\u00a0km' + (c.position_precise ? '' : ' (distance au centre de la ville)')) + '</p>' +
      L.filter(function (s) { return s.adresse; }).map(function (s) { return '<p>' + (s.nom ? '<b>' + esc(s.nom) + ' :</b> ' : '') + esc(s.adresse) + ', ' + esc((s.code_postal || '') + ' ' + ville(s.ville)) + '</p>'; }).join('') +
      (P.length ? '<ul class="cl-p" aria-label="Distances et disciplines">' + P.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<p>Distances et disciplines non renseignées.</p>') +
      '<p class="cl-acts">' + (/^https?:\/\//i.test(c.site || '') ? '<a class="cl-b" href="' + esc(c.site) + '" target="_blank" rel="noopener">Site du club' + qui + nv + '</a> ' : '') +
      (c.ville ? L.map(function (s) { return '<a href="' + esc(maps(c, s)) + '" target="_blank" rel="noopener">Google Maps' + (s.nom ? ' : ' + esc(s.nom) : '') + qui + nv + '</a>'; }).join(' ') + ' ' : '') +
      '<a href="https://www.fftir.org/ou-pratiquer/?club_num=' + esc(c.numero_fftir) + '" target="_blank" rel="noopener">Fiche FFTir' + qui + nv + '</a> <a href="club-modifier.html?club=' + esc(c.numero_fftir) + '">Corriger la fiche' + qui + '</a></p></li>';
  }
  function choisis() {
    var mots = cle(F.q.value).split(' ').filter(Boolean), dep = F.dep.value, lig = F.ligue.value, reg = F.region.value, dist = F.dist.value, prat = F.prat.value;
    return C.filter(function (c) {
      return (!lig || c.ligue === lig) && (!reg || REG[c.departement] === reg) && (!dep || c.departement === dep) && (!dist || c.distances.indexOf(dist) >= 0) && (!prat || c.pratiques.indexOf(prat) >= 0) && mots.every(function (m) { return c.cle.indexOf(m) >= 0; });
    }).sort(function (a, b) {
      if (moi) { var x = km(a), y = km(b); if (x !== y) return x === null ? 1 : y === null ? -1 : x - y; }
      return a.nom.localeCompare(b.nom, 'fr');
    });
  }
  function rendre() {
    var l = choisis(), vus = l.slice(0, montres), reste = l.length - vus.length, z = $('clubs-france');
    $('clubs-nb').textContent = l.length ? pl(l.length, 'club') + (moi ? ', du plus proche au plus loin' : '') + '.' : 'Aucun club ne correspond' + (F.ligue.value ? ' dans cette ligue.' : F.region.value ? ' dans cette région.' : '. Enlevez un critère.');
    z.hidden = !((F.ligue.value || F.region.value) && F.q.value && !l.length);
    $('clubs-plus').hidden = !reste; $('clubs-plus').textContent = 'Afficher plus de clubs (' + reste + ' restants)';
    zone.innerHTML = vus.map(fiche).join('');
    if (carte) carte(l);
  }
  /* départements de la ligue ou de la région choisie seulement */
  function departements() {
    var v = F.dep.value, D = {}; C.forEach(function (c) { if ((!F.ligue.value || c.ligue === F.ligue.value) && (!F.region.value || REG[c.departement] === F.region.value)) D[c.departement] = 1; });
    F.dep.innerHTML = '<option value="">Tous</option>' + Object.keys(D).sort().map(function (d) { return '<option value="' + esc(d) + '"' + (d === v ? ' selected' : '') + '>' + esc(DEP[d] || d) + ' (' + esc(d) + ')</option>'; }).join('');
  }
  function changer() { montres = PAS; rendre(); }
  function options(s, l) { l.forEach(function (v) { var o = document.createElement('option'); o.value = o.textContent = v; s.appendChild(o); }); }

  function creerCarte() {
    var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'css/leaflet-1.9.4.css'; document.head.appendChild(css);
    return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = 'js/vendor/leaflet-1.9.4.js'; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }).then(function () {
      $('carte').hidden = false;
      var L = window.L, calme = matchMedia('(prefers-reduced-motion:reduce)').matches, pins = null, ici = null, vus = [];
      var m = L.map('clubs-carte', { scrollWheelZoom: false, zoomControl: false, zoomAnimation: !calme, fadeAnimation: !calme, markerZoomAnimation: !calme }).setView([43.95, 5.6], 8);
      L.control.zoom({ position: 'bottomleft', zoomInTitle: 'Agrandir la carte', zoomOutTitle: 'Réduire la carte' }).addTo(m); m.attributionControl.setPrefix('');
      L.tileLayer('https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/png&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}', { minZoom: 5, maxZoom: 18, attribution: '© IGN – Géoplateforme' }).addTo(m);
      /* cadrage : la métropole d'abord ; l'outre-mer seulement s'il est seul dans la recherche */
      function cadrer() {
        var F1 = vus.filter(function (p) { return p[0] > 41 && p[0] < 52 && p[1] > -6 && p[1] < 10; });
        if (vus.length) m.fitBounds(L.latLngBounds(F1.length ? F1 : vus), { padding: [40, 40], maxZoom: 13, animate: false });
      }
      $('carte-tout').addEventListener('click', cadrer);
      $('clubs-carte').addEventListener('click', function (e) {
        var a = e.target.closest('a[href^="#club-"]'); if (!a) return; e.preventDefault(); montrer(a.getAttribute('href').slice(1));
      });
      var liste = [];
      /* repères regroupés quand ils se touchent ; un gros groupe s'ouvre en agrandissant la carte */
      function placer() {
        var G = {}, z = m.getZoom(), pas = z >= 13 ? .001 : 360 / (256 * Math.pow(2, z)) * 40;
        if (pins) pins.remove(); pins = L.layerGroup().addTo(m);
        liste.forEach(function (c) { var k = Math.round(c.lat / pas) + ',' + Math.round(c.lon / pas); (G[k] = G[k] || []).push(c); });
        Object.keys(G).forEach(function (k) {
          var g = G[k], n = g.length, p = [g[0].lat, g[0].lon], V = {}; g.forEach(function (c) { V[ville(c.ville)] = 1; }); V = Object.keys(V);
          if (V.length > 1) p = [0, 1].map(function (i) { return g.reduce(function (t, c) { return t + (i ? c.lon : c.lat); }, 0) / n; });
          var nom = n > 1 ? n + ' clubs ' + (V.length > 1 ? 'autour de ' : 'à ') + V[0] : g[0].nom + ', ' + V[0], gros = n > 12 && V.length > 1 && z < 13;
          var r = L.marker(p, { title: nom, alt: nom, icon: L.divIcon({ className: 'cl-pin', html: '<span aria-hidden="true"><b>' + (n > 1 ? n : '●') + '</b></span>', iconSize: [44, 44], iconAnchor: [22, 44], popupAnchor: [0, -42] }) }).addTo(pins);
          function ouvrir() { m.fitBounds(L.latLngBounds(g.map(function (c) { return [c.lat, c.lon]; })), { padding: [40, 40], maxZoom: 13 }); if (m.getZoom() === z) m.setView(p, z + 2); }
          if (gros) r.on('click', ouvrir).on('keypress', function (e) { if (e.originalEvent.key === 'Enter') ouvrir(); });
          else r.bindPopup('<p><b>' + esc(V.length > 1 ? nom : V[0]) + '</b></p><ul>' + g.map(function (c) { return '<li><a href="#club-' + esc(c.numero_fftir) + '">' + esc(c.nom) + (V.length > 1 ? ', ' + esc(ville(c.ville)) : '') + '</a></li>'; }).join('') + '</ul>', { maxWidth: 260, maxHeight: 190, autoPanPadding: [12, 12] });
        });
      }
      m.on('zoomend', placer);
      carte = function (l) {
        if (ici) ici.remove();
        liste = l.filter(function (c) { return typeof c.lat === 'number'; }); vus = liste.map(function (c) { return [c.lat, c.lon]; });
        if (moi) { ici = L.circleMarker(moi, { radius: 9, color: '#fff', weight: 3, fillColor: '#1f5591', fillOpacity: 1 }).bindTooltip('Vous êtes ici').addTo(m); vus = vus.slice(0, 5).concat([moi]); }
        cadrer(); placer();
      };
      carte(choisis());
    }).catch(function () { $('carte').hidden = true; });
  }
  function montrer(id) {
    var e = $(id);
    if (!e && C.some(function (c) { return 'club-' + c.numero_fftir === id; })) { F.dist.value = F.prat.value = F.dep.value = F.ligue.value = F.region.value = ''; departements(); F.q.value = id.slice(5); changer(); e = $(id); }
    if (!e) return false;
    [].forEach.call(zone.querySelectorAll('.vise'), function (x) { x.classList.remove('vise'); });
    e.classList.add('vise'); e.scrollIntoView({ block: 'center' }); e.focus({ preventScroll: true }); return true;
  }
  $('clubs-moi').addEventListener('click', function () {
    var b = this, t = $('clubs-geo');
    if (moi) { moi = null; b.textContent = 'Les clubs près de moi'; t.textContent = ''; rendre(); return; }
    if (!navigator.geolocation) { t.textContent = 'Votre appareil ne donne pas sa position. Cherchez par ville.'; return; }
    b.disabled = true; t.textContent = 'Recherche de votre position…';
    navigator.geolocation.getCurrentPosition(function (p) {
      b.disabled = false; moi = [p.coords.latitude, p.coords.longitude]; F.ligue.value = F.region.value = ''; departements(); montres = PAS; b.textContent = 'Revenir à l’ordre alphabétique';
      t.textContent = 'Clubs classés par distance à vol d’oiseau. Votre position reste dans votre appareil.'; rendre();
    }, function () { b.disabled = false; t.textContent = 'Position indisponible ou refusée. Cherchez plutôt par ville.'; }, { timeout: 10000, maximumAge: 300000 });
  });
  window.addEventListener('hashchange', function () { if (/^#club-\d+$/.test(location.hash)) montrer(location.hash.slice(1)); });
  F.addEventListener('submit', function (e) { e.preventDefault(); });
  F.addEventListener('input', function (e) { /* ligue ou région : l'une remplace l'autre */
    if (e.target === F.ligue || e.target === F.region) { (e.target === F.ligue ? F.region : F.ligue).value = ''; F.dep.value = ''; departements(); } changer(); });
  F.addEventListener('reset', function () { setTimeout(function () { F.ligue.value = moi ? '' : 'Provence'; departements(); changer(); }, 0); });
  $('clubs-france').addEventListener('click', function () { F.ligue.value = F.region.value = ''; F.dep.value = ''; departements(); changer(); F.q.focus(); });
  $('clubs-plus').addEventListener('click', function () { var n = zone.children.length; montres += PAS; rendre(); if (zone.children[n]) zone.children[n].focus(); });
  Promise.all([tout('clubs?select=numero_fftir,nom,abreviation,ligue,departement,ville,code_postal,adresse,stands,site,distances,pratiques,lat,lon,position_precise&order=numero_fftir'), SB.get('departements?select=code,nom,region')]).then(function (r) {
    C = r[0]; r[1].forEach(function (d) { DEP[d.code] = d.nom; REG[d.code] = d.region; }); var P = {}, G = {}, H = {};
    C.forEach(function (c) { c.distances = c.distances || []; c.pratiques = c.pratiques || []; c.pratiques.forEach(function (p) { P[p] = 1; }); c.cle = cle([c.nom, c.abreviation, c.ville, c.code_postal, DEP[c.departement], REG[c.departement], c.ligue, c.numero_fftir].concat(lieux(c).map(function (s) { return s.adresse; })).join(' ')); });
    C.forEach(function (c) { if (c.ligue) G[c.ligue] = 1; if (REG[c.departement]) H[REG[c.departement]] = 1; });
    options(F.region, Object.keys(H).sort(function (a, b) { return a.localeCompare(b, 'fr'); }));
    options(F.ligue, Object.keys(G).sort(function (a, b) { return a.localeCompare(b, 'fr'); })); F.ligue.value = 'Provence'; departements();
    options(F.prat, Object.keys(P).sort(function (a, b) { return a.localeCompare(b, 'fr'); }));
    rendre(); creerCarte(); if (/^#club-\d+$/.test(location.hash)) montrer(location.hash.slice(1));
  }).catch(function () { zone.innerHTML = '<li>La liste des clubs ne répond pas. Vérifiez le réseau et rechargez la page.</li>'; });
})();
