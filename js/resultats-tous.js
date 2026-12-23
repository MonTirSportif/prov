/* MonTirSportif – site Prov : page « Résultats » (tous les matchs d'une saison, triés par date).
   Matchs, résultats, disciplines et catégories sont lus dans la base (js/mts-ref.js) :
   un match ajouté dans la base, avec ses résultats, apparaît ici sans toucher à la page. */
(function () {
  var box = document.getElementById('tous-matchs');
  if (!box) return;
  var REF = null, M = [], OUVERTS = {};

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function norm(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function fmt(n, dec) { return dec ? n.toFixed(1).replace('.', ',') : String(Math.round(n)); }
  function aDec(g) { return g.some(function (r) { return r.total % 1 || r.series.some(function (v) { return v != null && v % 1; }); }); }
  function cap(p) { return String(p || '').toLowerCase().replace(/(^|[\s\-'])(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }); }
  function nameOf(r) { return r.nom.toUpperCase() + ' ' + cap(r.prenom); }
  function catNom(c) { return (REF.cat[c] || c) + (REF.cat[c] && REF.cat[c] !== c ? ' · ' + c : ''); }
  function pl(n, mot) { return n + ' ' + mot + (n > 1 ? 's' : ''); }
  function opt(sel, v, t) { var o = document.createElement('option'); o.value = v; o.textContent = t; sel.appendChild(o); }
  function el(id) { return document.getElementById(id); }

  /* « 6 décembre 2026 », « 26 et 27 septembre 2026 », « 31 octobre et 1er novembre 2026 », « du 7 au 15 novembre 2026 » */
  function dates(a, b) {
    var d = new Date(a + 'T12:00:00'), f = new Date((b || a) + 'T12:00:00');
    function j(x) { return x.getDate() === 1 ? '1er' : String(x.getDate()); }
    function mo(x) { return x.toLocaleDateString('fr-FR', { month: 'long' }); }
    var nb = Math.round((f - d) / 864e5), an = f.getFullYear();
    if (nb <= 0) return j(d) + ' ' + mo(d) + ' ' + d.getFullYear();
    var deb = j(d) + (d.getMonth() !== f.getMonth() ? ' ' + mo(d) : '') + (d.getFullYear() !== an ? ' ' + d.getFullYear() : '');
    return nb === 1 ? deb + ' et ' + j(f) + ' ' + mo(f) + ' ' + an : 'du ' + deb + ' au ' + j(f) + ' ' + mo(f) + ' ' + an;
  }

  function lireTout() {
    return window.MTS_SB.getTout('resultats_publics?select=nom,prenom,club,discipline,categorie,tournoi,serie_1,serie_2,serie_3,serie_4,serie_5,serie_6,serie_7,serie_8,total,ligue,place&total=not.is.null');
  }

  function preparer(lignes) {
    var par = {};
    lignes.forEach(function (x) {
      var se = [1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { var v = x['serie_' + i]; return v == null ? null : Number(v); });
      while (se.length && se[se.length - 1] == null) se.pop();
      (par[x.tournoi] = par[x.tournoi] || []).push({ disc: x.discipline, nom: x.nom || '', prenom: x.prenom || '', club: x.club || '', cat: x.categorie || 'Autre', series: se, total: Number(x.total), ligue: x.ligue || 'PRO', place: x.place || '' });
    });
    var DORD = REF.discOrdre.slice(), CORD = REF.catOrdre.slice();
    lignes.forEach(function (x) { var c = x.categorie || 'Autre'; if (DORD.indexOf(x.discipline) < 0) DORD.push(x.discipline); if (CORD.indexOf(c) < 0) CORD.push(c); });
    M = REF.matchs.filter(function (m) { return par[m.tournoi]; }).map(function (m) {
      var g = [], uniq = {}, dd = [];
      DORD.forEach(function (d) {
        CORD.forEach(function (c) {
          var l = par[m.tournoi].filter(function (r) { return r.disc === d && r.cat === c; }).sort(window.mtsTri);
          if (!l.length) return;
          /* le rang est celui du match entier : il ne change pas quand on filtre */
          l.forEach(window.mtsRanger());
          l.forEach(function (r) { r.q = norm(r.nom + ' ' + r.prenom); r.q2 = norm(r.prenom + ' ' + r.nom); uniq[r.q] = 1; });
          if (dd.indexOf(d) < 0) dd.push(d);
          g.push({ disc: d, cat: c, l: l, dec: aDec(l), nbs: l.reduce(function (n, r) { return Math.max(n, r.series.length); }, 0) });
        });
      });
      return { m: m, g: g, disc: dd, tireurs: Object.keys(uniq).length, n: par[m.tournoi].length };
    });
    return { DORD: DORD, CORD: CORD };
  }

  function tableaux(gs) {
    return gs.map(function (g) {
      var th = ''; for (var i = 1; i <= g.nbs; i++) th += '<th scope="col">S' + i + '</th>';
      return '<div class="apt-bloc"><h3 class="apt-cat">' + esc(catNom(g.cat)) + '</h3><p class="apt-arme">' + esc(REF.discLib(g.disc)) + '</p></div>' +
        '<div class="apt-table-wrap"><table class="apt"><thead><tr><th scope="col"><span class="sr-only">Rang</span></th><th scope="col">Tireur</th><th scope="col">Club</th>' + th + '<th scope="col">Total</th></tr></thead><tbody>' +
        g.l.map(function (r) {
          var nc = !(r.total > 0), s = '';
          for (var j = 0; j < g.nbs; j++) s += '<td>' + (r.series[j] == null ? '–' : fmt(r.series[j], g.dec)) + '</td>';
          return '<tr class="' + (r.rang && r.rang <= 3 && !nc ? 'podium' : '') + (r.ligue !== 'PRO' ? ' hors-lig' : '') + '"><td>' + (nc ? '–' : r.rang ? window.mtsRang(r.rang) : '<abbr title="Hors match">HM</abbr>') + '</td><td>' + esc(nameOf(r)) +
            (r.ligue !== 'PRO' ? ' <span class="lig-ext" title="Hors match : hors classement Provence">' + esc(r.ligue) + '</span>' : '') +
            '</td><td class="club">' + window.mtsClub(r.club) + '</td>' + s + '<td class="tot">' + (nc ? 'NC' : fmt(r.total, g.dec)) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }).join('');
  }

  function start(ordres) {
    var fNom = el('f-nom'), fDisc = el('f-disc'), fCat = el('f-cat'), fClub = el('f-club'), fTri = el('f-tri'), form = el('form'), bTout = el('f-tout');
    var gs = [].concat.apply([], M.map(function (x) { return x.g; })), clubs = {};
    ordres.DORD.forEach(function (d) { if (gs.some(function (g) { return g.disc === d; })) opt(fDisc, d, REF.discLib(d)); });
    ordres.CORD.forEach(function (c) { if (gs.some(function (g) { return g.cat === c; })) opt(fCat, c, catNom(c)); });
    gs.forEach(function (g) { g.l.forEach(function (r) { if (r.club) clubs[r.club] = 1; }); });
    window.mtsClubListe(Object.keys(clubs)).forEach(function (c) { opt(fClub, c.v, c.t); });

    function rendre() {
      var q = norm(fNom.value), d0 = fDisc.value, c0 = fCat.value, cl0 = fClub.value;
      var filtre = !!(q || d0 || c0 || cl0), sens = fTri.value === 'ancien' ? 1 : -1, n = 0;
      var vus = M.map(function (x) {
        var g = x.g.filter(function (g) { return (!d0 || g.disc === d0) && (!c0 || g.cat === c0); }).map(function (g) {
          var l = g.l.filter(function (r) { return (!cl0 || r.club === cl0) && (!q || r.q.indexOf(q) >= 0 || r.q2.indexOf(q) >= 0); });
          return { disc: g.disc, cat: g.cat, l: l, dec: g.dec, nbs: g.nbs };
        }).filter(function (g) { return g.l.length; });
        var k = g.reduce(function (s, g) { return s + g.l.length; }, 0); n += k;
        return { x: x, g: g, k: k };
      }).filter(function (v) { return v.k; }).sort(function (a, b) {
        var A = a.x.m, B = b.x.m;
        return sens * (A.date_debut.localeCompare(B.date_debut) || (A.date_fin || A.date_debut).localeCompare(B.date_fin || B.date_debut)) || A.titre.localeCompare(B.titre, 'fr');
      });
      box.innerHTML = '';
      vus.forEach(function (v) {
        var m = v.x.m, d = document.createElement('details'); d.className = 'rm'; d.id = 'rm-' + M.indexOf(v.x);
        var ou = [m.ville, m.organisateur].filter(Boolean).join(' · ');
        d.innerHTML = '<summary><span class="rm-date"><time datetime="' + esc(m.date_debut) + '">' + esc(dates(m.date_debut, m.date_fin)) + '</time></span>' +
          '<h2 class="rm-titre">' + esc(m.titre) + '</h2>' + (ou ? '<span class="rm-ou">' + esc(ou) + '</span>' : '') +
          '<span class="rm-nb">' + (filtre ? pl(v.k, 'résultat') + ' sur ' + v.x.n : pl(v.x.tireurs, 'tireur') + ' · ' + pl(v.x.n, 'résultat')) + '</span></summary>' +
          '<div class="rm-corps"><p class="apt-note">' + esc(v.x.disc.map(REF.discLib).join(', ')) + '</p>' +
          (m.page ? '<p><a class="rm-lien" href="' + esc(m.page) + '">Voir la page du match</a></p>' : '') + '<div class="rm-tab"></div></div>';
        function remplir() { var t = d.querySelector('.rm-tab'); if (!t.firstChild) t.innerHTML = tableaux(v.g); }
        d.open = filtre || !!OUVERTS[m.tournoi];
        if (d.open) remplir();
        d.addEventListener('toggle', function () { if (d.open) remplir(); if (!filtre) OUVERTS[m.tournoi] = d.open; libelle(); });
        box.appendChild(d);
      });
      if (!vus.length) box.innerHTML = '<p class="apt-note">Aucun résultat pour ces critères.</p>';
      el('nb').textContent = pl(vus.length, 'match') + ' · ' + pl(n, 'résultat');
      libelle();
    }
    function tous() { return Array.prototype.slice.call(box.querySelectorAll('details.rm')); }
    function libelle() { var t = tous(); bTout.hidden = !t.length; bTout.textContent = t.every(function (d) { return d.open; }) ? 'Tout refermer' : 'Tout ouvrir'; }
    bTout.addEventListener('click', function () { var t = tous(), v = !t.every(function (d) { return d.open; }); t.forEach(function (d) { d.open = v; }); });
    /* sommaire : un match par entrée, du plus récent au plus ancien ; il ouvre le match */
    function sommaire() {
      window.mtsSommaire(M.map(function (x, i) { return { m: x.m, i: i }; }).sort(function (a, b) { return b.m.date_debut.localeCompare(a.m.date_debut); }).map(function (x) { return ['rm-' + x.i, x.m.nom_court || x.m.titre]; }));
    }
    if (window.mtsSommaire) setTimeout(sommaire, 0); else addEventListener('load', function () { if (window.mtsSommaire) sommaire(); });
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('.somm a[href^="#rm-"],.sp-bar a[href^="#rm-"]'); if (!a) return;
      var d = document.getElementById(a.getAttribute('href').slice(1)); if (d) d.open = true;
    });
    form.addEventListener('input', rendre);
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    el('f-reset').addEventListener('click', function () { form.reset(); OUVERTS = {}; rendre(); });
    rendre();
  }

  Promise.all([window.mtsRef(), lireTout()]).then(function (r) { REF = r[0]; start(preparer(r[1].filter(function (x) { var m = REF.match[x.tournoi]; return m && m.saison === REF.saison.code; }))); })
    .catch(function () { box.innerHTML = '<p class="apt-note">Résultats indisponibles pour le moment.</p>'; });
})();
