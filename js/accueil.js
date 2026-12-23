/* MonTirSportif – site Prov : accueil, tuiles des résultats.
   Les matchs sont lus dans la base (table matchs, via js/mts-ref.js) : un match ajouté
   dans la base avec sa page apparaît ici tout seul. Du plus récent au plus ancien.
   Sans connexion à la base, la tuile « Tous les résultats » reste affichée. */
(function () {
  var box = document.getElementById('tuiles-resultats');
  if (!box || !window.mtsRef) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function jour(s, an) {
    var d = new Date(s + 'T12:00:00');
    return (d.getDate() === 1 ? '1er' : d.getDate()) + ' ' + d.toLocaleDateString('fr-FR', an ? { month: 'long', year: 'numeric' } : { month: 'long' });
  }
  function dates(m) {
    if (!m.date_fin || m.date_fin === m.date_debut) return jour(m.date_debut, true);
    var a = m.date_debut, b = m.date_fin;
    var deb = a.slice(0, 7) === b.slice(0, 7) ? (+a.slice(8) === 1 ? '1er' : String(+a.slice(8))) : jour(a, a.slice(0, 4) !== b.slice(0, 4));
    return deb + ' – ' + jour(b, true);
  }
  /* Rappel « Dernier match qualificatif » : quand il ne reste qu'un match qualificatif dans la saison (matchs.qualificatif).
     Il s'affiche jusqu'au dernier jour du match, puis disparaît tout seul. */
  function rappel(R, auj) {
    var z = document.getElementById('rappel-qualif'); if (!z) return;
    var r = R.matchsSaison.filter(function (m) { return m.qualificatif && !m.annule && (m.date_fin || m.date_debut) >= auj; });
    if (r.length !== 1) return;
    var m = r[0], web = /^https?:\/\//, ouvert = !m.limite || m.limite >= auj;
    var ou = [m.lieu, m.ville].filter(Boolean).join(', '), org = (m.organisateur || '').replace(/\s*\([^)]*\)\s*$/, '');
    z.innerHTML = '<div class="rq-k">Rappel · Dernier match qualificatif</div><h2>' + esc(m.titre) + '</h2>' +
      '<p class="rq-d"><b>' + esc((m.date_fin && new Date(m.date_fin) - new Date(m.date_debut) === 864e5 ? dates(m).replace(' – ', ' et ') : dates(m))) + '</b>' + (ou ? ' · ' + esc(ou) : '') + '</p>' +
      '<p>C’est le dernier match qui compte pour la finale' + (org ? '. Organisateur : ' + esc(org) : '') + '.</p>' +
      '<p class="rq-b">' + (ouvert && web.test(m.inscription || '') ? '<a class="rq-oui" href="' + esc(m.inscription) + '" target="_blank" rel="noopener" aria-label="S’inscrire (site externe, nouvel onglet)">S’inscrire ↗</a>' : '') +
      (m.affiche ? '<a href="' + esc(m.affiche) + '" target="_blank" rel="noopener" aria-label="Voir l’affiche (nouvel onglet)">Voir l’affiche</a>' : '') +
      '<a href="#calendrier">Horaires et détails</a></p>';
    z.hidden = false;
  }
  window.mtsRef().then(function (R) {
    /* nom de la saison courante, au-dessus des classements */
    var k = document.getElementById('saison-classements');
    if (k && R.saison) k.textContent = R.saison.nom;
    var n = new Date(), auj = n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2);
    rappel(R, auj);
    var l = R.matchs.filter(function (m) { return m.page && !m.annule && m.date_debut <= auj; })
      .sort(function (a, b) { return a.date_debut < b.date_debut ? 1 : a.date_debut > b.date_debut ? -1 : 0; });
    box.insertAdjacentHTML('beforeend', l.map(function (m) {
      return '<a class="tile" href="' + esc(m.page) + '"><span class="tu-date">' + esc(dates(m)) + '</span><b>' + esc(m.nom_court || m.titre) + '</b><small>' + esc(m.titre) + '</small></a>';
    }).join(''));
  }, function () {});
})();
