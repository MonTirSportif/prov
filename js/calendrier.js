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

  /* ---- partage d'un match : adresse directe de sa carte (calendrier.html#m-…) ---- */
  function ancre(m) { return 'm-' + m.date_debut + '-' + norm(m.tournoi).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function apercu(m) {
    var ou = [m.lieu, m.ville].filter(Boolean).join(', ') || deps(m).map(function (x) { return DEPS[x] || x; }).join(', ');
    return { url: 'https://prov.montirsportif.com/calendrier.html#' + ancre(m), titre: m.titre + (m.annule ? ' (annulé)' : ''),
      texte: [m.titre + (m.annule ? ' (annulé)' : ''), quand(m), ou].filter(Boolean).join('\n') };
  }
  var ouvert = null;
  function fermer() { if (!ouvert) return; ouvert.menu.remove(); ouvert.b.setAttribute('aria-expanded', 'false'); ouvert = null; }
  function partager(m, b) {
    var p = apercu(m), deja = ouvert && ouvert.b === b;
    fermer();
    if (deja) return;
    /* téléphone, tablette : la liste de toutes les applications de l'appareil */
    if (navigator.share && window.matchMedia('(pointer:coarse)').matches) {
      navigator.share({ title: p.titre, text: p.texte, url: p.url }).catch(function () {});
      return;
    }
    var u = encodeURIComponent(p.url), t = encodeURIComponent(p.texte), tu = encodeURIComponent(p.texte + '\n' + p.url);
    var menu = document.createElement('div'); menu.className = 'cal-part';
    menu.innerHTML = [['E-mail', 'mailto:?subject=' + encodeURIComponent(p.titre) + '&body=' + tu], ['WhatsApp', 'https://wa.me/?text=' + tu],
      ['Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + u], ['X (Twitter)', 'https://twitter.com/intent/tweet?url=' + u + '&text=' + t],
      ['LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url=' + u], ['Telegram', 'https://t.me/share/url?url=' + u + '&text=' + t],
      ['Bluesky', 'https://bsky.app/intent/compose?text=' + tu], ['SMS', 'sms:?&body=' + tu]].map(function (l) {
      return '<a href="' + esc(l[1]) + '"' + (/^http/.test(l[1]) ? ' target="_blank" rel="noopener"' : '') + '>' + l[0] + '</a>';
    }).join('') + '<button type="button">Copier le lien</button>';
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) { setTimeout(fermer, 0); return; }
      var c = e.target.closest('button'); if (!c) return;
      function manuel() { window.prompt('Copiez ce lien :', p.url); }
      if (navigator.clipboard) navigator.clipboard.writeText(p.url).then(function () { c.textContent = 'Lien copié'; setTimeout(fermer, 1200); }, manuel); else manuel();
    });
    b.parentNode.appendChild(menu); b.setAttribute('aria-expanded', 'true'); ouvert = { b: b, menu: menu };
  }
  document.addEventListener('click', function (e) { if (ouvert && !ouvert.b.parentNode.contains(e.target)) fermer(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ouvert) { var b = ouvert.b; fermer(); b.focus(); } });

  function carte(m, i) {
    var p = passe(m), n = NIV[m.niveau], d = deps(m);
    var ou = [m.lieu, m.ville].filter(Boolean).join(', '), dd = d.map(function (x) { return DEPS[x] ? DEPS[x] + ' (' + x + ')' : x; }).join(', ');
    var clos = m.limite && m.limite < AUJ;
    var act = [m.page && m.date_debut <= AUJ ? '<a class="cal-b" href="' + esc(m.page) + '">Voir les résultats</a>' : '',
      p || m.annule || clos ? '' : lien(m.inscription, 'S’inscrire').replace('<a ', '<a class="cal-b" '),
      p ? '' : lien(m.mandat, 'Voir le mandat'),
      p || m.annule ? '' : '<button type="button" class="ics" data-i="' + i + '">Ajouter à mon agenda</button>',
      '<span class="cal-pw"><button type="button" class="ics part" data-i="' + i + '" aria-expanded="false" aria-label="' + esc('Partager le lien : ' + m.titre) + '">' + (window.MTS_ICO ? window.MTS_ICO('lien') : '') + 'Partager le lien</button></span>'].filter(Boolean).join('');
    return '<article id="' + ancre(m) + '" class="match card' + (m.annule ? ' annule' : '') + (p ? ' passe' : '') + '"><div class="m-date" aria-hidden="true">' + pastille(m) + '</div>' +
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
      z.addEventListener('click', function (e) { var b = e.target.closest('button.ics'); if (b) (b.classList.contains('part') ? partager : agenda)(M[+b.getAttribute('data-i')], b); });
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
    /* lien direct vers une partie ou vers un match partagé */
    function aller() {
      var e = document.getElementById(location.hash.slice(1)); if (!e || !(e.id === 'a-venir' || e.id === 'passes' || e.classList.contains('match'))) return;
      var v = document.querySelector('.match.vise'); if (v) v.classList.remove('vise');
      if (e.classList.contains('match')) e.classList.add('vise');
      e.scrollIntoView({ block: e.classList.contains('match') ? 'center' : 'start' });
    }
    aller(); addEventListener('load', aller); addEventListener('hashchange', aller);
  }).catch(function () { if (liste) liste.innerHTML = '<p>Calendrier indisponible pour le moment.</p>'; });
})();
