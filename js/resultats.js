/* MonTirSportif – site Prov : page de résultats d'un match.
   Le nom du match est donné par la page : <div id="tables" data-tournoi="…">.
   Résultats, disciplines et catégories sont lus dans la base (js/mts-ref.js). */
(function () {
  var box = document.getElementById('tables');
  if (!box) return;
  var TOURNOI = box.getAttribute('data-tournoi');
  var REF = null, ROWS = [];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(n, dec) { return dec === false ? String(Math.round(n)) : n.toFixed(1).replace('.', ','); }
  /* décimale affichée seulement si le tableau en contient (carabine) */
  function aDec(g) { return g.some(function (r) { return r.total % 1 || r.series.some(function (v) { return v != null && v % 1; }); }); }
  function cap(p) { return String(p || '').toLowerCase().replace(/(^|[\s\-'])(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }); }  /* Jean Philippe, Pascal-André */
  function nameOf(r) { return r.nom.toUpperCase() + ' ' + cap(r.prenom); }
  function norm(t) { return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function discNom(c) { return REF.discLib(c); }  /* « Carabine 10 m (104) » */
  function catNom(c) { return REF.cat[c] || c; }

  function start() {
    /* ordres : ceux de la base, puis ce qui n'y figure pas encore */
    var DORD = REF.discOrdre.slice(), CORD = REF.catOrdre.slice();
    ROWS.forEach(function (r) { if (DORD.indexOf(r.disc) < 0) DORD.push(r.disc); if (CORD.indexOf(r.cat) < 0) CORD.push(r.cat); });

    /* chiffres clés : total, puis par discipline présente */
    var present = DORD.filter(function (d) { return ROWS.some(function (r) { return r.disc === d; }); });
    var uniq = {}; ROWS.forEach(function (r) { uniq[norm(r.nom + ' ' + r.prenom)] = 1; });
    var nt = Object.keys(uniq).length;
    var k = '<div class="apt-kpi"><b>' + nt + '</b><span>tireur' + (nt > 1 ? 's' : '') + (nt !== ROWS.length ? ' · ' + ROWS.length + ' résultats' : '') + '</span></div>';
    present.forEach(function (d, i) {
      var g = ROWS.filter(function (r) { return r.disc === d; });
      var best = g.filter(function (r) { return r.ligue === 'PRO'; }).reduce(function (b, r) { return !b || r.total > b.total ? r : b; }, null);
      k += '<div class="apt-kpi' + (i % 2 ? '' : ' j') + '"><b>' + g.length + '</b><span>en ' + esc(discNom(d).toLowerCase()) + '</span></div>';
      if (best) k += '<div class="apt-kpi' + (i % 2 ? '' : ' j') + '"><b>' + fmt(best.total, aDec(g)) + '</b><span>meilleur score ' + esc(discNom(d).toLowerCase()) + ' · ' + esc(nameOf(best)) + '</span></div>';
    });
    var kp = document.getElementById('kpis'); if (kp) kp.innerHTML = k;

    /* filtres */
    var fDisc = document.getElementById('f-disc'), fCat = document.getElementById('f-cat'), fClub = document.getElementById('f-club'), fNom = document.getElementById('f-nom');
    present.forEach(function (d) { var o = document.createElement('option'); o.value = d; o.textContent = discNom(d); fDisc.appendChild(o); });
    CORD.forEach(function (c) {
      if (!ROWS.some(function (r) { return r.cat === c; })) return;
      var o = document.createElement('option'); o.value = c; o.textContent = catNom(c) + (catNom(c) !== c ? ' · ' + c : ''); fCat.appendChild(o);
    });
    window.mtsClubListe(ROWS.map(function (r) { return r.club; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; }))
      .forEach(function (c) { var o = document.createElement('option'); o.value = c.v; o.textContent = c.t; fClub.appendChild(o); });

    /* rang dans le match entier (discipline et catégorie) : il ne change pas quand on filtre */
    present.forEach(function (d) { CORD.forEach(function (c) {
      ROWS.filter(function (r) { return r.disc === d && r.cat === c; }).sort(window.mtsTri).forEach(window.mtsRanger());
    }); });

    /* podium au-dessus de chaque tableau, si la page le demande (<div id="tables" data-podium>) ; pas pendant une recherche par nom ou par club */
    function podium(g) {
      if (!box.hasAttribute('data-podium') || fClub.value !== 'Tous' || fNom.value.trim()) return '';
      return window.mtsPodium(g.filter(function (r) { return r.total > 0; }).map(function (r) { return { rang: r.rang, l1: r.nom.toUpperCase(), l2: cap(r.prenom), club: r.club }; }));
    }
    function tables() {
      var d0 = fDisc.value, c0 = fCat.value, cl0 = fClub.value, q = fNom.value.trim();
      var out = '', n = 0, vu = {};
      /* discipline par discipline (ordre des codes), puis catégorie par catégorie */
      present.forEach(function (d) {
        if (d0 !== 'Tous' && d !== d0) return;
        CORD.forEach(function (cat) {
          if (c0 !== 'Toutes' && cat !== c0) return;
          var group = ROWS.filter(function (r) {
            return r.cat === cat && r.disc === d && (cl0 === 'Tous' || r.club === cl0) && (!q || norm(r.nom + ' ' + r.prenom).indexOf(norm(q)) >= 0);
          }).sort(window.mtsTri);
          if (!group.length) return;
          n += group.length;
          var dec = aDec(group);
          var nbs = group.reduce(function (m, r) { return Math.max(m, r.series.length); }, 0);
          var th = ''; for (var i = 1; i <= nbs; i++) th += '<th>S' + i + '</th>';
          out += '<div class="apt-bloc"' + (vu[d] ? '' : ' id="d-' + esc(d) + '"') + '><h3 class="apt-cat">' + esc(catNom(cat)) + (catNom(cat) !== cat ? ' · ' + esc(cat) : '') + '</h3><h4 class="apt-arme">' + esc(discNom(d)) + '</h4></div>' + podium(group) +
            '<div class="apt-table-wrap"><table class="apt"><thead><tr><th><span class="sr-only">Rang</span></th><th>Tireur</th><th>Club</th>' + th + '<th>Total</th></tr></thead><tbody>';
          vu[d] = 1;
          group.forEach(function (r) {
            var s = ''; for (var j = 0; j < nbs; j++) { var v = r.series[j]; s += '<td>' + (v == null ? '–' : fmt(v, dec)) + '</td>'; }
            var nc = !(r.total > 0);  /* 0 point : non classé */
            var lg = r.ligue !== 'PRO' ? ' <span class="lig-ext" title="Hors match : hors classement Provence">' + esc(r.ligue) + '</span>' : '';
            out += '<tr class="' + (r.rang && r.rang <= 3 && !nc ? 'podium' : '') + (r.ligue !== 'PRO' ? ' hors-lig' : '') + '"><td>' + (nc ? '–' : r.rang ? window.mtsRang(r.rang) : '<abbr title="Hors match">HM</abbr>') + '</td><td>' + esc(nameOf(r)) + lg + '</td><td class="club">' + window.mtsClub(r.club) + '</td>' + s + '<td class="tot">' + (nc ? 'NC' : fmt(r.total, dec)) + '</td></tr>';
          });
          out += '</tbody></table></div>';
        });
      });
      box.innerHTML = out || '<p class="apt-note">Aucun résultat pour ces critères.</p>';
      document.getElementById('nb').textContent = n + (n > 1 ? ' résultats affichés' : ' résultat affiché');
    }
    var form = document.getElementById('form');
    /* sommaire : une entrée par discipline du match */
    if (window.mtsSommaire || document.querySelector('nav.somm[data-auto]')) quandPret(function () { if (present.length > 1) window.mtsSommaire(present.map(function (d) { return ['d-' + d, discNom(d)]; }), true); else window.mtsSommaire([], true); });
    form.addEventListener('input', tables);
    form.addEventListener('change', tables);
    form.addEventListener('submit', function (e) { e.preventDefault(); tables(); });
    document.getElementById('f-reset').addEventListener('click', function () { form.reset(); tables(); });
    tables();
  }

  function quandPret(f) { if (window.mtsSommaire) setTimeout(f, 0); else addEventListener('load', function () { if (window.mtsSommaire) f(); }); }

  /* logo et site du club organisateur : table clubs, par le numéro FFTir du match (matchs.club_numero) */
  function clubOrganisateur(m) {
    var hero = document.querySelector('.apt-hero'); if (!hero) return;
    var z = hero.querySelector('.apt-club');
    function rien() { if (z) z.remove(); }
    if (!m || !m.club_numero) return rien();
    window.MTS_SB.get('clubs?select=nom,abreviation,site,logo&numero_fftir=eq.' + encodeURIComponent(m.club_numero)).then(function (l) {
      var c = l[0]; if (!c || !c.logo) return rien();
      var nom = (m.organisateur || c.nom).replace(/\s*\([^)]*\)\s*$/, ''), court = nom.length > 26 && c.abreviation ? c.abreviation : nom, lien = /^https?:\/\//.test(c.site || '');
      if (!z) { z = document.createElement('span'); z.className = 'apt-club'; hero.insertBefore(z, hero.firstChild); }
      var img = '<img src="' + esc(c.logo) + '" alt="' + esc(nom) + '">';
      z.innerHTML = lien ? '<a href="' + esc(c.site) + '" target="_blank" rel="noopener">' + img + '<span class="apt-ext" aria-hidden="true">↗ ' + esc(court) + '</span><span class="sr-only"> (site externe, nouvel onglet)</span></a>' : img;
    }).catch(rien);
  }
  window.mtsRef().then(function (R) { clubOrganisateur(R.match[TOURNOI]); }).catch(function () {});

  Promise.all([
    window.mtsRef(),
    window.MTS_SB.get('resultats_publics?select=nom,prenom,club,discipline,categorie,serie_1,serie_2,serie_3,serie_4,serie_5,serie_6,serie_7,serie_8,total,ligue,place&tournoi=eq.' + encodeURIComponent(TOURNOI))
  ]).then(function (r) {
    REF = r[0];
    ROWS = r[1].filter(function (x) { return x.total != null; }).map(function (x) {
      var se = [x.serie_1, x.serie_2, x.serie_3, x.serie_4, x.serie_5, x.serie_6, x.serie_7, x.serie_8].map(function (v) { return v == null ? null : Number(v); });
      while (se.length && se[se.length - 1] == null) se.pop();
      return { disc: x.discipline, nom: x.nom || '', prenom: x.prenom || '', club: x.club || '', cat: x.categorie || 'Autre', series: se, total: Number(x.total), ligue: x.ligue || 'PRO', place: x.place || '' };
    });
    start();
  }).catch(function () { box.innerHTML = '<p class="apt-note">Résultats indisponibles pour le moment.</p>'; });
})();
