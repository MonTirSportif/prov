/* MonTirSportif – site Prov : affichage du calendrier des matchs et de la liste des stands.
   Les matchs sont lus dans la base (table matchs, via js/mts-ref.js), les stands dans js/stands.js.
   Ajouter ?demo à l’adresse pour voir des exemples. */
function mtsCalendrier(BASE_MATCHS) {
  var DEMO = /[?&]demo\b/.test(location.search);
  var DEPS = { '04': 'Alpes-de-Haute-Provence', '05': 'Hautes-Alpes', '06': 'Alpes-Maritimes', '13': 'Bouches-du-Rhône', '83': 'Var', '84': 'Vaucluse' };
  var NIV = { amical: 'Amical', open: 'Open', departemental: 'Départemental', regional: 'Régional' };
  var NIVC = { amical: 'niv-amical', open: 'niv-open', departemental: 'niv-dep', regional: 'niv-reg' };
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var MABR = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  var JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function addDays(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return iso(d); }
  var TODAY = iso(new Date());
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function fdate(s, y) { var d = parse(s); return d ? JOURS[d.getDay()] + ' ' + d.getDate() + (d.getDate() === 1 ? 'er' : '') + ' ' + MOIS[d.getMonth()] + (y ? ' ' + d.getFullYear() : '') : ''; }
  function link(u, label) {
    if (!u) return '';
    var href = /^https?:/.test(u) ? u : (/@/.test(u) ? 'mailto:' + u : (/^[+\d][\d .-]{5,}$/.test(u) ? 'tel:' + u.replace(/[ .-]/g, '') : u));
    return '<a href="' + esc(href) + '"' + (/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : '') + '>' + label + (/^https?:/.test(u) ? ' ↗' : '') + '</a>';
  }

  function demo() {
    var b = new Date(); b.setDate(b.getDate() + 10);
    function d(n) { var x = new Date(b); x.setDate(x.getDate() + n); return iso(x); }
    return [
      { date: d(0), titre: 'EXEMPLE – Challenge d’hiver 10 m', organisateur: 'Club exemple', lieu: 'Stand exemple', ville: 'Aix-en-Provence', dep: '13', niveau: 'amical', disciplines: ['Pistolet 10 m', 'Carabine 10 m'], limite: d(-3), note: 'Données fictives pour voir la mise en page.' },
      { date: d(14), fin: d(15), titre: 'EXEMPLE – Championnat départemental 25/50 m', organisateur: 'Comité départemental exemple', ville: 'Avignon', dep: '84', niveau: 'departemental', disciplines: ['Pistolet 25 m', 'Pistolet 50 m', 'Carabine 50 m'], mandat: 'https://example.org/mandat.pdf', inscription: 'inscription@example.org' },
      { date: d(30), titre: 'EXEMPLE – Open de printemps', organisateur: 'Club exemple', ville: 'Toulon', dep: '83', niveau: 'open', disciplines: ['Pistolet 10 m'], annule: true, note: 'Exemple de match annulé.' }
    ];
  }
  var MATCHS = (DEMO ? demo() : BASE_MATCHS).filter(function (m) { return m && parse(m.date); })
    .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });

  function ics(m) {
    var uid = m.date + '-' + norm(m.titre).replace(/[^a-z0-9]+/g, '-') + '@prov.montirsportif.com';
    var loc = [m.lieu, m.ville].filter(Boolean).join(', ');
    var desc = [m.organisateur && 'Organisateur : ' + m.organisateur, (m.disciplines || []).join(', '), m.mandat && 'Mandat : ' + m.mandat, m.inscription && 'Inscription : ' + m.inscription, 'https://prov.montirsportif.com/'].filter(Boolean).join('\n');
    function t(s) { return String(s || '').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n'); }
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MonTirSportif//Prov//FR', 'BEGIN:VEVENT', 'UID:' + uid,
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''),
      'DTSTART;VALUE=DATE:' + m.date.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + addDays(m.fin || m.date, 1).replace(/-/g, ''),
      'SUMMARY:' + t(m.titre), loc ? 'LOCATION:' + t(loc) : '', 'DESCRIPTION:' + t(desc), 'END:VEVENT', 'END:VCALENDAR'].filter(Boolean);
    var blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = (m.date + ' ' + m.titre).replace(/[^\w\- àâäéèêëîïôöùûüç]+/gi, '').trim() + '.ics';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function card(m, i) {
    var passed = (m.fin || m.date) < TODAY;
    var d = parse(m.date);
    var when = fdate(m.date, true) + (m.fin && m.fin !== m.date ? ' → ' + fdate(m.fin, true) : '');
    var place = [m.lieu, m.ville].filter(Boolean).map(esc).join(', ') + (m.dep ? ' (' + esc(m.dep) + ')' : '');
    var tags = (m.disciplines || []).map(function (x) { return '<span class="disc">' + esc(x) + '</span>'; }).join('');
    var lim = m.limite ? '<span class="lim' + (m.limite < TODAY ? ' over' : '') + '">Inscriptions jusqu’au ' + fdate(m.limite) + (m.limite < TODAY ? ' (clos)' : '') + '</span>' : '';
    var acts = [link(m.mandat, 'Le mandat'), link(m.inscription, 'S’inscrire'),
      passed || m.annule ? '' : '<button type="button" class="ics" data-i="' + i + '">Ajouter à mon agenda</button>'].filter(Boolean).join(' ');
    return '<article class="match card' + (m.annule ? ' annule' : '') + (passed ? ' passe' : '') + '">' +
      '<div class="m-date" aria-hidden="true"><b>' + d.getDate() + '</b><span>' + MABR[d.getMonth()] + '</span></div>' +
      '<div class="m-body"><h3>' + esc(m.titre) + (m.annule ? ' <span class="niv niv-ann">Annulé</span>' : '') + (m.niveau && NIV[m.niveau] ? ' <span class="niv ' + NIVC[m.niveau] + '">' + NIV[m.niveau] + '</span>' : '') + '</h3>' +
      '<p class="m-when">' + when + (place ? ' · ' + place : '') + '</p>' +
      (m.organisateur ? '<p class="m-org">Organisé par ' + esc(m.organisateur) + '</p>' : '') +
      (tags || lim ? '<p class="m-tags">' + tags + lim + '</p>' : '') +
      (m.note ? '<p class="m-note">' + esc(m.note) + '</p>' : '') +
      (acts ? '<p class="m-acts">' + acts + '</p>' : '') + '</div></article>';
  }

  function bindIcs(box, list) {
    box.addEventListener('click', function (e) { var b = e.target.closest('button.ics'); if (b) ics(list[+b.dataset.i]); });
  }

  var EMPTY = '<div class="cal-empty card"><p><b>Le calendrier est en cours de préparation.</b> Les premiers matchs arrivent bientôt.</p><p>Vous organisez un match ? <a href="mailto:contact@MonTirSportif.fr?subject=Prov%20-%20annoncer%20un%20match">Annoncez-le ici →</a></p></div>';

  /* ---- Accueil : les prochains matchs ---- */
  var next = document.getElementById('cal-next');
  if (next) {
    var up = MATCHS.filter(function (m) { return (m.fin || m.date) >= TODAY; }).slice(0, +next.dataset.max || 3);
    next.innerHTML = up.length ? up.map(function (m) { return card(m, MATCHS.indexOf(m)); }).join('') : EMPTY;
    bindIcs(next, MATCHS);
  }

  /* ---- Page calendrier ---- */
  var box = document.getElementById('cal-list');
  if (box) {
    var q = document.getElementById('cal-q'), fm = document.getElementById('cal-mois'), fd = document.getElementById('cal-disc'),
      fp = document.getElementById('cal-dep'), fn = document.getElementById('cal-niv'), fpass = document.getElementById('cal-passes'), cnt = document.getElementById('cal-count');
    function opts(sel, vals, lab) { vals.forEach(function (v) { var o = document.createElement('option'); o.value = v; o.textContent = lab ? lab(v) : v; sel.appendChild(o); }); }
    function uniq(a) { return a.filter(function (x, i) { return x && a.indexOf(x) === i; }); }
    opts(fm, uniq(MATCHS.map(function (m) { return m.date.slice(0, 7); })), function (v) { return MOIS[+v.slice(5) - 1] + ' ' + v.slice(0, 4); });
    opts(fd, uniq([].concat.apply([], MATCHS.map(function (m) { return m.disciplines || []; }))).sort());
    opts(fp, uniq(MATCHS.map(function (m) { return m.dep; })).sort(), function (v) { return v + (DEPS[v] ? ' – ' + DEPS[v] : ''); });
    opts(fn, Object.keys(NIV).filter(function (k) { return MATCHS.some(function (m) { return m.niveau === k; }); }), function (v) { return NIV[v]; });
    try { var p = new URLSearchParams(location.search); if (p.get('dep')) fp.value = p.get('dep'); if (p.get('disc')) fd.value = p.get('disc'); } catch (e) {}

    function draw() {
      if (!MATCHS.length) { box.innerHTML = EMPTY; cnt.textContent = ''; return; }
      var t = norm(q.value.trim());
      var list = MATCHS.filter(function (m) {
        if (!fpass.checked && (m.fin || m.date) < TODAY) return false;
        if (fm.value && m.date.slice(0, 7) !== fm.value) return false;
        if (fd.value && (m.disciplines || []).indexOf(fd.value) < 0) return false;
        if (fp.value && m.dep !== fp.value) return false;
        if (fn.value && m.niveau !== fn.value) return false;
        if (t && norm([m.titre, m.organisateur, m.lieu, m.ville, (m.disciplines || []).join(' '), m.note].join(' ')).indexOf(t) < 0) return false;
        return true;
      });
      cnt.textContent = list.length ? list.length + ' match' + (list.length > 1 ? 's' : '') + (fpass.checked ? '' : ' à venir') : '';
      if (!list.length) { box.innerHTML = '<p class="tip">Aucun match ne correspond à ces critères.</p>'; return; }
      var h = '', cur = '';
      list.forEach(function (m) {
        var k = m.date.slice(0, 7);
        if (k !== cur) { cur = k; h += '<h3 class="cal-month">' + MOIS[+k.slice(5) - 1] + ' ' + k.slice(0, 4) + '</h3>'; }
        h += card(m, MATCHS.indexOf(m));
      });
      box.innerHTML = h;
    }
    [q, fm, fd, fp, fn, fpass].forEach(function (el) { el.addEventListener(el === q ? 'input' : 'change', draw); });
    bindIcs(box, MATCHS);
    draw();
    if (DEMO) box.insertAdjacentHTML('beforebegin', '<p class="tip"><b>Mode démonstration</b> : les matchs affichés sont fictifs.</p>');
  }

  /* ---- Page stands ---- */
  var sl = document.getElementById('stands-list');
  if (sl) {
    var S = DEMO ? [{ nom: 'EXEMPLE – Club de tir', ville: 'Marseille', dep: '13', adresse: '1 chemin du stand', distances: ['10 m', '25 m', '50 m'], site: 'https://example.org/', contact: 'contact@example.org' }] : (window.MTS_STANDS || []);
    if (!S.length) { sl.innerHTML = '<div class="cal-empty card"><p><b>La liste des stands est en cours de préparation.</b></p><p>Votre club organise des matchs ? <a href="mailto:contact@MonTirSportif.fr?subject=Prov%20%E2%80%93%20ajouter%20un%20stand">Écrivez-nous</a>.</p></div>'; }
    else {
      var by = {};
      S.forEach(function (s) { (by[s.dep] = by[s.dep] || []).push(s); });
      sl.innerHTML = Object.keys(by).sort().map(function (dep) {
        var n = MATCHS.filter(function (m) { return m.dep === dep && (m.fin || m.date) >= TODAY; }).length;
        return '<h3 class="cal-month">' + esc(dep) + (DEPS[dep] ? ' – ' + DEPS[dep] : '') + '</h3>' +
          (n ? '<p><a href="calendrier.html?dep=' + encodeURIComponent(dep) + '">' + n + ' match' + (n > 1 ? 's' : '') + ' à venir dans ce département →</a></p>' : '') +
          '<div class="stands">' + by[dep].sort(function (a, b) { return a.ville.localeCompare(b.ville, 'fr'); }).map(function (s) {
            return '<div class="card"><h3>' + esc(s.nom) + '</h3><p>' + [s.adresse, s.ville].filter(Boolean).map(esc).join(', ') + '</p>' +
              (s.distances && s.distances.length ? '<p class="m-tags">' + s.distances.map(function (x) { return '<span class="disc">' + esc(x) + '</span>'; }).join('') + '</p>' : '') +
              '<p class="m-acts">' + [link(s.site, 'Le site du club'), s.contact ? link(s.contact, esc(s.contact)) : ''].filter(Boolean).join(' · ') + '</p></div>';
          }).join('') + '</div>';
      }).join('');
    }
  }
}
/* matchs de la base : mêmes champs que l'ancien fichier, disciplines en « nom (numéro) » */
(function () {
  function go(list) { try { mtsCalendrier(list); } catch (e) {} }
  if (!window.mtsRef) { go([]); return; }
  window.mtsRef().then(function (R) {
    go(R.matchs.map(function (m) {
      return { date: m.date_debut, fin: m.date_fin || '', titre: m.titre, tournoi: m.tournoi, organisateur: m.organisateur || '',
        lieu: m.lieu || '', ville: m.ville || '', dep: m.dep || '', niveau: m.niveau || '',
        disciplines: (m.disciplines || []).map(R.discLib), mandat: m.mandat || '', inscription: m.inscription || '',
        limite: m.limite || '', note: m.note || '', annule: !!m.annule, page: m.page || '' };
    }));
  }, function () { go([]); });
})();
