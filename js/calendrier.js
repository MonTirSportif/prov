/* MonTirSportif – site Prov : page Calendrier et « Les prochains matchs » de l'accueil.
   Les matchs sont lus dans la base (table matchs, via js/mts-ref.js) : un match ajouté dans la base apparaît tout seul.
   Colonnes utilisées : titre, dates, ville, lieu, dep (« 13 » ou « 05,13 »), niveau, organisateur, inscription, mandat, limite,
   affiche (image), page (résultats), note, annule. */
(function () {
  var liste = document.getElementById('cal-liste'), next = document.getElementById('cal-next');
  if (!(liste || next) || !window.mtsRef) return;
  var DEPS = { '04': 'Alpes-de-Haute-Provence', '05': 'Hautes-Alpes', '06': 'Alpes-Maritimes', '13': 'Bouches-du-Rhône', '83': 'Var', '84': 'Vaucluse' };
  var NIV = { amical: ['Amical', 'niv-amical'], open: ['Open', 'niv-open'], departemental: ['Départemental', 'niv-dep'], regional: ['Régional', 'niv-reg'], national: ['National', 'niv-nat'] };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function deux(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate()); }
  function le(s, o) { return new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', o).replace(/(^|\s)1(?=\s|$)/, function (x) { return x + 'er'; }); }
  var AUJ = iso(new Date());
  function fin(m) { return m.date_fin || m.date_debut; }
  function passe(m) { return fin(m) < AUJ; }
  function deps(m) { return String(m.dep || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); }
  function quand(m) {
    var L = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, a = m.date_debut, b = fin(m);
    if (a === b) return 'Le ' + le(a, L);
    var o = { weekday: 'long', day: 'numeric' }; if (a.slice(0, 7) !== b.slice(0, 7)) o.month = 'long'; if (a.slice(0, 4) !== b.slice(0, 4)) o.year = 'numeric';
    return 'Du ' + le(a, o) + ' au ' + le(b, L);
  }
  function pastille(m) {
    var a = m.date_debut, b = fin(m), ja = +a.slice(8), jb = +b.slice(8), M = { month: 'short' };
    return a === b ? '<b>' + ja + '</b><span>' + le(a, M) + '</span>'
      : a.slice(0, 7) === b.slice(0, 7) ? '<b>' + ja + '–' + jb + '</b><span>' + le(a, M) + '</span>'
      : '<b>' + ja + '</b><span>' + le(a, M) + '</span><b>' + jb + '</b><span>' + le(b, M) + '</span>';
  }
  function lien(u, t) {
    if (!u) return '';
    var web = /^https?:/.test(u), h = web ? u : /@/.test(u) ? 'mailto:' + u.replace(/^mailto:/, '') : u;
    return '<a href="' + esc(h) + '"' + (web ? ' target="_blank" rel="noopener"' : '') + '>' + t + '</a>';
  }

  /* fichier pour l'agenda du téléphone ou de l'ordinateur */
  function agenda(m) {
    function t(s) { return String(s || '').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n'); }
    var f = new Date(fin(m) + 'T12:00:00'); f.setDate(f.getDate() + 1);
    var lieu = [m.lieu, m.ville].filter(Boolean).join(', ');
    var texte = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MonTirSportif//Prov//FR', 'BEGIN:VEVENT',
      'UID:' + m.date_debut + '-' + norm(m.tournoi).replace(/[^a-z0-9]+/g, '-') + '@prov.montirsportif.com',
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''),
      'DTSTART;VALUE=DATE:' + m.date_debut.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + iso(f).replace(/-/g, ''),
      'SUMMARY:' + t(m.titre), lieu && 'LOCATION:' + t(lieu),
      'DESCRIPTION:' + t([m.inscription && 'Inscription : ' + m.inscription, 'https://prov.montirsportif.com/calendrier.html'].filter(Boolean).join('\n')),
      'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n');
    var u = URL.createObjectURL(new Blob([texte], { type: 'text/calendar;charset=utf-8' })), a = document.createElement('a');
    a.href = u; a.download = norm(m.titre).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.ics';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
  }

  function carte(m, i) {
    var p = passe(m), n = NIV[m.niveau], d = deps(m);
    var ou = [m.lieu, m.ville].filter(Boolean).join(', '), dd = d.map(function (x) { return DEPS[x] ? DEPS[x] + ' (' + x + ')' : x; }).join(', ');
    var clos = m.limite && m.limite < AUJ;
    var act = [m.page && m.date_debut <= AUJ ? '<a class="cal-b" href="' + esc(m.page) + '">Voir les résultats</a>' : '',
      p || m.annule || clos ? '' : lien(m.inscription, 'S’inscrire').replace('<a ', '<a class="cal-b" '),
      p ? '' : lien(m.mandat, 'Voir le mandat'),
      p || m.annule ? '' : '<button type="button" class="ics" data-i="' + i + '">Ajouter à mon agenda</button>'].filter(Boolean).join('');
    return '<article class="match card' + (m.annule ? ' annule' : '') + (p ? ' passe' : '') + '"><div class="m-date" aria-hidden="true">' + pastille(m) + '</div>' +
      '<div class="m-body"><h4>' + esc(m.titre) + (m.annule ? ' <span class="niv niv-ann">Annulé</span>' : '') + (n ? ' <span class="niv ' + n[1] + '">' + n[0] + '</span>' : '') + '</h4>' +
      '<p class="m-when">' + quand(m) + '</p>' +
      (ou || dd ? '<p>' + esc([ou, dd].filter(Boolean).join(' – ')) + '</p>' : '') +
      (m.organisateur ? '<p class="m-org">' + esc(m.organisateur) + '</p>' : '') +
      (!p && m.limite ? '<p>Inscriptions jusqu’au ' + le(m.limite, { day: 'numeric', month: 'long' }) + (clos ? ' (closes)' : '') + '</p>' : '') +
      (m.note && !m.page ? '<p class="m-note">' + esc(m.note) + '</p>' : '') +
      (act ? '<p class="m-acts">' + act + '</p>' : '') + '</div>' +
      (m.affiche ? '<a class="m-aff" href="' + esc(m.affiche) + '" target="_blank" rel="noopener"><img src="' + esc(m.affiche) + '" alt="Affiche : ' + esc(m.titre) + '" loading="lazy" width="90" height="127"></a>' : '') + '</article>';
  }

  window.mtsRef().then(function (R) {
    var M = R.matchs.slice().sort(function (a, b) { return a.date_debut < b.date_debut ? -1 : a.date_debut > b.date_debut ? 1 : fin(a) < fin(b) ? -1 : 1; });
    [liste, next, document.getElementById('cal-passes')].forEach(function (z) {
      if (!z) return;
      z.addEventListener('click', function (e) { var b = e.target.closest('button.ics'); if (b) agenda(M[+b.getAttribute('data-i')]); });
      z.addEventListener('error', function (e) { var a = e.target.closest && e.target.closest('.m-aff'); if (a) a.remove(); }, true);  /* affiche introuvable */
    });
    function html(l) { return l.map(function (m) { return carte(m, M.indexOf(m)); }).join(''); }

    if (next) {
      var l = M.filter(function (m) { return !passe(m) && !m.annule; }).slice(0, 3);
      next.innerHTML = html(l) || '<p>Pas encore de match annoncé.</p>';
    }
    if (!liste) return;
    var q = document.getElementById('cal-q'), fd = document.getElementById('cal-dep'), fn = document.getElementById('cal-niv'),
      vieux = document.getElementById('cal-passes'), nb = document.getElementById('cal-nb');
    function choix(s, v, t) { var o = document.createElement('option'); o.value = v; o.textContent = t; s.appendChild(o); }
    var D = {}; M.forEach(function (m) { deps(m).forEach(function (d) { D[d] = 1; }); });
    Object.keys(D).sort().forEach(function (d) { choix(fd, d, d + (DEPS[d] ? ' – ' + DEPS[d] : '')); });
    Object.keys(NIV).forEach(function (k) { if (M.some(function (m) { return m.niveau === k; })) choix(fn, k, NIV[k][0]); });
    function parMois(l) {
      var h = '', c = '';
      l.forEach(function (m) { var k = m.date_debut.slice(0, 7); if (k !== c) { c = k; h += '<h3 class="cal-month">' + le(k + '-01', { month: 'long', year: 'numeric' }).replace(/^1er /, '') + '</h3>'; } h += html([m]); });
      return h;
    }
    function dessiner() {
      var t = norm(q.value.trim());
      var l = M.filter(function (m) {
        return (!fd.value || deps(m).indexOf(fd.value) >= 0) && (!fn.value || m.niveau === fn.value) &&
          (!t || norm([m.titre, m.nom_court, m.organisateur, m.lieu, m.ville, deps(m).map(function (d) { return DEPS[d]; }).join(' '), quand(m)].join(' ')).indexOf(t) >= 0);
      });
      var av = l.filter(function (m) { return !passe(m); }), ap = l.filter(passe).reverse();
      nb.textContent = av.length + ' à venir, ' + ap.length + (ap.length > 1 ? ' passés' : ' passé');
      liste.innerHTML = parMois(av) || '<p>Aucun match à venir pour ces critères.</p>';
      vieux.innerHTML = parMois(ap) || '<p>Aucun match passé pour ces critères.</p>';
    }
    var form = document.getElementById('cal-form');
    form.addEventListener('input', dessiner); form.addEventListener('change', dessiner);
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    form.addEventListener('reset', function () { setTimeout(dessiner, 0); });
    dessiner();
    if (/^#(a-venir|passes)$/.test(location.hash)) document.querySelector(location.hash).scrollIntoView();
  }).catch(function () { if (liste) liste.innerHTML = '<p>Calendrier indisponible pour le moment.</p>'; });
})();
