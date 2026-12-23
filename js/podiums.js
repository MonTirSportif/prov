/* MonTirSportif – site Prov : page Podiums.
   Les podiums des classements ne sont pas recalculés ici : js/classement.js et js/assiduite.js remplissent
   la zone cachée #pod-source comme sur la page Classements, et cette page reprend les podiums qu'ils dessinent.
   La finale : résultats du match marqué « finale » dans la base (table matchs), par groupe de finale_groupes. */
(function () {
  var src = document.getElementById('pod-source');
  if (!src) return;
  function el(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function carte(titre, pdm) { return '<div class="pod-carte"><h4>' + esc(titre) + '</h4>' + pdm + '</div>'; }
  function cap(p) { return String(p || '').toLowerCase().replace(/(^|[\s\-'])(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }); }
  function vide(t) { return '<p class="pod-note">' + t + '</p>'; }

  /* podiums d'une zone : [{ cat, disc, html }] dans l'ordre de la page Classements */
  function lire(id) {
    return Array.prototype.map.call(el(id).querySelectorAll('.pdm'), function (p) {
      var b = p.previousElementSibling, c = b && b.querySelector('.apt-cat'), a = b && b.querySelector('.apt-arme');
      return { cat: c ? c.textContent.split(' · ')[0] : '', disc: a ? a.textContent : '', html: p.outerHTML };
    });
  }
  function dessiner() {
    var t = lire('tables'), ds = [];
    t.forEach(function (x) { if (ds.indexOf(x.disc) < 0) ds.push(x.disc); });
    if (el('tables').children.length) el('pod-tireurs').innerHTML = ds.map(function (d) {
      return '<h3>' + esc(d) + '</h3><div class="pod-grille">' + t.filter(function (x) { return x.disc === d; }).map(function (x) { return carte(x.cat, x.html); }).join('') + '</div>';
    }).join('') || vide('Pas encore de podium : aucun tireur n’a disputé assez de matchs.');
    var g = lire('assiduite-list');
    if (el('assiduite-list').children.length) el('pod-assiduite').innerHTML = g.length ? '<div class="pod-grille">' + carte('Tous les tireurs', g[0].html) + '</div>' : vide('Pas encore de podium.');
    var c = lire('assiduite-cat');
    if (el('assiduite-cat').children.length) el('pod-categories').innerHTML = c.length ? '<div class="pod-grille">' + c.map(function (x) { return carte(x.cat, x.html); }).join('') + '</div>' : vide('Pas encore de podium.');
    var k = lire('assiduite-clubs');
    if (el('assiduite-clubs').children.length) el('pod-clubs').innerHTML = k.length ? '<div class="pod-grille">' + carte('Participations hors départementaux', k[0].html) + '</div>' : vide('Pas encore de podium.');
  }
  /* lien direct vers une partie (podiums.html#p-clubs) : rester dessus pendant que les podiums du dessus s'affichent */
  var bouge = false;
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (e) { window.addEventListener(e, function () { bouge = true; }, { passive: true }); });
  function caler() { var c = !bouge && /^#p-/.test(location.hash) && el(location.hash.slice(1)); if (c) c.scrollIntoView(); }
  var att = 0;
  new MutationObserver(function () { clearTimeout(att); att = setTimeout(function () { dessiner(); caler(); }, 30); }).observe(src, { childList: true, subtree: true });

  /* ---- Finale ---- */
  function finale() {
    var box = el('pod-finale'), SB = window.MTS_SB;
    window.mtsRef().then(function (R) {
      var m = R.matchsSaison.filter(function (x) { return x.finale && !x.annule; });
      if (!m.length) return null;
      return Promise.all([Promise.all(m.map(function (x) { return SB.get('resultats_publics?select=nom,prenom,club,discipline,categorie,total,ligue,place&total=gt.0&tournoi=eq.' + encodeURIComponent(x.tournoi)); })),
        SB.get('finale_groupes?select=discipline,ordre,nom,categories&saison=eq.' + encodeURIComponent(R.saison.code) + '&order=ordre')]).then(function (r) {
        var L = [].concat.apply([], r[0]).map(function (x) { x.total = Number(x.total); return x; });
        return R.discOrdre.map(function (d) {
          var ld = L.filter(function (x) { return x.discipline === d; });
          if (!ld.length) return '';
          var gs = r[1].filter(function (g) { return g.discipline === d; });
          /* une catégorie sans groupe a sa propre finale */
          R.catOrdre.forEach(function (c) { if (!gs.some(function (g) { return g.categories.indexOf(c) >= 0; })) gs.push({ nom: R.cat[c] || c, categories: [c] }); });
          var h = gs.map(function (g) {
            var l = ld.filter(function (x) { return g.categories.indexOf(x.categorie) >= 0; }).sort(window.mtsTri);
            l.forEach(window.mtsRanger());
            var p = window.mtsPodium(l.map(function (x) { return { rang: x.rang, l1: x.nom.toUpperCase(), l2: cap(x.prenom), club: x.club }; }));
            return p && carte('Finale ' + g.nom, p);
          }).join('');
          return h && '<h3>' + esc(R.discLib(d)) + '</h3><div class="pod-grille">' + h + '</div>';
        }).join('');
      });
    }).then(function (h) {
      box.innerHTML = h || vide('La finale n’a pas encore eu lieu. Ses podiums s’afficheront ici dès que les résultats seront en ligne. En attendant : <a href="classements.html#cl-finale">les tireurs éligibles</a> et <a href="classements.html#cl-plan">le plan de tir</a>.');
    }).catch(function () { box.innerHTML = vide('Podiums de la finale indisponibles pour le moment.'); }).then(caler);
  }
  finale();
})();
