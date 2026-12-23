/* Plan de tir de la finale : lu dans la table plan_tir (base), mention « provisoire » si le plan l’indique. */
(function () {
  var box = document.getElementById('plan-tir');
  if (!box) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* finale de chaque ligne : groupe de sa catégorie dans la discipline (table finale_groupes) */
  function finale(G, r) { var d = r.arme === 'Carabine' ? '104' : '100', g = G.filter(function (x) { return x.discipline === d && x.categories.indexOf(r.categorie) >= 0; })[0]; return g ? g.nom : r.categorie; }
  function fill(rows, G) {
    if (!rows || !rows.length) { box.innerHTML = '<p class="apt-note">Aucun plan de tir publié pour le moment.</p>'; return; }
    var plans = {};
    rows.forEach(function (r) { (plans[r.plan] = plans[r.plan] || { heure: r.heure, prov: r.provisoire, rows: [] }).rows.push(r); });
    var out = '';
    Object.keys(plans).sort(function (a, b) { return a - b; }).forEach(function (k) {
      var p = plans[k];
      out += '<div class="apt-bloc"><h3 class="apt-cat">Plan de tir ' + esc(k) + ' · ' + esc(p.heure) + (p.prov ? ' <span class="prov-badge">provisoire</span>' : '') + '</h3></div>' +
        '<div class="apt-table-wrap"><table class="apt"><thead><tr><th scope="col">Poste</th><th scope="col">Tireur</th><th scope="col">Catégorie</th><th scope="col">Arme</th><th scope="col">Finale</th></tr></thead><tbody>';
      p.rows.forEach(function (r) {
        out += '<tr><td>' + esc(r.poste) + '</td><td>' + esc(r.prenom + ' ' + r.nom) + (!r.rang ? '' : r.rang <= 3 ? ' <span class="sr-only">(</span>' + window.mtsRang(r.rang) + '<span class="sr-only">)</span>' : ' (' + esc(r.rang) + ')') + '</td><td>' + esc(r.categorie) + '</td><td>' + esc(r.arme) + '</td><td>' + esc(finale(G, r)) + '</td></tr>';
      });
      out += '</tbody></table></div>';
    });
    box.innerHTML = out;
  }
  window.mtsRef().then(function (R) {
    var s = '&saison=eq.' + encodeURIComponent(R.saison.code);
    return Promise.all([window.MTS_SB.get('plan_tir?select=*' + s + '&order=plan.asc,ordre.asc'),
      window.MTS_SB.get('finale_groupes?select=discipline,nom,categories' + s).catch(function () { return []; })]);
  })
    .then(function (r) { fill(r[0], r[1]); })
    .catch(function () { box.innerHTML = '<p class="apt-note">Plan de tir indisponible pour le moment.</p>'; });
})();
