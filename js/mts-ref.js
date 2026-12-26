/* MonTirSportif – site Prov : référentiels lus dans la base (disciplines et catégories).
   window.mtsRef() renvoie une promesse { disc: {code: {nom, libelle, description}}, discOrdre: [codes],
   cat: {code: libellé}, catOrdre: [codes], matchs: [ … ], match: {tournoi: { … }},
   saisons: [ … ], saison: { la saison affichée }, matchsSaison: [ ses matchs ] }.
   disc[code].libelle = « nom (code) », par ex. « Carabine 10 m (104) ».
   Rien n'est écrit en dur : la base fait foi. */
(function () {
  var KEY = 'sb_publishable_K7MWp9iGclMyA-8Yn6VYOg_p5vDq3f7';
  var BASE = 'https://jxubyokjdhvrdthnpaze.supabase.co/rest/v1/';
  function get(q) { return fetch(BASE + q, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  /* La base renvoie au plus 1000 lignes par lecture : getTout lit page par page jusqu'au bout.
     Tri sur toutes les colonnes demandées, pour ne sauter ni répéter aucune ligne entre deux pages. */
  var PAS = 1000;
  function getTout(q) {
    var ordre = '&order=' + /[?&]select=([^&]+)/.exec(q)[1];
    function suite(debut, acc) {
      return get(q + ordre + '&limit=' + PAS + '&offset=' + debut).then(function (l) {
        acc = acc.concat(l);
        return l.length < PAS ? acc : suite(debut + PAS, acc);
      });
    }
    return suite(0, []);
  }
  var P = null;
  window.MTS_SB = { KEY: KEY, BASE: BASE, get: get, getTout: getTout };
  /* repère d'un match dans une adresse : calendrier.html#m-… et affiche.html?a=m-… */
  window.mtsAncre = function (m) { return 'm-' + m.date_debut + '-' + String(m.tournoi || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); };
  window.mtsRef = function () {
    if (P) return P;
    P = Promise.all([
      get('disciplines?select=code,nom,description&order=code'),
      get('categories?select=code,libelle,sexe,naissance_min,naissance_max'),
      get('matchs?select=*&order=date_debut'),
      get('saisons?select=code,nom,courante,finale_matchs_min,finale_places,scores_retenus&order=ordre'),
      get('clubs?select=nom,abreviation&abreviation=not.is.null').catch(function () { return []; })  /* sans elles, le nom complet s'affiche */
    ]).then(function (r) {
      /* saison affichée : celle de l'adresse (?saison=code), sinon la saison courante de la base */
      var sais = r[3], voulue = (/[?&]saison=([^&#]+)/.exec(location.search) || [])[1];
      voulue = voulue && decodeURIComponent(voulue);
      var S = sais.filter(function (s) { return s.code === voulue; })[0] || sais.filter(function (s) { return s.courante; })[0] || sais[0];
      var disc = {}, discOrdre = [];
      /* disciplines dans l'ordre de leur code (100, 102, 103, 104, 171…) */
      r[0].sort(function (a, b) { return a.code.localeCompare(b.code); })
        .forEach(function (d) { disc[d.code] = { nom: d.nom, libelle: d.nom + ' (' + d.code + ')', description: d.description }; discOrdre.push(d.code); });
      /* des plus jeunes aux plus âgés, filles d'abord, para-tir à la fin */
      var cat = {}, catOrdre = [];
      r[1].sort(function (a, b) {
        var ka = a.naissance_min || (a.naissance_max ? '0000' : ''), kb = b.naissance_min || (b.naissance_max ? '0000' : '');
        return kb.localeCompare(ka) || (a.sexe === 'feminin' ? 0 : 1) - (b.sexe === 'feminin' ? 0 : 1) || a.code.localeCompare(b.code);
      }).forEach(function (c) { cat[c.code] = c.libelle; catOrdre.push(c.code); });
      r[4].forEach(function (c) { if (c.abreviation) AB[cleClub(c.nom)] = c.abreviation; });
      var match = {};
      r[2].forEach(function (m) { match[m.tournoi] = m; });
      return { disc: disc, discOrdre: discOrdre, cat: cat, catOrdre: catOrdre, matchs: r[2], match: match,
        saisons: sais, saison: S, matchsSaison: r[2].filter(function (m) { return m.saison === S.code; }),
        discLib: function (c) { return (disc[c] && disc[c].libelle) || c; } };
    });
    return P;
  };

  /* Rang : pastille or, argent ou bronze pour les 3 premiers, chiffre simple ensuite (styles .pod de css/prov.css) */
  /* rangs d'un tableau déjà trié : même total, même rang ; une autre ligue est hors match (rang 0) et ne décale personne */
  /* ordre d'un tableau : total, puis place officielle (elle départage les ex æquo), hors match en dernier */
  function plNum(r) { return /^\d+$/.test(r.place || '') ? +r.place : 9999; }
  window.mtsTri = function (a, b) { return b.total - a.total || plNum(a) - plNum(b); };
  window.mtsRanger = function () {
    var n = 0, av = null;
    return function (r) {
      if (r.place) { r.rang = plNum(r) === 9999 ? 0 : plNum(r); return; }  /* place du palmarès officiel ; « HM » : rang 0 */
      if (r.ligue !== 'PRO') { r.rang = 0; return; }
      n++; r.rang = av && av.total === r.total ? av.rang : n; av = r;
    };
  };
  window.mtsRang = function (n) { return n >= 1 && n <= 3 ? '<span class="pod pod-' + n + '">' + n + '</span>' : String(n); };

  /* Podium dessiné au-dessus d'un classement (styles .pdm de css/prov.css).
     mtsPodium([{ rang, l1: nom, l2: prénom, club: nom du club }]) : lignes dans l'ordre du classement ; seuls les rangs 1 à 3 sont dessinés.
     Sur la marche : le rang et le nom complet du club, jamais le score. Podium des clubs : sans l1.
     Ex æquo : tous les noms au-dessus de la même marche, chacun avec l'abréviation de son club. */
  window.mtsPodium = function (l) {
    var M = [1, 2, 3].map(function (n) { return l.filter(function (x) { return x.rang === n; }); });
    if (!M[0].length) return '';
    var dit = [];
    var h = M.map(function (g, i) {
      if (!g.length) return '';
      var n = i + 1, ex = g.length > 1;
      dit.push((n === 1 ? '1er' : n + 'e') + (ex ? ' ex æquo' : '') + ' : ' + g.map(function (x) { return [x.l1, x.l2, x.club && (x.l1 ? '(' + x.club + ')' : x.club)].filter(Boolean).join(' '); }).join(', '));
      return '<div class="pdm-' + n + '"><div class="pdm-qui">' + g.map(function (x) {
        if (!x.l1) return ex ? '<b class="pdm-club">' + window.mtsClub(x.club) + '</b>' : '';
        return '<b>' + escH(x.l1) + '</b><span>' + escH(x.l2 || '') + (ex && x.club ? ' <small>' + window.mtsClub(x.club) + '</small>' : '') + '</span>';
      }).join('') + '</div><div class="pdm-m"><i>' + n + '</i><em>' + (ex ? 'ex æquo' : escH(g[0].club || '')) + '</em></div></div>';
    }).join('');
    return '<div class="pdm" role="img" aria-label="' + escH('Podium. ' + dit.join(' ; ')) + '">' + h + '</div>';
  };

  /* Clubs : abréviation lue dans la base (table clubs). mtsClubAb(nom) : « CTP » ;
     mtsClub(nom) : la même pour un tableau, le nom complet s'affiche en la touchant ;
     mtsClubListe(noms) : [{v: nom, t: « CTP – CLUB DE TIR DE PERTUIS »}] pour les listes de choix, dans l'ordre des abréviations. */
  var AB = {};
  function cleClub(n) { return String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function escH(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  window.mtsClubAb = function (nom) { return AB[cleClub(nom)] || nom || ''; };
  window.mtsClub = function (nom) { var a = AB[cleClub(nom)]; return a ? '<abbr class="club-ab" title="' + escH(nom) + '">' + escH(a) + '</abbr>' : escH(nom); };
  window.mtsClubListe = function (noms) {
    return noms.map(function (n) { var a = AB[cleClub(n)]; return { v: n, t: a ? a + ' – ' + n : n }; }).sort(function (x, y) { return x.t.localeCompare(y.t, 'fr'); });
  };
  document.addEventListener('click', function (e) {
    var b = document.getElementById('club-bulle'), a = e.target.closest && e.target.closest('abbr.club-ab');
    if (b) { var meme = b._de === a; b.remove(); if (meme) return; }
    if (!a) return;
    b = document.createElement('div'); b.id = 'club-bulle'; b.setAttribute('role', 'status'); b.textContent = a.title; b._de = a;
    document.body.appendChild(b);
    var r = a.getBoundingClientRect();
    b.style.left = Math.max(8, Math.min(r.left, document.documentElement.clientWidth - b.offsetWidth - 8)) + 'px';
    b.style.top = (r.bottom + 6 + b.offsetHeight > window.innerHeight ? r.top - b.offsetHeight - 6 : r.bottom + 6) + 'px';
  });
  window.addEventListener('scroll', function () { var b = document.getElementById('club-bulle'); if (b) b.remove(); }, { passive: true, capture: true });

  /* Textes des pages : <span data-disc-liste> (toutes les disciplines de la saison affichée) et
     <span data-disc-tournoi="nom du tournoi"> (celles d'un match) sont remplis depuis la base. */
  function liste(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1]; }
  function remplir() {
    var els = document.querySelectorAll('[data-disc-liste],[data-disc-tournoi]');
    if (!els.length) return;
    window.mtsRef().then(function (R) {
      Array.prototype.forEach.call(els, function (el) {
        var codes = el.hasAttribute('data-disc-tournoi')
          ? ((R.match[el.getAttribute('data-disc-tournoi')] || {}).disciplines || []).slice().sort(function (x, y) { return String(x).localeCompare(String(y)); })
          : R.discOrdre.filter(function (d) { return R.matchsSaison.some(function (m) { return (m.disciplines || []).indexOf(d) >= 0; }); });
        if (codes.length) el.textContent = liste(codes.map(R.discLib));
      });
    }, function () {});
  }
  /* Pages à saisons (Résultats, Classements) : <nav data-saisons> reçoit le choix de la saison,
     [data-saison-nom] le nom de la saison. Une saison sans match affiche un message à la place des tableaux. */
  function saisons() {
    /* titres : la distance de la saison affichée (« 10 m »), prise dans son nom */
    var dist = document.querySelectorAll('[data-distance]');
    if (dist.length) window.mtsRef().then(function (R) {
      var d = /\d+(?:\/\d+)? m\b/.exec(R.saison.nom);
      if (d) Array.prototype.forEach.call(dist, function (e) { e.textContent = d[0].replace(' ', '\u00a0'); });
    }, function () {});
    var nav = document.querySelector('[data-saisons]');
    if (!nav) return;
    window.mtsRef().then(function (R) {
      var S = R.saison, main = document.querySelector('main');
      Array.prototype.forEach.call(document.querySelectorAll('[data-saison-nom]'), function (e) { e.textContent = S.nom; });
      document.title = document.title.replace(' – ', ' – ' + S.nom + ' – ');
      /* titre des PDF : avec la saison */
      Array.prototype.forEach.call(document.querySelectorAll('form.apt-recherche'), function (f) {
        f.setAttribute('data-pdf-titre', (f.getAttribute('data-pdf-titre') || document.querySelector('h1').textContent) + ' – ' + S.nom);
      });
      nav.innerHTML = '';
      R.saisons.forEach(function (s) {
        var a = document.createElement('a'), n = R.matchs.filter(function (m) { return m.saison === s.code; }).length;
        a.href = location.pathname.split('/').pop() + '?saison=' + encodeURIComponent(s.code);
        a.textContent = s.nom + (n ? '' : ' (à venir)');
        if (s === S) a.setAttribute('aria-current', 'page');
        nav.appendChild(a);
      });
      nav.hidden = R.saisons.length < 2;
      if (!R.matchsSaison.length) {
        main.classList.add('saison-vide');
        var p = document.createElement('p'); p.className = 'saison-msg'; p.setAttribute('role', 'status');
        p.textContent = 'La ' + S.nom.charAt(0).toLowerCase() + S.nom.slice(1) + ' n’a pas encore de match. Les résultats et les classements apparaîtront ici dès le premier match.';
        nav.parentNode.insertBefore(p, nav.nextSibling);
      }
    }, function () {});
  }
  /* Classements provisoires : <section data-provisoire> reçoit la mention tant qu'un match qualificatif de la saison
     (matchs.qualificatif) reste à disputer ou attend ses résultats (matchs.page vide). Elle disparaît toute seule ensuite. */
  function provisoire() {
    var z = document.querySelectorAll('[data-provisoire]');
    if (!z.length) return;
    window.mtsRef().then(function (R) {
      var n = new Date(), auj = n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2);
      function fin(m) { return m.date_fin || m.date_debut; }
      var r = R.matchsSaison.filter(function (m) { return m.qualificatif && !m.annule && (fin(m) >= auj || !m.page); }).sort(function (a, b) { return fin(a) < fin(b) ? -1 : 1; });
      if (!r.length) return;
      var m = r[r.length - 1], d = new Date(fin(m) + 'T12:00:00'), le = (d.getDate() === 1 ? '1er' : d.getDate()) + ' ' + d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
      var t = fin(m) >= auj ? 'Classement provisoire jusqu’au ' + le + '. Dernier match qualificatif : ' + m.titre + (m.ville ? ', à ' + m.ville : '') + '.'
        : 'Classement provisoire, en attente des résultats du dernier match qualificatif : ' + m.titre + (m.ville ? ', à ' + m.ville : '') + '.';
      window.mtsProvisoire = t;
      Array.prototype.forEach.call(z, function (s) {
        var h = s.querySelector('h2'); if (!h) return;
        h.insertAdjacentHTML('beforeend', ' <span class="prov-badge">provisoire</span>');
        var p = document.createElement('p'); p.className = 'prov-note'; p.textContent = t;
        h.parentNode.insertBefore(p, h.nextSibling);
      });
    }, function () {});
  }
  function pret() { remplir(); saisons(); provisoire(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pret); else pret();
})();
