/* MonTirSportif – site Prov : assiduité des tireurs et participations des clubs (page Classements).
   Lit les participants dans la base (vue resultats_publics) ; date et titre des matchs dans la table matchs de la base.
   Un match compte une seule fois pour un tireur, même s’il a tiré dans deux disciplines.
   Pour un club : une participation = un tireur qui a pris part à un match sous ce club. */
(function () {
  var KEY = 'sb_publishable_K7MWp9iGclMyA-8Yn6VYOg_p5vDq3f7';
  var URL = 'https://jxubyokjdhvrdthnpaze.supabase.co/rest/v1/resultats_publics?select=nom,prenom,club,discipline,categorie,tournoi&ligue=eq.PRO&total=gt.0';

  /* Une ligne par tireur, par arme et par match : les résultats viennent de la base,
     la date et le titre du match de la table matchs (clé : nom du tournoi). */
  function build(dbRows, REF) {
    var ROWS = [];
    dbRows.forEach(function (r) {
      var m = REF.match[r.tournoi];
      if (!m || m.saison !== REF.saison.code || m.classement === false || m.qualificatif === false) return;  /* match exclu des classements, ou non qualificatif comme le régional (colonnes classement et qualificatif de la table matchs) */
      ROWS.push({ match: m.titre, court: m.nom_court || m.titre, date: m.date_debut, fin: m.date_fin || '', dep: m.niveau === 'departemental', nom: r.nom, prenom: r.prenom, club: r.club, arme: REF.discLib(r.discipline), cat: r.categorie || 'Autre',
        para: /^Para-tir/.test((REF.disc[r.discipline] || {}).description || '') });
    });
    return ROWS;
  }

  function run(ROWS, CLUBS, REF) {

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); }
  function cap(p) { return String(p || '').toLowerCase().replace(/(^|[\s\-'])(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }); }  /* Jean Philippe, Pascal-André */
  function nameOf(t) { return t.nom.toUpperCase() + ' ' + cap(t.prenom); }
  function fdate(s) {
    if (/^\d{4}-\d{2}$/.test(s)) return new Date(s + '-01T12:00:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    return new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/^1 /, '1er ');
  }
  function period(m) { return m.fin && m.fin !== m.date ? 'du ' + fdate(m.date) + ' au ' + fdate(m.fin) : fdate(m.date); }
  // Clé d’un club : lettres seulement, sans « de » ni « du » (T.S.A = T S A ; C.T. DE PERTUIS = C.T.Pertuis)
  // Un club = son nom tel qu’il figure dans la table des matchs (noms de la table des partenaires)
  function clubKey(c) { return norm(c); }

  // Sites des clubs, lus dans la base (table clubs, colonne site)
  var SITES = {};
  (CLUBS || []).forEach(function (c) { if (/^https?:\/\//.test(c.site || '')) SITES[clubKey(c.nom)] = c.site; });

  /* ---- Par tireur ---- */
  var box = document.getElementById('assiduite-list');
  if (box) {
    var byKey = {};
    ROWS.forEach(function (r) {
      var key = norm(r.nom + ' ' + r.prenom);
      var t = byKey[key] || (byKey[key] = { nom: r.nom, prenom: r.prenom, club: r.club, matchs: {}, cats: {} });
      var mk = r.date + '|' + r.match;
      var kc = (r.para ? 'p|' : 'a|') + r.cat; (t.cats[kc] = t.cats[kc] || {})[mk] = 1;
      var m = t.matchs[mk] || (t.matchs[mk] = { match: r.match, court: r.court, date: r.date, fin: r.fin || '', armes: [] });
      if (r.arme && m.armes.indexOf(r.arme) < 0) m.armes.push(r.arme);
    });

    var list = Object.keys(byKey).map(function (k) {
      var t = byKey[k];
      var ms = Object.keys(t.matchs).map(function (mk) { return t.matchs[mk]; })
        .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
      /* une seule catégorie par tireur : celle de ses résultats hors para-tir (où tout le monde est en Seniors 1),
         à défaut celle du para-tir ; s'il en a plusieurs, celle du plus grand nombre de matchs */
      var cc = Object.keys(t.cats), hors = cc.filter(function (c) { return c.charAt(0) === 'a'; });
      var cat = (hors.length ? hors : cc).sort(function (a, b) { return Object.keys(t.cats[b]).length - Object.keys(t.cats[a]).length || a.localeCompare(b); })[0].slice(2);
      var armes = []; ms.forEach(function (m) { m.armes.forEach(function (a) { if (armes.indexOf(a) < 0) armes.push(a); }); });
      return { nom: t.nom, prenom: t.prenom, club: t.club, matchs: ms, n: ms.length, cat: cat, armes: armes };
    });
    list.sort(function (a, b) {
      return b.n - a.n || a.nom.localeCompare(b.nom, 'fr') || a.prenom.localeCompare(b.prenom, 'fr');
    });

    var fNom = document.getElementById('as-nom');
    var fReset = document.getElementById('as-reset');
    var nb = document.getElementById('as-nb');

    /* les 10 premiers (et leurs ex æquo, tant que cela tient en 20 lignes), la suite se déplie à la demande ; tout est affiché pendant une recherche.
       L'impression et les PDF restent complets (styles .replie / .suite de la page). */
    var TOP = 10, ouvert = false;
    function libPlus(n) { return ouvert ? 'Réduire aux ' + TOP + ' premiers ▲' : n > 1 ? 'Voir les ' + n + ' suivants ▼' : 'Voir le suivant ▼'; }

    /* colonne cachée à l'écran : l'impression complète et le PDF la reprennent (data-detail, js/pdf-liste.js) */
    function listeMatchs(t) { return '<td hidden>' + esc(t.matchs.map(function (m) { return m.court; }).join(', ')) + '</td>'; }
    /* podium d'une liste déjà triée par nombre de matchs */
    function podium(g) {
      var r = 0, p = null;
      return window.mtsPodium(g.map(function (t, i) { if (t.n !== p) { r = i + 1; p = t.n; } return { rang: r, l1: t.nom.toUpperCase(), l2: nameOf(t).slice(t.nom.length + 1), club: t.club }; }));
    }

    var filtreN = null;  /* null : tous les tireurs ; un nombre : seulement ceux qui ont disputé ce nombre de matchs */
    function renderTireurs() {
      var q = fNom ? norm(fNom.value) : '';
      var rows = list.filter(function (t) { return (!q || norm(t.nom + ' ' + t.prenom).indexOf(q) >= 0) && (filtreN === null || t.n === filtreN); });
      if (!list.length) {
        box.innerHTML = '<p class="tip">Le classement se remplira au fil des matchs.</p>';
        return;
      }
      if (nb) nb.textContent = rows.length + ' tireur' + (rows.length > 1 ? 's' : '') + ' au classement';
      if (!rows.length) {
        box.innerHTML = '<p class="apt-note">Aucun tireur ne correspond à cette recherche.</p>';
        return;
      }
      var coupe = TOP;
      if (list.length > TOP) { while (coupe < list.length && list[coupe].n === list[TOP - 1].n) coupe++; if (coupe > 2 * TOP) coupe = TOP; }
      var suite = q || filtreN !== null ? 0 : Math.max(0, rows.length - coupe), vus = 0;
      var alerte = filtreN === 3 ? '<p class="apt-note" role="note" style="font-weight:600;padding:.6rem .8rem;border-left:4px solid var(--acc,#c8102e)">Il vous manque un match pour la qualification à 4 matchs : venez tirer au match d’Aubagne pour l’obtenir.</p>' : '';
      var h = alerte + (q || filtreN !== null ? '' : podium(list)) + '<div class="apt-table-wrap"><table class="apt' + (suite && !ouvert ? ' replie' : '') + '" id="as-table"><thead><tr>' +
        '<th scope="col">Rang</th><th scope="col">Tireur</th><th scope="col">Club</th><th scope="col">Matchs</th><th scope="col" data-detail hidden>Liste des matchs</th>' +
        '</tr></thead><tbody>';
      var rank = 0, prev = null;
      list.forEach(function (t, i) {
        if (t.n !== prev) { rank = i + 1; prev = t.n; }
        if (rows.indexOf(t) < 0) return;
        vus++;
        h += '<tr class="' + (rank <= 3 ? 'podium' : '') + (suite && vus > coupe ? ' suite' : '') + '"><td>' + window.mtsRang(rank) + '</td><td>' + esc(nameOf(t)) + '</td><td>' + window.mtsClub(t.club) + '</td>' +
          '<td class="ass-n"><button type="button" class="ass-tir-btn ass-match-btn" data-t="' + i + '" aria-haspopup="dialog" title="Voir la liste des matchs">' + t.n + '</button></td>' + listeMatchs(t) + '</tr>';
      });
      h += '</tbody></table></div>' + (suite ? '<p class="cl-plus"><button type="button" class="apt-btn-sec" data-n="' + suite + '" aria-controls="as-table" aria-expanded="' + ouvert + '">' + libPlus(suite) + '</button></p>' : '');
      box.innerHTML = h;
    }

    /* ---- le même classement, catégorie par catégorie : les 3 premiers (et leurs ex æquo, tant que cela tient en 10 lignes), la suite à la demande ---- */
    var catBox = document.getElementById('assiduite-cat'), fCat = document.getElementById('as-cat'), fCNom = document.getElementById('ag-nom'), CO = {}, CATS = [];
    function catNom(c) { return (REF.cat[c] || c) + (REF.cat[c] && REF.cat[c] !== c ? ' · ' + c : ''); }
    function libCat(n, o) { return o ? 'Réduire aux 3 premiers ▲' : n > 1 ? 'Voir les ' + n + ' suivants ▼' : 'Voir le suivant ▼'; }
    if (catBox) {
      CATS = REF.catOrdre.slice(); list.forEach(function (t) { if (CATS.indexOf(t.cat) < 0) CATS.push(t.cat); });
      CATS = CATS.filter(function (c) { return list.some(function (t) { return t.cat === c; }); });
      if (fCat) CATS.forEach(function (c) { var o = document.createElement('option'); o.value = c; o.textContent = catNom(c); fCat.appendChild(o); });
      catBox.addEventListener('click', function (e) {
        var b = e.target.closest('.cl-plus button'); if (!b) return;
        var c = b.getAttribute('data-c'), avant = b.getBoundingClientRect().top;
        CO[c] = !CO[c];
        document.getElementById(b.getAttribute('aria-controls')).classList.toggle('replie', !CO[c]);
        b.setAttribute('aria-expanded', String(CO[c])); b.textContent = libCat(+b.getAttribute('data-n'), CO[c]);
        b.setAttribute('aria-label', b.textContent.replace(/ [▲▼]$/, '') + ' : ' + catNom(c));
        if (!CO[c]) window.scrollBy(0, b.getBoundingClientRect().top - avant);
      });
    }
    function renderCat() {
      if (!catBox) return;
      var q = fCNom ? norm(fCNom.value) : '', c0 = fCat ? fCat.value : '';
      var h = '', vus = 0;
      CATS.forEach(function (c) {
        if (c0 && c !== c0) return;
        var g = list.filter(function (t) { return t.cat === c; }), rank = 0, prev = null, lignes = '', coupe = 3, k = 0;
        while (coupe < g.length && g[coupe].n === g[2].n) coupe++;
        if (coupe > 10) coupe = 3;
        var suite = q ? 0 : Math.max(0, g.length - coupe), id = 'as-cat-' + c.replace(/[^\w-]/g, '_');
        g.forEach(function (t, i) {
          if (t.n !== prev) { rank = i + 1; prev = t.n; }
          if (q && norm(t.nom + ' ' + t.prenom).indexOf(q) < 0) return;
          k++;
          lignes += '<tr class="' + (rank <= 3 ? 'podium' : '') + (suite && k > coupe ? ' suite' : '') + '"><td>' + window.mtsRang(rank) + '</td><td>' + esc(nameOf(t)) + '</td><td>' + window.mtsClub(t.club) + '</td>' +
            '<td>' + esc(t.armes.join(', ')) + '</td><td class="ass-n"><button type="button" class="ass-tir-btn ass-match-btn" data-t="' + list.indexOf(t) + '" aria-haspopup="dialog" title="Voir la liste des matchs">' + t.n + '</button></td>' + listeMatchs(t) + '</tr>';
        });
        if (!k) return;
        vus += k;
        h += '<div class="apt-bloc"><h3 class="apt-cat">' + esc(catNom(c)) + '</h3><span class="apt-note">' + g.length + ' tireur' + (g.length > 1 ? 's' : '') + '</span></div>' +
          (q ? '' : podium(g)) + '<div class="apt-table-wrap"><table class="apt' + (suite && !CO[c] ? ' replie' : '') + '" id="' + esc(id) + '"><thead><tr><th scope="col">Rang</th><th scope="col">Tireur</th><th scope="col">Club</th><th scope="col">Discipline</th><th scope="col">Matchs</th><th scope="col" data-detail hidden>Liste des matchs</th></tr></thead><tbody>' + lignes + '</tbody></table></div>' +
          (suite ? '<p class="cl-plus"><button type="button" class="apt-btn-sec" data-c="' + esc(c) + '" data-n="' + suite + '" aria-controls="' + esc(id) + '" aria-expanded="' + !!CO[c] + '" aria-label="' + esc(libCat(suite, CO[c]).replace(/ [▲▼]$/, '') + ' : ' + catNom(c)) + '">' + libCat(suite, CO[c]) + '</button></p>' : '');
      });
      catBox.innerHTML = h || '<p class="apt-note">Aucun tireur ne correspond à cette recherche.</p>';
      var nc = document.getElementById('ag-nb'); if (nc) nc.textContent = vus + ' tireur' + (vus > 1 ? 's' : '') + ' au classement';
    }

    box.addEventListener('click', function (e) {
      var b = e.target.closest('.cl-plus button'); if (!b) return;
      var avant = b.getBoundingClientRect().top;
      ouvert = !ouvert;
      document.getElementById('as-table').classList.toggle('replie', !ouvert);
      b.setAttribute('aria-expanded', String(ouvert)); b.textContent = libPlus(+b.getAttribute('data-n'));
      if (!ouvert) window.scrollBy(0, b.getBoundingClientRect().top - avant);  /* en repliant, le bouton reste sous le doigt */
    });

    /* fenêtre : liste des matchs d'un tireur, ouverte en touchant son nombre de matchs */
    var mdlg = document.createElement('dialog');
    mdlg.className = 'ass-dlg'; mdlg.id = 'ass-mdlg'; mdlg.setAttribute('aria-labelledby', 'ass-mdlg-t');
    mdlg.innerHTML = '<div class="ass-dlg-head"><h3 id="ass-mdlg-t"></h3><button type="button" class="ass-dlg-x" aria-label="Fermer">×</button></div><ul class="ass-dlg-list ass-list" id="ass-mdlg-l"></ul>';
    document.body.appendChild(mdlg);
    [box, catBox].forEach(function (z) { if (z) z.addEventListener('click', function (e) {
      var bt = e.target.closest('button.ass-match-btn'); if (!bt) return;
      var t = list[+bt.dataset.t];
      document.getElementById('ass-mdlg-t').textContent = nameOf(t) + ' – ' + t.n + ' match' + (t.n > 1 ? 's' : '');
      document.getElementById('ass-mdlg-l').innerHTML = t.matchs.map(function (m) {
        return '<li>' + esc(m.match) + ' – ' + esc(period(m)) +
          (m.armes.length ? ' <span class="ass-armes">· ' + esc(m.armes.join(', ')) + '</span>' : '') + '</li>';
      }).join('');
      if (mdlg.showModal) mdlg.showModal(); else mdlg.setAttribute('open', '');
    }); });
    mdlg.querySelector('.ass-dlg-x').addEventListener('click', function () { mdlg.close(); });
    mdlg.addEventListener('click', function (e) { if (e.target === mdlg) mdlg.close(); });

    if (fNom) fNom.addEventListener('input', renderTireurs);
    if (fReset) fReset.addEventListener('click', function () { if (fNom) fNom.value = ''; filtreN = null; renderX(); renderTireurs(); });
    if (fCNom) fCNom.addEventListener('input', renderCat);
    if (fCat) fCat.addEventListener('change', renderCat);
    var gReset = document.getElementById('ag-reset');
    if (gReset) gReset.addEventListener('click', function () { if (fCNom) fCNom.value = ''; if (fCat) fCat.value = ''; renderCat(); });
    /* boutons « x matchs » : un clic affiche les tireurs qui ont disputé x matchs ; un nouveau clic sur le même bouton revient à tous */
    var boxX = document.getElementById('as-x');
    function renderX() {
      if (!boxX) return;
      var ns = [];
      list.forEach(function (t) { if (ns.indexOf(t.n) < 0) ns.push(t.n); });
      ns.sort(function (a, b) { return a - b; });
      boxX.innerHTML = '<span class="apt-note">Tireurs ayant disputé :</span> ' +
        '<button type="button" class="apt-btn-sec" data-x="all" aria-pressed="' + (filtreN === null) + '">Tous</button> ' +
        ns.map(function (n) { return '<button type="button" class="apt-btn-sec" data-x="' + n + '" aria-pressed="' + (filtreN === n) + '">' + n + ' match' + (n > 1 ? 's' : '') + '</button>'; }).join(' ');
    }
    if (boxX) boxX.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-x]'); if (!b) return;
      var v = b.getAttribute('data-x');
      filtreN = v === 'all' || filtreN === Number(v) ? null : Number(v);
      renderX(); renderTireurs();
    });
    renderX(); renderTireurs(); renderCat();
  }

  /* ---- Par club ---- */
  var clubBox = document.getElementById('assiduite-clubs');
  if (clubBox) {
    var clubs = {}, seen = {};
    ROWS.forEach(function (r) {
      var k = clubKey(r.club);
      if (!k) return;
      var c = clubs[k] || (clubs[k] = { names: {}, tireurs: {}, parts: 0, partsHd: 0, hd: {} });
      c.names[r.club] = (c.names[r.club] || 0) + 1;
      var tk = norm(r.nom + ' ' + r.prenom);
      c.tireurs[tk] = { nom: r.nom, prenom: r.prenom };
      var pk = tk + '|' + r.date + '|' + r.match + '|' + k;
      if (!seen[pk]) { seen[pk] = true; c.parts++;
        if (!r.dep) {  /* détail des participations hors départementaux : les tireurs, match par match */
          c.partsHd++;
          var hk = r.date + '|' + r.match;
          (c.hd[hk] = c.hd[hk] || { match: r.match, date: r.date, fin: r.fin, tireurs: [] }).tireurs.push({ nom: r.nom, prenom: r.prenom });
        }
      }
    });

    var cl = Object.keys(clubs).map(function (k) {
      var c = clubs[k];
      var name = Object.keys(c.names).sort(function (a, b) { return c.names[b] - c.names[a]; })[0];
      var tireurs = Object.keys(c.tireurs).map(function (tk) { return c.tireurs[tk]; })
        .sort(function (a, b) { return a.nom.localeCompare(b.nom, 'fr') || a.prenom.localeCompare(b.prenom, 'fr'); });
      return { key: k, name: name, tireurs: tireurs, parts: c.parts, partsHd: c.partsHd,
        hd: Object.keys(c.hd).sort().map(function (hk) { var h = c.hd[hk]; h.tireurs.sort(function (a, b) { return a.nom.localeCompare(b.nom, 'fr') || a.prenom.localeCompare(b.prenom, 'fr'); }); return h; }) };
    });
    cl.sort(function (a, b) {
      return b.partsHd - a.partsHd || b.parts - a.parts || b.tireurs.length - a.tireurs.length || a.name.localeCompare(b.name, 'fr');
    });

    if (!cl.length) {
      clubBox.innerHTML = '<p class="tip">Le classement par club se remplira au fil des matchs.</p>';
    } else {
      /* les 10 premiers clubs (et leurs ex æquo, tant que cela tient en 20 lignes), la suite à la demande */
      var CTOP = 10, cOuvert = false, cCoupe = CTOP;
      if (cl.length > CTOP) { while (cCoupe < cl.length && cl[cCoupe].partsHd === cl[CTOP - 1].partsHd) cCoupe++; if (cCoupe > 2 * CTOP) cCoupe = CTOP; }
      var cSuite = Math.max(0, cl.length - cCoupe);
      var cLib = function () { return cOuvert ? 'Réduire aux ' + CTOP + ' premiers ▲' : cSuite > 1 ? 'Voir les ' + cSuite + ' suivants ▼' : 'Voir le suivant ▼'; };
      var hc = '<div class="apt-table-wrap"><table class="apt' + (cSuite ? ' replie' : '') + '" id="as-clubs-table"><thead><tr>' +
        '<th scope="col">Rang</th><th scope="col">Club</th><th scope="col">Tireurs</th><th scope="col">Participations</th><th scope="col">Hors départementaux</th>' +
        '</tr></thead><tbody>';
      var rk = 0, pv = null;
      cl.forEach(function (c, i) {
        if (c.partsHd !== pv) { rk = i + 1; pv = c.partsHd; }
        var nomClub = SITES[c.key]
          ? '<a href="' + esc(SITES[c.key]) + '" target="_blank" rel="noopener">' + esc(c.name) + ' ↗</a>'
          : esc(c.name);
        /* tableau des clubs : abréviation, puis nom complet (il sert aussi de légende) */
        if (window.mtsClubAb(c.name) !== c.name) nomClub = '<b>' + esc(window.mtsClubAb(c.name)) + '</b> <span class="club-nom">' + nomClub + '</span>';
        hc += '<tr class="' + (rk <= 3 ? 'podium' : '') + (i >= cCoupe ? ' suite' : '') + '"><td>' + window.mtsRang(rk) + '</td><td>' + nomClub + '</td>' +
          '<td class="ass-n"><button type="button" class="ass-tir-btn" data-club="' + i + '" aria-haspopup="dialog" title="Voir la liste des tireurs">' + c.tireurs.length + '</button></td>' +
          '<td class="ass-n">' + c.parts + '</td><td class="ass-n">' + (c.partsHd ? '<button type="button" class="ass-tir-btn" data-club="' + i + '" data-hd="1" aria-haspopup="dialog" title="Voir le détail, match par match">' + c.partsHd + '</button>' : '0') + '</td></tr>';
      });
      hc += '</tbody></table></div>' +
        (cSuite ? '<p class="cl-plus"><button type="button" class="apt-btn-sec" aria-controls="as-clubs-table" aria-expanded="false">' + cLib() + '</button></p>' : '') +
        '<dialog class="ass-dlg" id="ass-dlg" aria-labelledby="ass-dlg-t">' +
        '<div class="ass-dlg-head"><h3 id="ass-dlg-t"></h3><button type="button" class="ass-dlg-x" aria-label="Fermer">×</button></div>' +
        '<ul class="ass-dlg-list" id="ass-dlg-l"></ul></dialog>';
      var pr = 0, pn = null;
      hc = window.mtsPodium(cl.filter(function (c) { return c.partsHd > 0; }).map(function (c, i) { if (c.partsHd !== pn) { pr = i + 1; pn = c.partsHd; } return { rang: pr, club: c.name }; })) + hc;
      clubBox.innerHTML = hc;

      /* impression complète : le tableau, puis le détail hors départementaux de chaque club */
      var fc = document.getElementById('ac-form');
      if (fc) fc.pdfExtra = function () {
        var lignes = [];
        cl.forEach(function (c) { c.hd.forEach(function (h, j) {
          lignes.push([j ? '' : window.mtsClubAb(c.name) + ' (' + c.partsHd + ')', h.match, period(h), String(h.tireurs.length), h.tireurs.map(nameOf).join(', ')]);
        }); });
        return lignes.length ? [{ heading: 'Détail des participations hors départementaux', headers: ['Club', 'Match', 'Date', 'Tireurs', 'Noms'], rows: lignes }] : [];
      };

      var dlg = document.getElementById('ass-dlg');
      var dt = document.getElementById('ass-dlg-t');
      var dl = document.getElementById('ass-dlg-l');
      clubBox.addEventListener('click', function (e) {
        var p = e.target.closest('.cl-plus button');
        if (p) {
          var avant = p.getBoundingClientRect().top;
          cOuvert = !cOuvert;
          document.getElementById('as-clubs-table').classList.toggle('replie', !cOuvert);
          p.setAttribute('aria-expanded', String(cOuvert)); p.textContent = cLib();
          if (!cOuvert) window.scrollBy(0, p.getBoundingClientRect().top - avant);
          return;
        }
        var b = e.target.closest('button.ass-tir-btn');
        if (!b) return;
        var c = cl[+b.dataset.club];
        if (b.dataset.hd) {
          dt.textContent = c.name + ' – ' + c.partsHd + ' participation' + (c.partsHd > 1 ? 's' : '') + ' hors départementaux';
          dl.innerHTML = c.hd.map(function (h) {
            return '<li class="ass-hd"><b>' + esc(h.match) + '</b> <span class="ass-armes">' + esc(period(h)) + ' · ' + h.tireurs.length + ' tireur' + (h.tireurs.length > 1 ? 's' : '') + '</span><br>' + h.tireurs.map(function (t) { return esc(nameOf(t)); }).join(', ') + '</li>';
          }).join('');
          dlg.showModal(); dl.scrollTop = 0;
          return;
        }
        dt.textContent = c.name + ' – ' + c.tireurs.length + ' tireur' + (c.tireurs.length > 1 ? 's' : '');
        dl.innerHTML = c.tireurs.map(function (t) { return '<li>' + esc(nameOf(t)) + '</li>'; }).join('');
        dlg.showModal();
      });
      dlg.querySelector('.ass-dlg-x').addEventListener('click', function () { dlg.close(); });
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    }
  }
  }

  Promise.all([window.mtsRef(), window.MTS_SB.getTout(URL.replace(window.MTS_SB.BASE, '')),
      window.MTS_SB.get('clubs?select=nom,site&site=not.is.null').catch(function () { return []; })])
    .then(function (r) { run(build(r[1], r[0]), r[2], r[0]); })
    .catch(function () {
      var b = document.getElementById('assiduite-list'); if (b) b.innerHTML = '<p class="apt-note">Résultats indisponibles pour le moment.</p>';
    });
})();
