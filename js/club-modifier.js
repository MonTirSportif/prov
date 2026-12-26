/* MonTirSportif – site Prov : proposer une mise à jour de la fiche d'un club (club-modifier.html?club=numéro),
   ou signaler un club qui manque (sans numéro). La fiche est lue dans la base ; la proposition part par e-mail
   à MonTirSportif (fonction « club-maj ») : elle ne change rien dans la base. */
(function () {
  var SB = window.MTS_SB, zone = document.getElementById('insc'); if (!SB || !zone) return;
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  var num = (/[?&]club=(\d{7})(?:&|$)/.exec(location.search) || [])[1] || '', OBL = ' <span class="obl">(obligatoire)</span>', n = 0, MAX = 6;
  function message(t, ok) { var m = $('cm-msg'); m.textContent = t; m.className = 'insc-msg ' + (ok ? 'ok' : 'ko'); m.hidden = !t; if (t) { m.scrollIntoView({ block: 'center' }); m.focus({ preventScroll: true }); } }
  function lieu(s) {
    var i = ++n;
    function ch(k, lib, attrs) { return '<label for="l' + i + k + '">' + lib + '<input id="l' + i + k + '" data-k="' + k + '" value="' + esc(s[k]) + '" ' + attrs + '></label>'; }
    return '<fieldset class="cm-lieu"><legend>Stand</legend>' + ch('nom', 'Nom du stand, si le club en a plusieurs', 'maxlength="80" autocomplete="off"') +
      ch('adresse', 'Adresse', 'maxlength="160" autocomplete="off"') +
      '<div class="row2">' + ch('code_postal', 'Code postal', 'maxlength="5" inputmode="numeric" pattern="[0-9]{5}" title="5 chiffres" autocomplete="off"') + ch('ville', 'Ville', 'maxlength="80" autocomplete="off"') + '</div>' +
      '<button type="button" class="cl-b2 cm-oter">Enlever ce stand</button></fieldset>';
  }
  function cases(nom, l, oui) { return '<div class="ck-grid">' + l.map(function (x) { return '<label class="ck"><input type="checkbox" name="' + nom + '" value="' + esc(x) + '"' + (oui.indexOf(x) >= 0 ? ' checked' : '') + '><span>' + esc(x) + '</span></label>'; }).join('') + '</div>'; }

  function dessiner(c, prat) {
    var lieux = c.stands || [{ adresse: c.adresse, code_postal: c.code_postal, ville: c.ville }];
    if (!num) { $('cm-titre').textContent = 'Signaler un club'; $('cm-lead').textContent = 'Décrivez le club qui manque. MonTirSportif vérifie, puis l’ajoute à l’annuaire.'; }
    zone.innerHTML = (num ? '<h2>' + esc(c.nom) + '</h2><p>Club n° ' + num + '. La fiche actuelle est déjà remplie : changez seulement ce qui est faux.</p>' : '<h2>Le club</h2>') +
      '<form class="annonce" id="cm-form">' +
      '<label for="cm-nom">Nom du club' + OBL + '<input id="cm-nom" name="nom" required maxlength="120" autocomplete="off" value="' + esc(c.nom) + '"></label>' +
      '<div><h3>Où tire-t-on ?</h3><p>L’adresse du stand seulement, jamais celle d’une personne.</p><div id="cm-lieux">' + lieux.map(lieu).join('') + '</div><button type="button" class="cl-b2" id="cm-plus">Ajouter un stand</button></div>' +
      '<label for="cm-site">Site du club<input id="cm-site" name="site" type="url" maxlength="300" placeholder="https://" autocomplete="off" value="' + esc(c.site) + '"></label>' +
      '<fieldset><legend>Distances</legend>' + cases('distances', ['10 m', '25 m', '50 m', '100 m'], c.distances || []) + '</fieldset>' +
      '<fieldset><legend>Disciplines</legend>' + cases('pratiques', prat, c.pratiques || []) + '</fieldset>' +
      '<label for="cm-note">Autre chose à nous dire<textarea id="cm-note" name="note" rows="4" maxlength="2000" data-mts-prive aria-describedby="cm-note-a"></textarea><small id="cm-note-a">Par exemple : le club a fermé, ou une discipline manque dans la liste.</small></label>' +
      '<label for="cm-role">Vous êtes' + OBL + '<select id="cm-role" name="role" required><option value="">Choisir</option><option>Responsable du club</option><option>Membre du club</option><option>Autre</option></select></label>' +
      '<label for="cm-email">Votre e-mail<input id="cm-email" name="email" type="email" maxlength="120" autocomplete="email" data-mts-prive aria-describedby="cm-email-a"><small id="cm-email-a">Facultatif. Il sert seulement à vous répondre.</small></label>' +
      '<label class="cm-piege" aria-hidden="true">Ne pas remplir<input name="site_web" tabindex="-1" autocomplete="off"></label>' +
      '<p class="insc-rgpd">Votre proposition est envoyée par e-mail à MonTirSportif, grâce au service français Brevo. Elle n’est pas enregistrée dans l’annuaire avant vérification. <a href="https://pistol.montirsportif.com/confidentialite.html#fiche-club">Vos données</a></p>' +
      '<button type="submit" class="dop-btn">Envoyer la proposition</button></form>';
    var F = $('cm-form'), Z = $('cm-lieux');
    function maj() { var l = Z.children; $('cm-plus').hidden = l.length >= MAX; [].forEach.call(l, function (x, i) { x.querySelector('legend').textContent = l.length > 1 ? 'Stand ' + (i + 1) : 'Stand'; x.querySelector('.cm-oter').hidden = l.length < 2; }); }
    maj();
    $('cm-plus').addEventListener('click', function () { Z.insertAdjacentHTML('beforeend', lieu({})); maj(); Z.lastElementChild.querySelector('input').focus(); });
    Z.addEventListener('click', function (e) { var b = e.target.closest('.cm-oter'); if (!b) return; b.parentNode.remove(); maj(); $('cm-plus').focus(); });
    function lu() {
      function coches(k) { return [].filter.call(F.elements, function (e) { return e.name === k && e.checked; }).map(function (e) { return e.value; }); }
      return { nom: F.nom.value.trim(), site: F.site.value.trim(), note: F.note.value.trim(), distances: coches('distances'), pratiques: coches('pratiques'),
        lieux: [].map.call(Z.children, function (x) { var o = {}; [].forEach.call(x.querySelectorAll('[data-k]'), function (i) { o[i.dataset.k] = i.value.trim(); }); return o; }) };
    }
    var depart = JSON.stringify(lu());
    F.addEventListener('submit', function (e) {
      e.preventDefault(); var d = lu(), b = F.querySelector('[type=submit]');
      if (num && JSON.stringify(d) === depart) { message('Vous n’avez rien changé. Corrigez un champ ou écrivez un message.'); return; }
      if (!num && !d.lieux.some(function (l) { return l.ville; })) { message('Indiquez au moins la ville du club.'); return; }
      d.numero = num; d.role = F.role.value; d.email = F.email.value.trim(); d.site_web = F.site_web.value;
      b.disabled = true; b.textContent = 'Envoi…'; message('');
      fetch(SB.BASE.replace('rest/v1/', 'functions/v1/club-maj'), { method: 'POST', headers: { apikey: SB.KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(d) })
        .then(function (r) { return r.json(); }).then(function (r) {
          if (r.envoye) {
            zone.innerHTML = '<p><a class="cl-b2" href="clubs.html' + (num ? '#club-' + num : '') + '">Revenir à l’annuaire</a></p>';
            message('Merci, votre proposition est envoyée. La fiche changera après vérification.', true); return;
          }
          throw new Error({ limite: 'Trop de propositions aujourd’hui. Réessayez demain, ou écrivez à contact@MonTirSportif.fr.', champs: 'Vérifiez le nom, la ville, le site et votre e-mail.', vide: 'Vous n’avez rien changé. Corrigez un champ ou écrivez un message.' }[r.erreur] || 'L’envoi n’a pas marché. Réessayez, ou écrivez à contact@MonTirSportif.fr.');
        }).catch(function (x) { b.disabled = false; b.textContent = 'Envoyer la proposition'; message(x instanceof TypeError ? 'Pas de connexion. Vérifiez le réseau et réessayez.' : x.message); });
    });
  }
  Promise.all([num ? SB.get('clubs?select=nom,ville,code_postal,adresse,stands,site,distances,pratiques&numero_fftir=eq.' + num) : [{}], SB.get('rpc/clubs_pratiques')]).then(function (r) {
    if (r[0][0]) dessiner(r[0][0], r[1]);
    else zone.innerHTML = '<p>Ce club n’est pas dans l’annuaire. <a href="clubs.html">Chercher un club</a></p>';
  }).catch(function () { zone.innerHTML = '<p>La fiche du club ne répond pas. Vérifiez le réseau et rechargez la page.</p>'; });
})();
