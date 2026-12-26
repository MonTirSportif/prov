/* MonTirSportif – site Prov : « Ajouter à mon agenda » (calendrier, accueil et inscriptions aux matchs).
   Menu : Google Agenda et Outlook en ligne (événement déjà rempli, rien à importer), ou fichier .ics pour Apple, Samsung, Thunderbird…
   Événement : { titre, lieu, texte, id, jour, fin } pour des journées entières (fin comprise),
               ou { titre, lieu, texte, id, jour, debut, arret } pour des heures de Paris (« 09:00 »). Jamais de lien secret : un agenda se partage.
   MTS_AGENDA.bouton(ev) : bouton et menu. MTS_AGENDA.basculer(b, ev) : menu d'un bouton déjà dans la page. */
(function () {
  'use strict';
  var st = document.createElement('style');
  st.textContent = '.ag-w{position:relative;display:inline-block}.ag-m{position:absolute;z-index:60;top:calc(100% + .35rem);left:0;width:max-content;max-width:min(19rem,86vw);box-sizing:border-box;display:flex;flex-direction:column;padding:.35rem;background:var(--card,#fff);border:1px solid var(--line,#d5dbe3);border-radius:12px;box-shadow:0 8px 24px rgba(27,36,48,.14)}' +
    'main .ag-w .ag-m.ag-m a,main .ag-w .ag-m.ag-m button{display:flex;align-items:center;min-height:44px;margin:0;padding:.35rem .7rem;border:0;border-radius:8px;background:none;color:var(--txt,#1b2430);font:inherit;font-size:.95rem;font-weight:600;text-align:left;text-decoration:none;cursor:pointer}main .ag-w .ag-m.ag-m a:hover,main .ag-w .ag-m.ag-m button:hover{background:rgba(127,140,155,.16)}' +
    '.ag-b{display:inline-flex;align-items:center;gap:.4rem;min-height:44px;padding:.35rem 1rem;border:1px solid var(--acc,#c8102e);border-radius:99px;background:var(--card,#fff);color:var(--txt,#1b2430);font:inherit;font-weight:700;cursor:pointer}@media print{.ag-w{display:none!important}}';
  document.head.appendChild(st);

  function deux(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.toISOString().replace(/\.\d+Z$/, 'Z'); }
  function lendemain(s) { var d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); }
  /* heure de Paris vers l'heure universelle, été comme hiver, quel que soit le réglage de l'appareil */
  function paris(jour, h) {
    var u = Date.parse(jour + 'T' + h + ':00Z'), p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(u)).forEach(function (x) { p[x.type] = x.value; });
    return new Date(2 * u - Date.parse(p.year + '-' + p.month + '-' + p.day + 'T' + p.hour + ':' + p.minute + ':00Z'));
  }
  function bornes(e) {
    if (!e.debut) return { entier: true, a: e.jour, b: lendemain(e.fin || e.jour) };
    var a = paris(e.jour, e.debut);
    return { a: a, b: e.arret ? paris(e.jour, e.arret) : new Date(+a + 36e5) };
  }
  function compact(s) { return s.replace(/[-:]/g, ''); }
  function google(e) {
    var t = bornes(e), d = t.entier ? compact(t.a) + '/' + compact(t.b) : compact(iso(t.a)) + '/' + compact(iso(t.b));
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(e.titre) + '&dates=' + d + '&ctz=Europe/Paris&location=' + encodeURIComponent(e.lieu || '') + '&details=' + encodeURIComponent(e.texte || '');
  }
  function outlook(e, hote) {
    var t = bornes(e);
    return 'https://' + hote + '/calendar/0/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent&subject=' + encodeURIComponent(e.titre) + '&startdt=' + encodeURIComponent(t.entier ? t.a : iso(t.a)) + '&enddt=' + encodeURIComponent(t.entier ? t.b : iso(t.b)) +
      (t.entier ? '&allday=true' : '') + '&location=' + encodeURIComponent(e.lieu || '') + '&body=' + encodeURIComponent(e.texte || '');
  }
  /* lignes coupées à 75 octets au plus, comme le demande la norme */
  function plier(l) { var o = '', n = 0; Array.from(l).forEach(function (c) { var k = unescape(encodeURIComponent(c)).length; if (n + k > 74) { o += '\r\n '; n = 1; } o += c; n += k; }); return o; }
  function ics(e) {
    function t(s) { return String(s || '').replace(/([,;\\])/g, '\\$1').replace(/\r?\n/g, '\\n'); }
    var b = bornes(e);
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MonTirSportif//Prov//FR', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', 'UID:' + e.id + '@prov.montirsportif.com', 'DTSTAMP:' + compact(iso(new Date())),
      b.entier ? 'DTSTART;VALUE=DATE:' + compact(b.a) : 'DTSTART:' + compact(iso(b.a)), b.entier ? 'DTEND;VALUE=DATE:' + compact(b.b) : 'DTEND:' + compact(iso(b.b)),
      'SUMMARY:' + t(e.titre), e.lieu && 'LOCATION:' + t(e.lieu), e.texte && 'DESCRIPTION:' + t(e.texte), 'END:VEVENT', 'END:VCALENDAR', ''].filter(function (x, i, l) { return x || i === l.length - 1; }).map(plier).join('\r\n');
  }
  function fichier(e) {
    var u = URL.createObjectURL(new Blob([ics(e)], { type: 'text/calendar;charset=utf-8' })), a = document.createElement('a');
    a.href = u; a.download = (e.titre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'match') + '.ics';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
  }

  var ouvert = null;
  function fermer() { if (!ouvert) return; ouvert.m.remove(); ouvert.b.setAttribute('aria-expanded', 'false'); ouvert = null; }
  function basculer(b, e) {
    var deja = ouvert && ouvert.b === b; fermer(); if (deja) return;
    var m = document.createElement('div'); m.className = 'ag-m'; m.setAttribute('role', 'group'); m.setAttribute('aria-label', 'Choisir un agenda');
    [['Google Agenda', google(e)], ['Outlook, compte personnel', outlook(e, 'outlook.live.com')], ['Outlook, compte professionnel', outlook(e, 'outlook.office.com')]].forEach(function (l) {
      var a = document.createElement('a'); a.href = l[1]; a.target = '_blank'; a.rel = 'noopener'; a.textContent = l[0]; a.addEventListener('click', function () { setTimeout(fermer, 0); }); m.appendChild(a);
    });
    var f = document.createElement('button'); f.type = 'button'; f.textContent = 'Apple, Samsung et autres agendas'; f.addEventListener('click', function () { fichier(e); fermer(); }); m.appendChild(f);
    b.parentNode.appendChild(m); b.setAttribute('aria-expanded', 'true'); ouvert = { b: b, m: m };
    /* le menu ne sort pas de l'écran à droite */
    var trop = m.getBoundingClientRect().right - document.documentElement.clientWidth + 8; if (trop > 0) m.style.left = -trop + 'px';
  }
  document.addEventListener('click', function (x) { if (ouvert && !ouvert.b.parentNode.contains(x.target)) fermer(); });
  document.addEventListener('keydown', function (x) { if (x.key === 'Escape' && ouvert) { var b = ouvert.b; fermer(); b.focus(); } });
  window.MTS_AGENDA = {
    basculer: basculer, google: google, outlook: outlook, ics: ics,
    bouton: function (e) {
      var w = document.createElement('span'), b = document.createElement('button'); w.className = 'ag-w'; b.type = 'button'; b.className = 'ag-b'; b.textContent = 'Ajouter à mon agenda'; b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', function () { basculer(b, e); }); w.appendChild(b); return w;
    }
  };
})();
