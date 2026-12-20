/* MonTirSportif – site Prov : classement par assiduité.
   Lit window.MTS_PARTICIPATIONS (js/participations.js).
   Chaque tireur est compté une fois par match, même s’il a tiré dans deux armes. */
(function () {
  var ROWS = window.MTS_PARTICIPATIONS || [];
  var box = document.getElementById('assiduite-list');
  var cnt = document.getElementById('assiduite-count');
  if (!box) return;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); }
  function nameOf(t) { return t.nom.toUpperCase() + ' ' + t.prenom.charAt(0).toUpperCase() + t.prenom.slice(1).toLowerCase(); }
  function fdate(s) { return new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function period(m) { return m.fin && m.fin !== m.date ? 'du ' + fdate(m.date) + ' au ' + fdate(m.fin) : fdate(m.date); }

  var byKey = {};
  ROWS.forEach(function (r) {
    var key = norm(r.nom + ' ' + r.prenom);
    var t = byKey[key] || (byKey[key] = { nom: r.nom, prenom: r.prenom, club: r.club, matchs: {} });
    var mk = r.date + '|' + r.match;
    var m = t.matchs[mk] || (t.matchs[mk] = { match: r.match, date: r.date, fin: r.fin || '', armes: [] });
    if (r.arme && m.armes.indexOf(r.arme) < 0) m.armes.push(r.arme);
  });

  var list = Object.keys(byKey).map(function (k) {
    var t = byKey[k];
    var ms = Object.keys(t.matchs).map(function (mk) { return t.matchs[mk]; })
      .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    return { nom: t.nom, prenom: t.prenom, club: t.club, matchs: ms, n: ms.length };
  });
  list.sort(function (a, b) {
    return b.n - a.n || a.nom.localeCompare(b.nom, 'fr') || a.prenom.localeCompare(b.prenom, 'fr');
  });

  if (!list.length) {
    box.innerHTML = '<p class="tip">Le classement se remplira au fil des matchs.</p>';
    if (cnt) cnt.textContent = '';
    return;
  }
  if (cnt) cnt.textContent = list.length + ' tireur' + (list.length > 1 ? 's' : '') + ' classé' + (list.length > 1 ? 's' : '');

  var h = '<div class="ass-wrap"><table class="ass"><thead><tr>' +
    '<th scope="col">Rang</th><th scope="col">Tireur</th><th scope="col">Club</th><th scope="col">Matchs</th><th scope="col">Liste des matchs</th>' +
    '</tr></thead><tbody>';
  var rank = 0, prev = null;
  list.forEach(function (t, i) {
    if (t.n !== prev) { rank = i + 1; prev = t.n; }
    h += '<tr><td>' + rank + '</td><td>' + esc(nameOf(t)) + '</td><td>' + esc(t.club) + '</td>' +
      '<td class="ass-n">' + t.n + '</td><td><ul class="ass-list">' +
      t.matchs.map(function (m) {
        return '<li>' + esc(m.match) + ' – ' + esc(period(m)) +
          (m.armes.length ? ' <span class="ass-armes">(' + esc(m.armes.join(', ')) + ')</span>' : '') + '</li>';
      }).join('') +
      '</ul></td></tr>';
  });
  h += '</tbody></table></div>';
  box.innerHTML = h;
})();
