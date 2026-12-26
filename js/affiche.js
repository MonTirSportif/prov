/* MonTirSportif – site Prov : page Affiche (affiche.html?a=m-…).
   L'affiche du match (table matchs, colonne affiche, lue dans la base) avec, dessous, le QR code
   qui mène au match sur le site. Rien à préparer : toute affiche ajoutée dans la base a sa page. */
(function () {
  var z = document.getElementById('aff'); if (!z || !window.mtsRef) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function non(t) { z.innerHTML = '<p class="aff-non">' + t + ' <a href="calendrier.html">Voir le calendrier</a></p>'; }
  var a = (/[?&]a=([a-z0-9-]+)/.exec(location.search) || [])[1];
  Promise.all([window.mtsRef(), window.MTS_QR_PRET]).then(function (r) {
    var m = r[0].matchs.filter(function (x) { return x.affiche && window.mtsAncre(x) === a; })[0], Q = r[1];
    if (!m) { non('Cette affiche n’est pas en ligne.'); return; }
    var lien = 'calendrier.html#' + a;
    document.title = 'Affiche : ' + m.titre + ' – Prov – MonTirSportif';
    document.getElementById('aff-titre').textContent = m.titre;
    document.getElementById('aff-match').href = lien;
    z.innerHTML = '<div class="aff"><img src="' + esc(m.affiche) + '" alt="Affiche : ' + esc(m.titre) + '"><div class="aff-qr"><p>Retrouvez ce match sur le site<span>prov.montirsportif.com</span></p>' + (Q ? Q.svg(Q.site + lien) : '') + '</div></div>';
    z.querySelector('img').addEventListener('error', function () { non('L’affiche n’est pas disponible pour le moment.'); });
  }).catch(function () { non('L’affiche n’est pas disponible pour le moment.'); });
})();
