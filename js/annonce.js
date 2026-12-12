/* MonTirSportif – site Prov : « Annoncer un match ». La fiche est envoyée par la messagerie du visiteur ;
   le courriel contient aussi le bloc prêt à coller dans js/matchs.js. */
(function () {
  var f = document.getElementById('annonce'); if (!f) return;
  var msg = document.getElementById('annonce-msg');
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = Array.prototype.filter.call(f.querySelectorAll('[required]'), function (el) { return !el.value.trim(); });
    f.querySelectorAll('.err').forEach(function (el) { el.classList.remove('err'); });
    if (bad.length) { bad.forEach(function (el) { el.classList.add('err'); }); bad[0].focus(); msg.textContent = 'Merci de remplir les champs marqués *.'; return; }
    var v = function (n) { var el = f.elements[n]; return el ? el.value.trim() : ''; };
    var disc = Array.prototype.map.call(f.querySelectorAll('input[name=disc]:checked'), function (c) { return c.value; });
    if (v('disc_autres')) disc = disc.concat(v('disc_autres').split(/\s*,\s*/).filter(Boolean));
    var m = { date: v('date'), fin: v('fin') !== v('date') ? v('fin') : '', titre: v('titre'), organisateur: v('organisateur'), lieu: v('lieu'), ville: v('ville'), dep: v('dep'),
      niveau: v('niveau'), disciplines: disc, mandat: v('mandat'), inscription: v('inscription'), limite: v('limite'), note: v('note') };
    var lines = ['Nom du match : ' + m.titre, 'Dates : ' + m.date + (m.fin ? ' au ' + m.fin : ''), 'Organisateur : ' + m.organisateur,
      'Lieu : ' + [m.lieu, m.ville].filter(Boolean).join(', ') + ' (' + m.dep + ')', 'Niveau : ' + m.niveau, 'Disciplines : ' + (disc.join(', ') || '—'),
      'Mandat : ' + (m.mandat || '—'), 'Inscription : ' + (m.inscription || '—'), 'Date limite : ' + (m.limite || '—'), 'Précisions : ' + (m.note || '—')];
    var bloc = '{\n' + Object.keys(m).filter(function (k) { return k === 'date' || k === 'titre' || (Array.isArray(m[k]) ? m[k].length : m[k]); })
      .map(function (k) { return '  ' + k + ': ' + JSON.stringify(m[k]); }).join(',\n') + '\n},';
    var body = 'Bonjour,\n\nVoici un match à ajouter au calendrier Prov :\n\n' + lines.join('\n') + '\n\n-- Pour js/matchs.js --\n' + bloc + '\n';
    location.href = 'mailto:contact@MonTirSportif.fr?subject=' + encodeURIComponent('Prov – nouveau match : ' + m.titre) + '&body=' + encodeURIComponent(body);
    msg.textContent = 'Votre messagerie s’ouvre : il ne reste qu’à envoyer le courriel.';
  });
})();
