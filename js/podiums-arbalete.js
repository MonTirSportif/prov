/* MonTirSportif – site Prov : page Podiums de l'arbalète.
   Tous les matchs de la base (table matchs) dont une discipline est une arbalète (nom lu dans la table disciplines),
   du plus récent au plus ancien : un podium par discipline et par catégorie. Un nouveau match s'ajoute tout seul. */
(function () {
  var box = document.getElementById('pod-matchs');
  if (!box) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cap(p) { return String(p || '').toLowerCase().replace(/(^|[\s\-'])(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }); }
  function jour(s, o) { return new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', o).replace(/^1 /, '1er '); }
  function dates(m) {
    var L = { day: 'numeric', month: 'long', year: 'numeric' }, a = m.date_debut, b = m.date_fin || a;
    if (a === b) return jour(a, L);
    return 'Du ' + jour(a, a.slice(0, 7) === b.slice(0, 7) ? { day: 'numeric' } : a.slice(0, 4) === b.slice(0, 4) ? { day: 'numeric', month: 'long' } : L) + ' au ' + jour(b, L);
  }
  window.mtsRef().then(function (R) {
    function arb(d) { return /^arbal[eè]te/i.test((R.disc[d] || {}).nom || ''); }
    var M = R.matchs.filter(function (m) { return !m.annule && (m.disciplines || []).some(arb); })
      .sort(function (a, b) { return a.date_debut < b.date_debut ? 1 : a.date_debut > b.date_debut ? -1 : 0; });
    return Promise.all(M.map(function (m) {
      return window.MTS_SB.get('resultats_publics?select=nom,prenom,club,discipline,categorie,total,ligue,place&total=gt.0&tournoi=eq.' + encodeURIComponent(m.tournoi));
    })).then(function (res) {
      var h = M.map(function (m, i) {
        var L = res[i].map(function (x) { x.total = Number(x.total); x.ligue = x.ligue || 'PRO'; return x; });
        var g = R.discOrdre.filter(arb).map(function (d) {
          var c = R.catOrdre.map(function (cat) {
            var l = L.filter(function (x) { return x.discipline === d && x.categorie === cat; }).sort(window.mtsTri);
            l.forEach(window.mtsRanger());
            var p = window.mtsPodium(l.map(function (x) { return { rang: x.rang, l1: x.nom.toUpperCase(), l2: cap(x.prenom), club: x.club }; }));
            return p && '<div class="pod-carte"><h4>' + esc(R.cat[cat] || cat) + '</h4>' + p + '</div>';
          }).join('');
          return c && '<h3>' + esc(R.discLib(d)) + '</h3><div class="pod-grille">' + c + '</div>';
        }).join('');
        return g && '<section id="p-' + (i + 1) + '"><div class="kicker">' + esc(dates(m)) + '</div><h2>' + esc(m.titre || m.tournoi) + '</h2>' +
          (m.page ? '<p class="pod-note"><a href="' + esc(m.page) + '">Voir tous les résultats</a></p>' : '') + '<div class="pod-zone">' + g + '</div></section>';
      }).join('');
      box.innerHTML = h || '<p class="pod-note">Pas encore de podium.</p>';
      var som = function () { if (window.mtsSommaire) window.mtsSommaire(Array.prototype.map.call(box.querySelectorAll('section'), function (s) { return [s.id, s.querySelector('h2').textContent]; })); };
      if (window.mtsSommaire) som(); else addEventListener('load', som);
    });
  }).catch(function () { box.innerHTML = '<p class="pod-note">Podiums indisponibles pour le moment.</p>'; });
})();
