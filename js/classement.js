/* MonTirSportif – site Prov : classement sportif des tireurs.
   Lit tous les résultats publiés (vue resultats_publics de la base Matchs en Provence),
   puis classe les tireurs par discipline et par catégorie (disciplines et catégories lues dans la base) sur la somme de leurs meilleurs scores
   (saisons.scores_retenus ; à égalité : meilleur score). Un match non qualificatif (matchs.qualificatif = faux : le régional) ne compte pas dans le
   quota (saisons.finale_matchs_min ; exceptions par discipline, comme la vitesse : table classement_regles), mais son score peut être retenu. Quota non atteint : non qualifié (NQ), affiché après les classés, sans rang. Colonnes : rang, tireur (club dessous), total (moyenne dessous), puis un score par match ; le nombre de matchs est sous le rang, en rouge. */
(function () {
  var KEY = 'sb_publishable_K7MWp9iGclMyA-8Yn6VYOg_p5vDq3f7';
  var URL = 'https://jxubyokjdhvrdthnpaze.supabase.co/rest/v1/resultats_publics?select=nom,prenom,club,discipline,categorie,tournoi,total&ligue=eq.PRO&total=gt.0';
  var ORDER = [], LABEL = {}, REF = null, MIN_FINALE = null, FINALE_N = null, RETENUS = null;  /* règles de la finale : table saisons ; vides = pas encore fixées */  /* remplis depuis la base (js/mts-ref.js) */
  var GROUPES = [], REGLES = [];
  var box = document.getElementById('tables');
  if (!box) return;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function norm(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  /* décimale seulement si nécessaire : 17 au pistolet, 600,1 à la carabine */
  function fmt(n, dec) { return dec === false && n % 1 === 0 ? String(n) : n.toFixed(1).replace('.', ','); }
  function cap(p) { return String(p || '').toLowerCase().replace(/(^|[\s\-'])(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }); }  /* Jean Philippe, Pascal-André */
  function nameOf(t) { return t.nom.toUpperCase() + ' ' + cap(t.prenom); }
  function court(t) { var m = REF && REF.match[t]; return (m && (m.nom_court || m.titre)) || t; }  /* nom court lu dans la table matchs */

  /* règle d'une discipline : son exception (table classement_regles), sinon celle de la saison */
  function regle(d) { var e = REGLES.filter(function (x) { return x.discipline === d; })[0]; return e ? { min: e.matchs_min, ret: e.scores_retenus } : { min: MIN_FINALE, ret: RETENUS }; }
  function qualificatif(x) { var m = REF.match[x]; return !m || m.qualificatif !== false; }

  function start(rows) {
    /* ordre des matchs : par date (table matchs), puis les autres par ordre alphabétique */
    var tournois = [];
    rows.forEach(function (r) { if (tournois.indexOf(r.tournoi) < 0) tournois.push(r.tournoi); });
    tournois.sort(function (a, b) {
      var da = REF.match[a] ? REF.match[a].date_debut : '9999', db = REF.match[b] ? REF.match[b].date_debut : '9999';
      return da < db ? -1 : da > db ? 1 : a.localeCompare(b, 'fr');
    });
    /* tireur x discipline x catégorie */
    var G = {};
    rows.forEach(function (r) {
      var k = r.disc + '|' + r.cat + '|' + norm(r.nom + ' ' + r.prenom);
      var t = G[k] || (G[k] = { disc: r.disc, cat: r.cat, nom: r.nom, prenom: r.prenom, club: r.club, sc: {} });
      if (t.sc[r.tournoi] == null || r.total > t.sc[r.tournoi]) t.sc[r.tournoi] = r.total;
      if (r.club) t.club = r.club;
    });
    var L = Object.keys(G).map(function (k) {
      var t = G[k], xs = Object.keys(t.sc), R = regle(t.disc);
      t.n = xs.filter(qualificatif).length;  /* matchs qualificatifs */
      t.qual = !(R.min > 0) || t.n >= R.min;
      /* meilleurs scores retenus, régional compris (à score égal, le match qualificatif d'abord) */
      var ret = xs.sort(function (a, b) { return t.sc[b] - t.sc[a] || qualificatif(b) - qualificatif(a); });
      if (R.ret > 0) ret = ret.slice(0, R.ret);
      t.ret = {}; ret.forEach(function (x) { t.ret[x] = 1; });
      t.best = t.sc[ret[0]]; t.tot = Math.round(ret.reduce(function (s, x) { return s + t.sc[x]; }, 0) * 10) / 10; t.moy = t.tot / ret.length;
      return t;
    }).filter(function (t) { return t.n > 0; });  /* seulement le régional : pas encore dans le circuit */

    var REGLE = MIN_FINALE > 0 && FINALE_N > 0;  /* sans règle fixée pour la saison : pas de finale affichée */
    if (!REGLE) Array.prototype.forEach.call(document.querySelectorAll('[data-finale-min],[data-finale-places]'), function (e) { var b = e.closest('p,li'); if (b) b.style.display = 'none'; });
    if (!(MIN_FINALE > 0 && RETENUS > 0)) Array.prototype.forEach.call(document.querySelectorAll('[data-retenus]'), function (e) { var b = e.closest('p,li'); if (b) b.style.display = 'none'; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-retenus]'), function (e) { e.textContent = RETENUS; });
    /* exceptions : « (2 en vitesse) », seulement pour les disciplines tirées cette saison */
    function exceptions(champ, defaut) {
      var par = {}; REGLES.forEach(function (x) { if (x[champ] !== defaut && rows.some(function (r) { return r.disc === x.discipline; })) { var l = x.libelle || REF.discLib(x.discipline), p = par[x[champ]] = par[x[champ]] || []; if (p.indexOf(l) < 0) p.push(l); } });
      return Object.keys(par).map(function (n) { return n + ' en ' + par[n].sort().join(' et '); }).join(' ; ');
    }
    [['[data-exc-min]', exceptions('matchs_min', MIN_FINALE)], ['[data-exc-ret]', exceptions('scores_retenus', RETENUS)]].forEach(function (x) {
      Array.prototype.forEach.call(document.querySelectorAll(x[0]), function (e) { e.textContent = x[1] ? ' (' + x[1] + ')' : ''; });
    });
    var fPdf = document.getElementById('form'), xm = exceptions('matchs_min', MIN_FINALE), xr = exceptions('scores_retenus', RETENUS);
    if (MIN_FINALE > 0 && RETENUS > 0) fPdf.setAttribute('data-pdf-note', 'Total des ' + RETENUS + ' meilleurs scores' + (xr ? ' (' + xr + ')' : '') + ', régional compris. Entre parenthèses : score non retenu. NQ : non qualifié, moins de ' + MIN_FINALE + ' matchs qualificatifs hors régional' + (xm ? ' (' + xm + ')' : '') + '.');
    /* règles de la finale (table saisons) dans les textes de la page */
    Array.prototype.forEach.call(document.querySelectorAll('[data-finale-min]'), function (e) { e.textContent = MIN_FINALE; });
    /* finale : seules les disciplines qui ont des groupes (table finale_groupes) ; sans aucun groupe, toutes.
       Places : celles du groupe si elles sont fixées, sinon celles de la saison. */
    function enFinale(w) { return !GROUPES.length || GROUPES.some(function (g) { return g.discipline === w; }); }
    function places(w, c) { var g = groupeDe(w, c); return (g && g.places) || FINALE_N; }
    Array.prototype.forEach.call(document.querySelectorAll('[data-finale-places]'), function (e) {
      var par = {}, ordre = [];
      GROUPES.forEach(function (g) { var n = g.places || FINALE_N, d = REF.discLib(g.discipline); if (!par[d]) { par[d] = []; ordre.push(d); } if (par[d].indexOf(n) < 0) par[d].push(n); });
      var tous = GROUPES.map(function (g) { return g.places || FINALE_N; }), memes = tous.every(function (n) { return n === tous[0]; });
      e.textContent = memes ? (tous[0] || FINALE_N) + ' au maximum' : ordre.length ? ordre.sort().map(function (d) { return par[d].sort().join(' ou ') + ' en ' + d.charAt(0).toLowerCase() + d.slice(1); }).join(', ') : FINALE_N;
    });

    /* règlement : disciplines de la finale et matchs qualificatifs, lus dans la base */
    function enListe(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1]; }
    var dF = GROUPES.map(function (g) { return g.discipline; }).filter(function (d, i, a) { return a.indexOf(d) === i; }).sort();
    if (dF.length) Array.prototype.forEach.call(document.querySelectorAll('[data-finale-disc]'), function (e) { e.textContent = enListe(dF.map(REF.discLib)); });
    var mq = tournois.filter(qualificatif), zq = document.querySelector('[data-qualif]');
    if (zq && mq.length) { zq.querySelector('[data-qualif-liste]').textContent = enListe(mq.map(court)); zq.hidden = false; }

    /* chiffres clés */
    var kp = document.getElementById('kpis');
    if (kp) {
      var tireurs = {}; L.forEach(function (t) { tireurs[norm(t.nom + ' ' + t.prenom)] = 1; });
      var cats = {}; L.forEach(function (t) { cats[t.disc + '|' + t.cat] = 1; });
      kp.innerHTML =
        '<div class="apt-kpi"><b>' + Object.keys(tireurs).length + '</b><span>tireurs ayant disputé un match</span></div>' +
        '<div class="apt-kpi j"><b>' + tournois.length + '</b><span>match' + (tournois.length > 1 ? 's' : '') + ' pris en compte</span></div>' +
        '<div class="apt-kpi"><b>' + Object.keys(cats).length + '</b><span>classements (discipline × catégorie)</span></div>' +
        (REGLE ? '<div class="apt-kpi j"><b>' + L.filter(function (t) { return t.qual && enFinale(t.disc); }).length + '</b><span>qualifications pour la finale (' + MIN_FINALE + ' matchs qualificatifs ou plus)</span></div>' : '');
    }

    /* filtres */
    var fNom = document.getElementById('f-nom'), fDisc = document.getElementById('f-disc'), fCat = document.getElementById('f-cat'), fClub = document.getElementById('f-club');
    var DORD = REF.discOrdre.slice(); L.forEach(function (t) { if (DORD.indexOf(t.disc) < 0) DORD.push(t.disc); });
    var DPRES = DORD.filter(function (d) { return L.some(function (t) { return t.disc === d; }); });
    function dNom(d) { return REF.discLib(d); }  /* « Carabine 10 m (104) » */
    DPRES.forEach(function (d) { var o = document.createElement('option'); o.value = d; o.textContent = dNom(d); fDisc.appendChild(o); });
    ORDER.forEach(function (c) {
      if (!L.some(function (t) { return t.cat === c; })) return;
      var o = document.createElement('option'); o.value = c; o.textContent = (LABEL[c] || c) + (LABEL[c] && LABEL[c] !== c ? ' · ' + c : ''); fCat.appendChild(o);
    });
    L.forEach(function (t) { if (t.cat && ORDER.indexOf(t.cat) < 0) { ORDER.push(t.cat); var o = document.createElement('option'); o.value = t.cat; o.textContent = t.cat; fCat.appendChild(o); } });
    var clubs = {}; L.forEach(function (t) { if (t.club) clubs[t.club] = 1; });
    window.mtsClubListe(Object.keys(clubs)).forEach(function (c) { var o = document.createElement('option'); o.value = c.v; o.textContent = c.t; fClub.appendChild(o); });

    /* classement : les 3 premiers de chaque tableau, la suite se déplie à la demande (OUVERTS : tableaux dépliés).
       Avec une recherche par nom ou par club, tout est affiché. L'impression et les PDF restent complets. */
    var OUVERTS = {};
    function libPlus(n, ouvert) { return ouvert ? 'Réduire aux 3 premiers ▲' : n > 1 ? 'Voir les ' + n + ' suivants ▼' : 'Voir le suivant ▼'; }
    /* regroupements de la finale (table finale_groupes) : ils ne touchent pas aux classements, qui restent par catégorie.
       Une catégorie sans groupe tire seule. */
    function groupes(w) { return GROUPES.filter(function (g) { return g.discipline === w; }).sort(function (a, b) { return a.ordre - b.ordre; }); }
    function groupeDe(w, c) { return groupes(w).filter(function (g) { return g.categories.indexOf(c) >= 0; })[0]; }
    function ordreFinale(w) {  /* catégories dans l'ordre des groupes, puis les autres */
      var o = []; groupes(w).forEach(function (g) { ORDER.forEach(function (c) { if (g.categories.indexOf(c) >= 0) o.push(c); }); });
      return o.concat(ORDER.filter(function (c) { return o.indexOf(c) < 0; }));
    }
    function nbFinalistes(w, c) { return Math.min(places(w, c), L.filter(function (t) { return t.disc === w && t.cat === c && t.qual; }).length); }
    function tableFinales(disc) {
      var lignes = '';
      DPRES.forEach(function (w) {
        if (disc !== 'Tous' && w !== disc) return;
        groupes(w).forEach(function (g) {
          var cs = ORDER.filter(function (c) { return g.categories.indexOf(c) >= 0 && nbFinalistes(w, c); });
          if (!cs.length) return;
          var n = cs.reduce(function (s, c) { return s + nbFinalistes(w, c); }, 0);
          lignes += '<tr><td class="fg-nom"><b>' + esc(g.nom) + '</b></td><td>' + esc(dNom(w)) + '</td><td>' + cs.map(function (c) { return esc(LABEL[c] || c) + ' (' + nbFinalistes(w, c) + ')'; }).join(', ') + '</td><td>' + n + '</td></tr>';
        });
      });
      return lignes && '<div class="apt-bloc"><h3 class="apt-cat">Les finales et leurs regroupements</h3></div><div class="apt-table-wrap"><table class="apt fg"><thead><tr><th scope="col">Finale</th><th scope="col">Discipline</th><th scope="col">Catégories (finalistes)</th><th scope="col">Total</th></tr></thead><tbody>' + lignes + '</tbody></table></div>';
    }
    /* lignes toujours visibles : les 3 premiers rangs, et au moins 3 lignes même s'il y a peu de classés */
    function haut(t) { return (t.rang && t.rang <= 3) || t.pos <= 3; }
    function tables(q, disc, cat, club, fin) {
      var out = '', shown = 0;
      /* discipline par discipline (ordre des codes), puis catégorie par catégorie */
      DPRES.forEach(function (w) {
        if ((disc !== 'Tous' && w !== disc) || (fin && !enFinale(w))) return;
        (fin ? ordreFinale(w) : ORDER).forEach(function (c) {
          if (cat !== 'Toutes' && c !== cat) return;
          var group = L.filter(function (t) { return t.cat === c && t.disc === w && (t.qual || !fin); })
            .sort(function (a, b) { return b.qual - a.qual || b.tot - a.tot || b.best - a.best || a.nom.localeCompare(b.nom, 'fr'); });
          if (!group.length) return;
          var rank = 0, prev = null;
          group.forEach(function (t, i) { var key = t.tot + '|' + t.best; if (key !== prev) { rank = i + 1; prev = key; } t.rang = t.qual ? rank : 0; t.pos = i + 1; });
          var vis = group.filter(function (t) { return (club === 'Tous' || t.club === club) && (!q || norm(t.nom + ' ' + t.prenom).indexOf(q) >= 0); });
          if (!vis.length) return;
          shown += vis.length;
          /* seulement les matchs où au moins un tireur de ce tableau (discipline et catégorie) a participé, et décimales ou non */
          var tw = tournois.filter(function (x) { return group.some(function (t) { return t.sc[x] != null; }); });
          var dec = group.some(function (t) { return Object.keys(t.sc).some(function (x) { return t.sc[x] % 1; }); });
          var cle = w + '|' + c, suite = fin || q || club !== 'Tous' ? 0 : vis.filter(function (t) { return !haut(t); }).length, id = 'cl-t-' + (w + '-' + c).replace(/[^\w-]/g, '_');
          out += '<div class="apt-bloc"><h3 class="apt-cat">' + esc(LABEL[c] || c) + (LABEL[c] && LABEL[c] !== c ? ' · ' + esc(c) : '') + '</h3><h4 class="apt-arme">' + esc(dNom(w)) + '</h4>' + (fin && groupeDe(w, c) && groupeDe(w, c).categories.length > 1 ? ' <span class="fg-tag">Finale ' + esc(groupeDe(w, c).nom) + '</span>' : '') +
            '<button type="button" class="cl-pe-btn" aria-haspopup="dialog" aria-label="' + esc('Plein écran : ' + (LABEL[c] || c) + ', ' + dNom(w)) + '"></button></div>' +
            (fin || q || club !== 'Tous' ? '' : window.mtsPodium(group.map(function (t) { return { rang: t.rang, l1: t.nom.toUpperCase(), l2: cap(t.prenom), club: window.mtsClubAb(t.club), val: fmt(t.tot, dec) }; }))) +
            '<div class="apt-table-wrap"><table class="apt cl' + (suite && !OUVERTS[cle] ? ' replie' : '') + '"' + (suite ? ' id="' + esc(id) + '"' : '') + '><thead><tr><th scope="col">Rang<span class="sr-only"> (matchs)</span></th><th scope="col">Tireur<span class="sr-only"> – club</span></th><th scope="col">Total<span class="sr-only"> / </span><span class="cl-s">moyenne</span></th>' +
            tw.map(function (x) { return '<th scope="col" data-detail>' + esc(court(x)) + (qualificatif(x) ? '' : '<span class="sr-only"> – </span><span class="cl-s">bonus</span>') + '</th>'; }).join('') + '</tr></thead><tbody>';
          vis.forEach(function (t) {
            var cls = fin ? (t.pos <= places(w, c) ? 'fin-in' + (t.rang <= 3 ? ' podium' : '') : 'fin-rep') + (t.pos === places(w, c) + 1 ? ' fin-sep' : '') : (t.rang && t.rang <= 3 ? 'podium' : '') + (haut(t) ? '' : ' suite') + (t.qual ? '' : ' cl-nq') + (!t.qual && t.pos > 1 && group[t.pos - 2].qual ? ' cl-nq1' : '');
            out += '<tr class="' + cls + '"><td>' + (t.rang ? window.mtsRang(t.rang) : '<abbr class="cl-nqt" title="Non qualifié">NQ</abbr>') + '<span class="sr-only"> – </span><span class="rg-n" title="' + t.n + (t.n > 1 ? ' matchs qualificatifs' : ' match qualificatif') + '">' + t.n + '<span class="sr-only"> match' + (t.n > 1 ? 's' : '') + '</span></span></td><td>' + esc(nameOf(t)) + (t.club ? '<span class="sr-only"> – </span><span class="cl-s">' + window.mtsClub(t.club) + '</span>' : '') + '</td>' +
              '<td class="tot best">' + fmt(t.tot, dec) + '<span class="sr-only"> / </span><span class="cl-s">' + fmt(t.moy, dec) + '</span></td>' +
              tw.map(function (x) { return t.sc[x] == null ? '<td class="vide">–</td>' : t.ret[x] ? '<td class="cl-ret">' + fmt(t.sc[x], dec) + '</td>' : '<td class="cl-non" title="Score non retenu"><span class="sr-only">(</span><s>' + fmt(t.sc[x], dec) + '</s><span class="sr-only">)</span></td>'; }).join('') + '</tr>';
          });
          out += '</tbody></table></div>' + (suite ? '<p class="cl-plus"><button type="button" class="apt-btn-sec" data-cle="' + esc(cle) + '" data-n="' + suite + '" aria-controls="' + esc(id) + '" aria-expanded="' + (OUVERTS[cle] ? 'true' : 'false') + '" aria-label="' + esc(libPlus(suite, OUVERTS[cle]).replace(/ [▲▼]$/, '') + ' : ' + (LABEL[c] || c) + ', ' + dNom(w)) + '">' + libPlus(suite, OUVERTS[cle]) + '</button></p>' : '');
        });
      });
      return { out: out, shown: shown };
    }
    var fbox = document.getElementById('finale-tables');
    function render() {
      var q = norm(fNom.value), disc = fDisc.value, cat = fCat.value, club = fClub.value;
      var r = tables(q, disc, cat, club);
      box.innerHTML = r.out || '<p class="apt-note">Aucun tireur ne correspond à ces critères.</p>';
      document.getElementById('nb').textContent = r.shown + (r.shown > 1 ? ' lignes au classement' : ' ligne au classement');
      if (fbox && !REGLE) fbox.innerHTML = '<p class="apt-note">Les règles de la finale ne sont pas encore fixées pour cette saison.</p>';
      else if (fbox) {
        var fr = tables(q, disc, cat, club, true);
        fbox.innerHTML = (fr.out && !q && cat === 'Toutes' && club === 'Tous' ? tableFinales(disc) : '') + fr.out || '<p class="apt-note">Aucun tireur n’a encore disputé ' + MIN_FINALE + ' matchs qualificatifs dans une même discipline' + (q || disc !== 'Tous' || cat !== 'Toutes' || club !== 'Tous' ? ' pour ces critères' : '') + '.</p>';
        var fn = document.getElementById('finale-nb'); if (fn) fn.textContent = fr.shown + ' qualification' + (fr.shown > 1 ? 's' : '') + ' (tireur × discipline) affichée' + (fr.shown > 1 ? 's' : '');
      }
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('.cl-plus button'); if (!b) return;
      var cle = b.getAttribute('data-cle'), t = document.getElementById(b.getAttribute('aria-controls')), o = !OUVERTS[cle], n = +b.getAttribute('data-n');
      var avant = b.getBoundingClientRect().top;
      OUVERTS[cle] = o; t.classList.toggle('replie', !o);
      b.setAttribute('aria-expanded', o ? 'true' : 'false'); b.textContent = libPlus(n, o);
      b.setAttribute('aria-label', libPlus(n, o).replace(/ [▲▼]$/, '') + b.getAttribute('aria-label').replace(/^.*? : /, ' : '));
      if (!o) window.scrollBy(0, b.getBoundingClientRect().top - avant);  /* en repliant, le bouton reste sous le doigt */
    });
    pleinEcran();
    var form = document.getElementById('form');
    form.addEventListener('input', render);
    form.addEventListener('change', render);
    document.getElementById('f-reset').addEventListener('click', function () { form.reset(); render(); });
    render();
  }

  /* Téléphone : un tableau en plein écran, complet (sans « Voir les suivants »).
     Plein écran du navigateur quand il existe ; sinon (iPhone) le tableau couvre toute la page. */
  function pleinEcran() {
    var vue = null, bouton = null, caches = [], natif = false;
    function fermer() {
      if (!vue) return;
      vue.remove(); vue = null;
      caches.forEach(function (e) { e.inert = false; }); caches = [];
      document.documentElement.classList.remove('cl-pe-on');
      if (natif && document.fullscreenElement) document.exitFullscreen().catch(function () {});
      natif = false;
      if (bouton && bouton.isConnected) bouton.focus({ preventScroll: true });
    }
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.cl-pe-btn'); if (!b || vue) return;
      var bloc = b.closest('.apt-bloc'), wrap = bloc.nextElementSibling;
      while (!wrap.classList.contains('apt-table-wrap')) wrap = wrap.nextElementSibling;  /* le podium est entre les deux */
      var titre = bloc.cloneNode(true), tab = wrap.cloneNode(true), t = tab.querySelector('table');
      titre.querySelector('.cl-pe-btn').remove(); t.removeAttribute('id'); t.classList.remove('replie');
      bouton = b;
      vue = document.createElement('div'); vue.className = 'cl-pe'; vue.setAttribute('role', 'dialog'); vue.setAttribute('aria-modal', 'true');
      vue.setAttribute('aria-label', b.getAttribute('aria-label'));
      var tete = document.createElement('div'); tete.className = 'cl-pe-tete';
      var x = document.createElement('button'); x.type = 'button'; x.className = 'cl-pe-x'; x.textContent = 'Fermer ✕'; x.addEventListener('click', fermer);
      tete.appendChild(titre); tete.appendChild(x); vue.appendChild(tete); vue.appendChild(tab);
      caches = Array.prototype.filter.call(document.body.children, function (n) { return !n.inert; });
      caches.forEach(function (n) { n.inert = true; });
      document.body.appendChild(vue); document.documentElement.classList.add('cl-pe-on'); x.focus();
      var de = document.documentElement, v = vue;
      if (de.requestFullscreen) de.requestFullscreen().then(function () { if (vue === v) natif = true; else if (document.fullscreenElement) document.exitFullscreen(); }).catch(function () {});
    });
    document.addEventListener('fullscreenchange', function () { if (natif && !document.fullscreenElement) fermer(); });  /* touche Retour d'Android */
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fermer(); });
  }

  Promise.all([window.mtsRef(), window.MTS_SB.getTout(URL.replace(window.MTS_SB.BASE, '')),
    window.MTS_SB.get('finale_groupes?select=saison,discipline,ordre,nom,categories,places').catch(function () { return []; }),
    window.MTS_SB.get('classement_regles?select=saison,discipline,matchs_min,scores_retenus,libelle')])
    .then(function (r) {
      REF = r[0];
      REGLES = r[3].filter(function (x) { return x.saison === REF.saison.code; });
      GROUPES = r[2].filter(function (g) { return g.saison === REF.saison.code; });
      MIN_FINALE = REF.saison.finale_matchs_min; FINALE_N = REF.saison.finale_places; RETENUS = REF.saison.scores_retenus;
      ORDER = REF.catOrdre.slice(); LABEL = REF.cat;
      start(r[1].filter(function (x) { var m = REF.match[x.tournoi]; return x.total != null && m && m.saison === REF.saison.code && m.classement !== false; }).map(function (x) {
        return { nom: x.nom || '', prenom: x.prenom || '', club: x.club || '', disc: x.discipline, cat: x.categorie || 'Autre', tournoi: x.tournoi || 'Match', total: Number(x.total) };
      }));
    })
    .catch(function () { box.innerHTML = '<p class="apt-note">Classement indisponible pour le moment.</p>'; });
})();
