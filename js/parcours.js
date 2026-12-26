/* MonTirSportif – site Prov : page « Mon parcours ».
   Pour un tireur : ses matchs, les scores retenus, son rang et ce qui manque pour être classé.
   Mêmes règles que js/classement.js, toutes lues dans la base (saisons, classement_regles, finale_groupes, matchs) :
   si l'un des deux fichiers change de méthode de calcul, changer l'autre. */
(function () {
  var box = document.getElementById('parcours'), champ = document.getElementById('p-nom'), liste = document.getElementById('p-liste');
  if (!box || !champ) return;
  var CLE = 'mts-prov-parcours';
  var R = null, L = [], TIREURS = [], TOURNOIS = [], REGLES = [], GROUPES = [];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function norm(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\s\-']+/g, ' ').trim(); }
  function cleT(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }  /* même clé que le classement */
  function cap(p) { return String(p || '').toLowerCase().replace(/(^|[\s\-'])(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }); }
  function fmt(n) { n = Math.round(n * 10) / 10; return n % 1 ? n.toFixed(1).replace('.', ',') : String(n); }
  function pl(n, un, des) { return n + ' ' + (n > 1 ? des : un); }
  function ord(n) { return n === 1 ? '1<sup>er</sup>' : n + '<sup>e</sup>'; }
  function jour(d) { var x = new Date(d + 'T12:00:00'); return (x.getDate() === 1 ? '1er' : x.getDate()) + ' ' + x.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }); }
  function auj() { var n = new Date(); return n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2); }
  function memo(v) { try { if (v === undefined) return localStorage.getItem(CLE); if (v === null) localStorage.removeItem(CLE); else localStorage.setItem(CLE, v); } catch (e) {} return null; }

  function regle(d) { var e = REGLES.filter(function (x) { return x.discipline === d; })[0]; return e ? { min: e.matchs_min, ret: e.scores_retenus } : { min: R.saison.finale_matchs_min, ret: R.saison.scores_retenus }; }
  function match(x) { return R.match[x] || { tournoi: x, titre: x }; }
  function qualif(x) { return match(x).qualificatif !== false; }
  function court(x) { return match(x).nom_court || match(x).titre; }
  function enFinale(d) { return !GROUPES.length || GROUPES.some(function (g) { return g.discipline === d; }); }
  function places(d, c) { var g = GROUPES.filter(function (g) { return g.discipline === d && g.categories.indexOf(c) >= 0; })[0]; return (g && g.places) || R.saison.finale_places; }

  function calculer(rows) {
    var G = {};
    rows.forEach(function (r) {
      var k = r.disc + '|' + r.cat + '|' + cleT(r.nom + ' ' + r.prenom);
      var t = G[k] || (G[k] = { qui: cleT(r.nom + ' ' + r.prenom), disc: r.disc, cat: r.cat, nom: r.nom, prenom: r.prenom, club: r.club, sc: {} });
      if (t.sc[r.tournoi] == null || r.total > t.sc[r.tournoi]) t.sc[r.tournoi] = r.total;
      if (r.club) t.club = r.club;
    });
    L = Object.keys(G).map(function (k) {
      var t = G[k], xs = Object.keys(t.sc), g = regle(t.disc);
      t.n = xs.filter(qualif).length;
      t.qual = !(g.min > 0) || t.n >= g.min;
      var ret = xs.sort(function (a, b) { return t.sc[b] - t.sc[a] || qualif(b) - qualif(a); });
      if (g.ret > 0) ret = ret.slice(0, g.ret);
      t.ret = ret; t.best = t.sc[ret[0]];
      t.tot = Math.round(ret.reduce(function (s, x) { return s + t.sc[x]; }, 0) * 10) / 10;
      return t;
    });
    /* rangs : par discipline et catégorie, seulement les tireurs qualifiés */
    var T = {};
    L.forEach(function (t) { if (t.n > 0) (T[t.disc + '|' + t.cat] = T[t.disc + '|' + t.cat] || []).push(t); });
    Object.keys(T).forEach(function (k) {
      var q = T[k].filter(function (t) { return t.qual; }).sort(function (a, b) { return b.tot - a.tot || b.best - a.best || a.nom.localeCompare(b.nom, 'fr'); });
      var rang = 0, av = null;
      q.forEach(function (t, i) {
        var c = t.tot + '|' + t.best;
        if (c !== av) { rang = i + 1; av = c; }
        t.rang = rang; t.pos = i + 1; t.sur = q.length;
        t.devant = q.filter(function (x) { return x.rang < t.rang; }).pop();  /* le dernier avant lui */
      });
    });
    var vus = {};
    L.forEach(function (t) { var v = vus[t.qui] || (vus[t.qui] = { qui: t.qui, nom: t.nom, prenom: t.prenom, club: t.club, l: [] }); v.l.push(t); });
    TIREURS = Object.keys(vus).map(function (k) { return vus[k]; }).sort(function (a, b) { return (a.nom + ' ' + a.prenom).localeCompare(b.nom + ' ' + b.prenom, 'fr'); });
  }

  /* matchs qualificatifs de la saison encore à disputer dans cette discipline */
  function aVenir(t) {
    var a = auj();
    return R.matchsSaison.filter(function (m) {
      return m.classement !== false && m.qualificatif !== false && !m.annule && (m.date_fin || m.date_debut) >= a &&
        (m.disciplines || []).indexOf(t.disc) >= 0 && t.sc[m.tournoi] == null;
    });
  }

  function carte(t) {
    var g = regle(t.disc), v = aVenir(t), h = '', i;
    var manque = Math.max(0, (g.min || 0) - t.n), libreRet = g.ret > 0 ? Math.max(0, g.ret - t.ret.length) : 0;
    h += '<article class="pc-carte"><h3>' + esc(R.discLib(t.disc)) + '</h3><p class="pc-cat">' + esc(R.cat[t.cat] || t.cat) + (t.club ? ' · ' + window.mtsClub(t.club) : '') + '</p>';
    /* situation */
    h += '<div class="pc-etat' + (t.qual ? ' ok' : '') + '">';
    if (t.qual) h += '<p class="pc-grand">' + ord(t.rang) + ' <small>sur ' + pl(t.sur, 'tireur classé', 'tireurs classés') + '</small></p>';
    else h += '<p class="pc-grand">Non qualifié <small>pour l’instant</small></p>';
    h += '<p>Total : <b>' + fmt(t.tot) + '</b>, avec ' + pl(t.ret.length, 'score', 'scores') + (g.ret > 0 ? ' sur ' + g.ret : '') + '.</p></div>';
    if (g.min > 0) {
      h += '<p class="pc-quota"><b>' + pl(t.n, 'match qualificatif', 'matchs qualificatifs') + '</b> sur les ' + g.min + ' nécessaires</p><div class="pc-jauge" aria-hidden="true">';
      for (i = 0; i < g.min; i++) h += '<i' + (i < t.n ? ' class="on"' : '') + '></i>';
      h += '</div>';
    }
    /* ce qui manque */
    var p = [];
    if (manque) {
      p.push('Il manque <b>' + pl(manque, 'match qualificatif', 'matchs qualificatifs') + '</b> pour être classé.');
      if (v.length < manque) p.push(v.length ? 'Le calendrier n’en annonce plus que ' + v.length + ' dans cette discipline. Sans nouveau match, la qualification n’est plus possible cette saison.' : 'Le calendrier n’annonce plus de match qualificatif dans cette discipline. Sans nouveau match, la qualification n’est plus possible cette saison.');
    } else if (t.devant) {
      var e = Math.round((t.devant.tot - t.tot) * 10) / 10;
      p.push(e > 0 ? 'Écart avec la ' + ord(t.devant.rang).replace('er<', 're<') + ' place : <b>' + fmt(e) + ' point' + (e >= 2 ? 's' : '') + '</b>.' : 'Même total que la ' + ord(t.devant.rang).replace('er<', 're<') + ' place : le meilleur score départage.');
    }
    if (libreRet && !manque) p.push('Encore ' + pl(libreRet, 'score', 'scores') + ' à ajouter au total.');
    if (g.ret > 0 && !libreRet && v.length) p.push('Pour augmenter le total, il faut dépasser <b>' + fmt(t.sc[t.ret[t.ret.length - 1]]) + '</b>, le plus petit score retenu.');
    if (t.qual && g.min > 0 && enFinale(t.disc) && places(t.disc, t.cat) > 0) {
      var n = places(t.disc, t.cat);
      p.push(t.pos <= n ? '<b>Finale</b> : à ce jour, dans les ' + n + ' premiers de la catégorie.' : '<b>Finale</b> : à ce jour, hors des ' + n + ' premiers. Un désistement peut libérer une place.');
    }
    if (p.length) h += '<ul class="pc-points"><li>' + p.join('</li><li>') + '</li></ul>';
    if (v.length) h += '<p class="pc-suite"><b>' + (v.length > 1 ? 'Prochains matchs qualificatifs' : 'Prochain match qualificatif') + '</b></p><ul class="pc-points">' + v.map(function (m) {
      return '<li>' + esc(m.titre) + (m.ville ? ', à ' + esc(m.ville) : '') + ' : ' + jour(m.date_debut) + (m.inscription ? ' (<a href="calendrier.html">inscription</a>)' : '') + '</li>';
    }).join('') + '</ul>';
    /* matchs disputés, dans l'ordre des dates */
    var xs = Object.keys(t.sc).sort(function (a, b) { return String(match(a).date_debut || '9').localeCompare(String(match(b).date_debut || '9')); });
    h += '<table class="pc-t"><caption>Matchs disputés</caption><thead><tr><th scope="col">Match</th><th scope="col">Score</th><th scope="col">Total</th></tr></thead><tbody>' + xs.map(function (x) {
      var m = match(x), ok = t.ret.indexOf(x) >= 0;
      return '<tr><td>' + (m.page ? '<a href="' + esc(m.page) + '">' + esc(court(x)) + '</a>' : esc(court(x))) + (m.date_debut ? '<small>' + jour(m.date_debut) + (qualif(x) ? '' : ' · bonus, hors quota') + '</small>' : '') + '</td><td class="pc-n">' + (ok ? '<b>' + fmt(t.sc[x]) + '</b>' : '<s>' + fmt(t.sc[x]) + '</s>') + '</td><td>' + (ok ? 'Retenu' : 'Non retenu') + '</td></tr>';
    }).join('') + '</tbody></table></article>';
    return h;
  }

  function montrer(qui) {
    var t = TIREURS.filter(function (x) { return x.qui === qui; })[0];
    if (!t) return false;
    liste.innerHTML = '';
    champ.value = '';
    var garde = memo() === t.qui;
    var l = t.l.slice().sort(function (a, b) { return b.n - a.n || String(a.disc).localeCompare(String(b.disc)); });
    var cats = l.some(function (a) { return l.some(function (b) { return a.disc === b.disc && a.cat !== b.cat; }); });
    box.innerHTML = '<h2 id="pc-titre" tabindex="-1">' + esc(cap(t.prenom)) + ' ' + esc(t.nom.toUpperCase()) + '</h2>' +
      '<p class="pc-garde"><button type="button" class="apt-btn-sec" id="pc-garder" aria-pressed="' + garde + '">' + (garde ? '✓ Retenu sur cet appareil (oublier)' : 'Retenir ce tireur sur cet appareil') + '</button></p>' +
      (cats ? '<p class="apt-note">Des résultats existent dans deux catégories : chacune a son propre classement.</p>' : '') +
      '<div class="pc-grille">' + l.map(carte).join('') + '</div>';
    document.getElementById('pc-garder').addEventListener('click', function () {
      var on = memo() !== t.qui; memo(on ? t.qui : null);
      on = memo() === t.qui;
      this.setAttribute('aria-pressed', on ? 'true' : 'false');
      this.textContent = on ? '✓ Retenu sur cet appareil (oublier)' : 'Retenir ce tireur sur cet appareil';
    });
    return true;
  }

  function chercher() {
    var q = norm(champ.value);
    if (q.length < 2) { liste.innerHTML = q ? '<p class="apt-note">Tapez au moins deux lettres.</p>' : ''; return; }
    var mots = q.split(' ');
    var r = TIREURS.filter(function (t) { var n = norm(t.nom + ' ' + t.prenom); return mots.every(function (m) { return (' ' + n).indexOf(' ' + m) >= 0; }); });
    var max = 12;
    liste.innerHTML = !r.length ? '<p class="apt-note">Aucun tireur à ce nom dans les résultats de la saison.</p>' :
      '<p class="apt-note">' + pl(r.length, 'tireur trouvé', 'tireurs trouvés') + (r.length > max ? ' : précisez le nom' : '') + '.</p><ul class="pc-choix">' + r.slice(0, max).map(function (t) {
        return '<li><button type="button" data-qui="' + esc(t.qui) + '"><b>' + esc(t.nom.toUpperCase()) + ' ' + esc(cap(t.prenom)) + '</b>' + (t.club ? '<small>' + esc(window.mtsClubAb(t.club)) + '</small>' : '') + '</button></li>';
      }).join('') + '</ul>';
  }
  champ.addEventListener('input', chercher);
  document.getElementById('p-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var b = liste.querySelectorAll('button[data-qui]');
    if (b.length === 1) b[0].click();
  });
  liste.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-qui]'); if (!b) return;
    if (montrer(b.getAttribute('data-qui'))) { var h = document.getElementById('pc-titre'); h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'start' }); }
  });

  Promise.all([window.mtsRef(),
    window.MTS_SB.getTout('resultats_publics?select=nom,prenom,club,discipline,categorie,tournoi,total&ligue=eq.PRO&total=gt.0'),
    window.MTS_SB.get('finale_groupes?select=saison,discipline,ordre,nom,categories,places').catch(function () { return []; }),
    window.MTS_SB.get('classement_regles?select=saison,discipline,matchs_min,scores_retenus,libelle')
  ]).then(function (r) {
    R = r[0];
    GROUPES = r[2].filter(function (g) { return g.saison === R.saison.code; });
    REGLES = r[3].filter(function (x) { return x.saison === R.saison.code; });
    calculer(r[1].filter(function (x) { var m = R.match[x.tournoi]; return x.total != null && m && m.saison === R.saison.code && m.classement !== false; }).map(function (x) {
      return { nom: x.nom || '', prenom: x.prenom || '', club: x.club || '', disc: x.discipline, cat: x.categorie || 'Autre', tournoi: x.tournoi, total: Number(x.total) };
    }));
    window.MTS_PARCOURS = L;  /* pour les contrôles */
    champ.disabled = false; box.innerHTML = '';
    if (champ.value) chercher(); else if (memo()) montrer(memo());
  }).catch(function () { box.innerHTML = '<p class="apt-note">Le parcours est indisponible pour le moment.</p>'; });
})();
