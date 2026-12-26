/* MonTirSportif – site Prov : mode administrateur des inscriptions (inscription-admin.html).
   Voit et corrige tous les matchs, toutes les séries et tous les tireurs inscrits.
   Accès : compte MonTirSportif inscrit dans la liste des administrateurs. La vérification est faite par la fonction
   insc-admin, à chaque demande ; cette page passe par le pont du guide, où se trouve la connexion.
   Chargé avant inscriptions.js, qui lui donne ses outils (O). */
window.mtsInscAdmin = function (O) {
  'use strict';
  var GUIDE = 'https://guide.montirsportif.com', ESPACE = GUIDE + '/mon-espace.html';
  var zone = O.zone, esc = O.esc, le = O.le, h = O.h, pl = O.pl, $ = function (i) { return document.getElementById(i); };
  var M = [], email = '', vue = (/^#(matchs|series|tireurs)$/.exec(location.hash) || [])[1] || 'matchs', filtre = { q: '', etat: 'tous' }, ouvert = null, connecte = false;

  /* ---- pont vers le guide ---- */
  var cadre = document.createElement('iframe'), attente = {}, n = 0, pret;
  cadre.hidden = true; cadre.title = 'Connexion au compte MonTirSportif'; cadre.src = GUIDE + '/admin-pont.html';
  var P = new Promise(function (ok) { pret = ok; });
  window.addEventListener('message', function (e) {
    var m = e.data; if (e.origin !== GUIDE || e.source !== cadre.contentWindow || !m || m.mts !== 'adm') return;
    if (m.pret) { pret(); return; }
    if (attente[m.n]) { attente[m.n](m); delete attente[m.n]; }
  });
  document.body.appendChild(cadre);
  function delai(p, ms) { return Promise.race([p, new Promise(function (_, ko) { setTimeout(function () { ko(new Error('Le service ne répond pas. Vérifiez le réseau et réessayez.')); }, ms); })]); }
  function demander(corps, affiche) {
    return delai(P, 15000).then(function () {
      var k = ++n;
      return delai(new Promise(function (ok) { attente[k] = ok; cadre.contentWindow.postMessage({ mts: 'adm', n: k, corps: corps, affiche: affiche }, GUIDE); }), 60000);
    }).then(function (r) {
      if (r.code === 200) return r.d;
      if (r.code === 401) { var avant = connecte; connecte = false; accueil('connexion'); throw new Error(avant ? 'Votre connexion a pris fin. Connectez-vous à nouveau.' : 'Aucun compte n’est connecté sur cet appareil pour le moment.'); }
      if (r.code === 403) { connecte = false; accueil('acces'); throw new Error('Ce compte n’est pas administrateur.'); }
      throw new Error(r.code ? (r.d && r.d.erreur) || 'Service indisponible. Réessayez plus tard.' : 'Pas de connexion. Vérifiez le réseau et réessayez.');
    });
  }
  function accueil(cas) {
    zone.innerHTML = '<div class="card"><h2>' + (cas === 'acces' ? 'Accès réservé' : 'Connectez-vous') + '</h2><p>' + (cas === 'acces' ? 'Le compte connecté sur cet appareil n’est pas administrateur des matchs. Dans Mon espace, déconnectez-vous, puis utilisez l’adresse d’un administrateur.'
      : 'Cette page est réservée aux administrateurs de MonTirSportif. Connectez-vous à votre compte dans Mon espace, puis revenez ici.') +
      '</p><p class="m-acts"><a class="cal-b" href="' + ESPACE + '" target="_blank" rel="noopener">Ouvrir Mon espace (nouvel onglet)</a> <button type="button" class="ics" id="ad-re">J’ai fini, vérifier</button></p></div>';
    $('ad-re').addEventListener('click', function () { O.occuper(this, charger); });
  }
  function charger() {
    return demander({ action: 'tout' }).then(function (d) { M = d.matchs; email = d.email; connecte = true; dessiner(); });
  }
  function agir(action, id, p, texte) { return demander({ action: action, id: id, p: p || {} }).then(charger).then(function () { O.message(texte, true); }); }

  /* ---- lecture ---- */
  function fini(m) { return !m.series.some(function (s) { return !s.passee; }); }
  function etats(m) {
    var o = [];
    if (m.masquee) o.push('Masqué'); if (!m.confirmee) o.push('En attente de confirmation'); if (fini(m)) o.push('Terminé'); else o.push(m.inscriptible ? 'Inscriptions ouvertes' : 'Inscriptions fermées');
    if (m.prive) o.push('Privé'); return o;
  }
  var ETATS = [['tous', 'Tous', function () { return true; }], ['avenir', 'À venir', function (m) { return !fini(m); }], ['finis', 'Terminés', fini], ['ouverts', 'Inscriptions ouvertes', function (m) { return m.inscriptible && !m.masquee && !fini(m); }],
    ['fermes', 'Inscriptions fermées', function (m) { return !m.inscriptible && !fini(m); }], ['prives', 'Privés', function (m) { return m.prive; }], ['masques', 'Masqués', function (m) { return m.masquee; }], ['attente', 'En attente de confirmation', function (m) { return !m.confirmee; }]];
  function net(t) { return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function contient(l) { var t = net(l.join(' ')); return net(filtre.q).split(/\s+/).every(function (x) { return t.indexOf(x) >= 0; }); }
  function champsMatch(m) { return [m.titre, m.club, m.lieu, m.code_postal, m.ville, m.contact, m.email].filter(Boolean); }
  function serie(m, id) { return m.series.filter(function (s) { return s.id === id; })[0]; }
  function quand(s) { return le(s.jour, true) + ' ' + s.jour.slice(0, 4) + ', ' + O.plage(s); }
  function ep(s) { return s.epreuve ? esc(s.epreuve) : ''; }
  function tableau(titre, tetes, lignes) { return '<div class="insc-tab" tabindex="0" role="region" aria-label="' + esc(titre) + '"><table><thead><tr>' + tetes.map(function (t) { return '<th scope="col"' + (t === 'Actions' ? ' class="np"' : '') + '>' + t + '</th>'; }).join('') + '</tr></thead><tbody>' + lignes.join('') + '</tbody></table></div>'; }
  function gererB(m) { return '<button type="button" class="ics" data-match="' + m.id + '">Gérer<span class="insc-cache"> le match ' + esc(m.titre) + '</span></button>'; }
  function ligneTireur(i, m, avecMatch) {
    var qui = esc(i.prenom + ' ' + i.nom);
    return '<tr><td><b>' + esc(i.nom) + '</b> ' + esc(i.prenom) + '</td>' + (avecMatch ? '<td>' + esc(m.titre) + '<br>' + quand(serie(m, i.serie)) + '</td>' : '') + '<td>' + esc(i.licence) + '</td><td>' + esc(i.club) + '</td><td>' + esc([i.code_postal, i.ville].filter(Boolean).join(' ')) + '</td><td>' + esc(i.categorie) + '</td><td>' + esc(i.epreuve) +
      '</td><td><a href="mailto:' + esc(encodeURIComponent(i.email).replace('%40', '@')) + '">' + esc(i.email) + '</a>' + (i.telephone ? '<br>' + esc(i.telephone) : '') + '</td><td class="np ad-act"><button type="button" class="ics" data-modif="' + i.id + '" aria-label="Modifier ' + qui + '">Modifier</button> <button type="button" class="ics" data-retirer="' + i.id + '" aria-label="Retirer ' + qui + '">Retirer</button></td></tr>';
  }
  var T = ['Licence', 'Club', 'Ville', 'Catégorie', 'Épreuve', 'Contact', 'Actions'];

  /* ---- vue d'ensemble : matchs, séries, tireurs ---- */
  function resultats() {
    var f = ETATS.filter(function (e) { return e[0] === filtre.etat; })[0][2], L = M.filter(f), l = [], z = $('ad-liste'), nb;
    if (vue === 'matchs') {
      L = L.filter(function (m) { return contient(champsMatch(m)); }); nb = pl(L.length, 'match');
      l = L.map(function (m) {
        var a = m.series[0].jour, P = m.series.reduce(function (t, s) { return t + s.places; }, 0);
        return '<article class="match card"><div class="m-date" aria-hidden="true"><b>' + (+a.slice(8)) + '</b><span>' + new Date(a + 'T12:00:00').toLocaleDateString('fr-FR', { month: 'short' }) + '</span></div><div class="m-body"><h3>' + esc(m.titre) + '</h3><p class="ad-etats">' + etats(m).map(function (e) { return '<span>' + e + '</span>'; }).join(' ') + '</p><p class="m-when">' + O.dates(m) + '</p><p>' + esc(m.club) + ', ' + esc(m.ville) +
          '</p><p>' + pl(m.series.length, 'série') + ', ' + pl(m.inscrits.length, 'inscrit') + ' pour ' + pl(P, 'place') + '</p><p class="m-acts">' + gererB(m) + '</p></div></article>';
      });
      z.innerHTML = l.join('');
    } else if (vue === 'series') {
      L.forEach(function (m) { m.series.forEach(function (s) { if (contient(champsMatch(m).concat(le(s.jour), s.epreuve || ''))) l.push([s.jour + s.debut, '<tr><td><b>' + quand(s) + '</b>' + (s.epreuve ? '<br>' + ep(s) : '') + (s.entree ? '<br>Entrée : ' + h(s.entree) : '') + '</td><td>' + esc(m.titre) + '<br>' + esc(m.club) + '</td><td>' + s.prises + ' sur ' + s.places + (s.prises >= s.places ? ' (complet)' : '') + '</td><td>' + (s.passee ? 'Passée' : m.masquee ? 'Match masqué' : m.inscriptible ? 'Ouverte' : 'Fermée') + '</td><td class="np">' + gererB(m) + '</td></tr>']); }); });
      l.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; }); nb = pl(l.length, 'série');
      z.innerHTML = l.length ? tableau('Toutes les séries', ['Série', 'Match', 'Inscrits', 'État', 'Actions'], l.map(function (x) { return x[1]; })) : '';
    } else {
      L.forEach(function (m) { m.inscrits.forEach(function (i) { if (contient([i.nom, i.prenom, i.licence, i.club, i.ville || '', i.code_postal || '', i.categorie, i.epreuve, i.email, i.telephone || '', m.titre])) l.push([i.nom + ' ' + i.prenom, ligneTireur(i, m, true)]); }); });
      l.sort(function (a, b) { return a[0].localeCompare(b[0], 'fr'); }); nb = pl(l.length, 'inscription');
      z.innerHTML = l.length ? tableau('Tous les tireurs inscrits', ['Tireur', 'Match et série'].concat(T), l.map(function (x) { return x[1]; })) : '';
    }
    $('ad-nb').textContent = l.length ? nb + '.' : 'Rien ne correspond à ce choix.';
    brancher();
  }
  function ensemble() {
    var S = 0, N = 0; M.forEach(function (m) { S += m.series.length; N += m.inscrits.length; });
    zone.innerHTML = '<section data-mts-prive><p>Connecté : <b>' + esc(email) + '</b>. En tout : ' + pl(M.length, 'match') + ', ' + pl(S, 'série') + ', ' + pl(N, 'inscription') + '.</p>' +
      '<div class="ad-vues m-acts" role="group" aria-label="Que voulez-vous voir ?">' + [['matchs', 'Les matchs'], ['series', 'Les séries'], ['tireurs', 'Les tireurs']].map(function (v) { return '<button type="button" class="ics' + (v[0] === vue ? ' sur' : '') + '" data-vue="' + v[0] + '" aria-pressed="' + (v[0] === vue) + '">' + v[1] + '</button>'; }).join(' ') + ' <button type="button" class="ics" id="ad-act">Actualiser</button></div>' +
      '<form class="annonce ad-filtre" role="search"><label for="ad-q">Rechercher<input id="ad-q" type="search" autocomplete="off" value="' + esc(filtre.q) + '" aria-describedby="ad-qa"><small id="ad-qa">Match, club, ville, et pour les tireurs : nom, licence, e-mail…</small></label><label for="ad-e">Matchs<select id="ad-e">' + ETATS.map(function (e) { return '<option value="' + e[0] + '"' + (e[0] === filtre.etat ? ' selected' : '') + '>' + e[1] + '</option>'; }).join('') + '</select></label></form>' +
      '<p id="ad-nb" role="status"></p><div id="ad-liste"></div></section><section id="ad-licences" class="np" data-mts-prive></section>';
    if (window.MTS_LICENCES) window.MTS_LICENCES.panneau($('ad-licences'), O, demander);
    [].forEach.call(zone.querySelectorAll('[data-vue]'), function (b) { b.addEventListener('click', function () { vue = b.getAttribute('data-vue'); history.replaceState(null, '', '#' + vue); O.message(''); ensemble(); zone.querySelector('[data-vue="' + vue + '"]').focus(); }); });
    zone.querySelector('.ad-filtre').addEventListener('submit', function (e) { e.preventDefault(); });
    $('ad-q').addEventListener('input', function () { filtre.q = this.value.trim(); resultats(); });
    $('ad-e').addEventListener('change', function () { filtre.etat = this.value; resultats(); });
    $('ad-act').addEventListener('click', function () { O.occuper(this, charger); });
    resultats();
  }
  function trouver(id) { var r = null; M.forEach(function (m) { m.inscrits.forEach(function (i) { if (i.id === id) r = { m: m, i: i }; }); }); return r; }
  function brancher() {
    [].forEach.call(zone.querySelectorAll('[data-match]'), function (b) { b.addEventListener('click', function () { aller({ match: b.getAttribute('data-match') }); }); });
    [].forEach.call(zone.querySelectorAll('[data-modif]'), function (b) { b.addEventListener('click', function () { aller({ tireur: b.getAttribute('data-modif'), retour: ouvert }); }); });
    [].forEach.call(zone.querySelectorAll('[data-retirer]'), function (b) { O.deuxFois(b, 'Confirmer', function () { return agir('tireur-retirer', b.getAttribute('data-retirer'), null, 'Tireur retiré. Pensez à le prévenir.'); }); });
  }
  function aller(o) { ouvert = o; O.message(''); dessiner(); var t = $('ad-t'); if (t) { t.focus({ preventScroll: true }); zone.scrollIntoView(); } }
  function retour(o, texte) { return '<p class="m-acts"><button type="button" class="ics" id="ad-ret">← ' + texte + '</button></p>'; }

  /* ---- un match ---- */
  function match(m) {
    var P = m.series.reduce(function (t, s) { return t + s.places; }, 0);
    zone.innerHTML = '<section data-mts-prive>' + retour(null, 'Retour à la liste') + '<h2 id="ad-t" tabindex="-1">' + esc(m.titre) + '</h2><p class="ad-etats">' + etats(m).map(function (e) { return '<span>' + e + '</span>'; }).join(' ') + '</p><p>' + O.dates(m) + '. ' + pl(m.inscrits.length, 'inscrit') + ' pour ' + pl(P, 'place') + '.</p>' +
      '<p><b>Club :</b> ' + esc(m.club) + '<br><b>Lieu :</b> ' + esc(O.ou(m)) + '<br><b>Contact affiché :</b> ' + esc(m.contact) + '<br><b>E-mail de l’organisateur :</b> <a href="mailto:' + esc(encodeURIComponent(m.email).replace('%40', '@')) + '">' + esc(m.email) + '</a><br><b>Créé le :</b> ' + le(m.cree.slice(0, 10)) + '</p>' + O.vueAffiche(m) +
      '<p class="m-acts"><button type="button" class="ics" id="ad-ouv">' + (m.ouverte ? 'Fermer les inscriptions' : 'Rouvrir les inscriptions') + '</button> <button type="button" class="ics" id="ad-mas">' + (m.masquee ? 'Remettre le match en ligne' : 'Masquer le match') + '</button>' + (m.masquee || !m.confirmee ? '' : ' <a href="inscription.html?m=' + m.id + '">Voir la page du match, ou inscrire un tireur</a>') + '</p><p><small>Un match masqué n’est plus visible et ne prend plus d’inscription. Rien n’est effacé.</small></p></section>' +
      '<section data-mts-prive><h2>Les séries et les inscrits</h2>' + m.series.map(function (s) {
        var l = m.inscrits.filter(function (i) { return i.serie === s.id; });
        return '<h3>' + le(s.jour) + ', ' + O.plage(s) + ' (' + l.length + ' sur ' + s.places + ')</h3>' + (s.epreuve ? '<p><b>' + ep(s) + '</b></p>' : '') + (s.entree ? '<p>' + O.entree(s) + '</p>' : '') + (l.length ? tableau('Inscrits, ' + le(s.jour) + ' à ' + h(s.debut), ['Tireur'].concat(T), l.map(function (i) { return ligneTireur(i, m); })) : '<p>Aucun inscrit.</p>');
      }).join('') + '</section><section><h2>Modifier le match et ses séries</h2><p>L’organisateur et les tireurs ne sont pas prévenus. Écrivez-leur si une date ou une heure change.</p><div id="g-form"></div></section>' +
      '<section><h2>Supprimer le match</h2><p>Le match et toutes ses inscriptions sont effacés tout de suite, sans retour possible. Pour le cacher seulement, utilisez « Masquer le match ».</p><p class="m-acts"><button type="button" class="ics" id="g-suppr">Supprimer le match</button></p></section>';
    $('ad-ret').addEventListener('click', function () { aller(null); });
    $('ad-ouv').addEventListener('click', function () { O.occuper(this, function () { return agir(m.ouverte ? 'match-fermer' : 'match-ouvrir', m.id, null, m.ouverte ? 'Inscriptions fermées.' : 'Inscriptions rouvertes.'); }); });
    O.deuxFois($('ad-mas'), 'Confirmer', function () { return agir(m.masquee ? 'match-afficher' : 'match-masquer', m.id, null, m.masquee ? 'Le match est de nouveau en ligne.' : 'Le match est masqué.'); });
    O.deuxFois($('g-suppr'), 'Confirmer la suppression', function () { return demander({ action: 'match-supprimer', id: m.id }).then(function () { ouvert = null; return charger(); }).then(function () { O.message('Le match et ses inscriptions sont supprimés.', true); }); });
    brancher();
    O.formulaire(m, 'Enregistrer les modifications', function (p, aff) {
      return demander({ action: 'match-modifier', id: m.id, p: p }).then(function () {
        if (!aff || !(aff.fichier || aff.retirer)) return '';
        return (aff.fichier ? O.avecQR(aff.fichier, m.id) : Promise.resolve(null)).then(function (b) { return demander({ id: m.id }, b ? { fichier: b } : { retirer: true }); }).then(function () { return ''; }, function (e) { return e.message; });
      }).then(function (al) { return charger().then(function () { O.message(al ? 'Le match est modifié, mais pas l’affiche. ' + al : 'Modifications enregistrées.', !al); }); });
    }).then(function (f) { var z = $('g-form'); if (z && ouvert && ouvert.match === m.id) { z.innerHTML = ''; z.appendChild(f); } }).catch(function (e) { O.message(e.message); });
  }

  /* ---- un tireur ---- */
  function tireur(m, i) {
    function opt(l, v) { return (l.indexOf(v) < 0 ? l.concat(v) : l).map(function (x) { return '<option' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join(''); }
    var c = O.champ, r = ouvert.retour;
    zone.innerHTML = '<section data-mts-prive>' + retour(r, r ? 'Retour au match' : 'Retour à la liste') + '<h2 id="ad-t" tabindex="-1">Modifier l’inscription de ' + esc(i.prenom + ' ' + i.nom) + '</h2><p>' + esc(m.titre) + '. Le tireur n’est pas prévenu : écrivez-lui si sa série change.</p><form class="annonce insc-champs" id="ad-f">' +
      '<label for="f-serie">Série<select id="f-serie" name="serie">' + m.series.map(function (s) { var plein = s.id !== i.serie && s.prises >= s.places; return '<option value="' + s.id + '"' + (s.id === i.serie ? ' selected' : '') + (plein ? ' disabled' : '') + '>' + le(s.jour) + ', ' + O.plage(s) + (s.epreuve ? ', ' + ep(s) : '') + (s.id === i.serie ? ' (série actuelle)' : plein ? ' (complet)' : ' (' + pl(s.places - s.prises, 'place') + (s.places - s.prises > 1 ? ' libres)' : ' libre)')) + '</option>'; }).join('') + '</select></label>' +
      '<div class="row2">' + c('nom', 'Nom', 'required maxlength="80" autocomplete="off"', i.nom) + c('prenom', 'Prénom', 'required maxlength="80" autocomplete="off"', i.prenom) + '</div>' +
      '<div class="row2">' + c('licence', 'Numéro de licence', 'required minlength="5" maxlength="16" autocomplete="off"', i.licence) + c('club', 'Club', 'required minlength="2" maxlength="120" autocomplete="off"', i.club) + '</div>' +
      '<div class="row2">' + c('code_postal', 'Code postal (vide hors de France)', 'pattern="[0-9]{5}" maxlength="5" inputmode="numeric" autocomplete="off"', i.code_postal) + c('ville', 'Ville', 'maxlength="80" autocomplete="off"', i.ville) + '</div>' +
      '<div class="row2"><label for="f-categorie">Catégorie<select id="f-categorie" name="categorie">' + opt(m.categories, i.categorie) + '</select></label>' + (m.series.some(function (s) { return !s.epreuve; }) ? '<label for="f-epreuve">Épreuve<select id="f-epreuve" name="epreuve">' + opt(m.epreuves, i.epreuve) + '</select></label>' : '') + '</div>' +
      '<div class="row2">' + c('email', 'E-mail', 'type="email" required maxlength="160" autocomplete="off"', i.email) + c('telephone', 'Téléphone (facultatif)', 'type="tel" maxlength="30" autocomplete="off"', i.telephone) + '</div>' +
      '<p><button type="submit" class="dop-btn">Enregistrer</button></p></form></section>';
    $('ad-ret').addEventListener('click', function () { aller(r); });
    $('ad-f').addEventListener('submit', function (e) {
      e.preventDefault(); var f = this;
      O.occuper(f.querySelector('[type=submit]'), function () {
        return demander({ action: 'tireur-modifier', id: i.id, p: O.valeurs(f) }).then(function () { ouvert = r; return charger(); }).then(function () { O.message('Inscription de ' + i.prenom + ' ' + i.nom + ' enregistrée.', true); });
      });
    });
  }

  function dessiner() {
    if (ouvert && ouvert.tireur) { var t = trouver(ouvert.tireur); if (t) { tireur(t.m, t.i); return; } ouvert = ouvert.retour; }
    if (ouvert && ouvert.match) { var m = M.filter(function (x) { return x.id === ouvert.match; })[0]; if (m) { match(m); return; } ouvert = null; }
    ensemble();
  }
  /* menu « Inscriptions » choisi alors que la page est déjà ouverte */
  window.addEventListener('hashchange', function () { var v = (/^#(matchs|series|tireurs)$/.exec(location.hash) || [])[1]; if (v && connecte) { vue = v; ouvert = null; O.message(''); dessiner(); } });
  /* retour de Mon espace : la page se vérifie toute seule */
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !connecte && $('ad-re')) charger().catch(function () {}); });
  charger().catch(function (e) { if (!$('ad-re')) O.indispo(e); });
};
