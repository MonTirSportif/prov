/* MonTirSportif – site Prov : inscriptions aux matchs.
   Pages : inscriptions.html (liste), inscription.html?m=… (fiche et formulaire), inscription-creer.html,
   inscription-gerer.html#k=… (organisateur) et inscription-annuler.html#k=… (tireur).
   Tout est lu et écrit dans la base par les fonctions insc_* : aucune table d'inscription n'est lisible directement.
   Les liens secrets sont après « # » : ils ne partent ni au serveur du site ni à la mesure d'audience. */
(function () {
  var SB = window.MTS_SB, page = document.querySelector('main').id, zone = document.getElementById('insc');
  if (!SB || !zone) return;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function le(s, court) {
    return new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', court ? { day: 'numeric', month: 'long' } : { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
      .replace(/(^|\s)1(?=\s)/, '$11er');
  }
  function h(t) { return t.replace(':', '\u00a0h\u00a0').replace(/^0/, ''); }
  /* heures d'une série : la fin et l'entrée sur le pas de tir sont facultatives */
  function plage(s) { return h(s.debut) + (s.fin ? ' – ' + h(s.fin) : ''); }
  function entree(s) { return s.entree ? 'Entrée sur le pas de tir : ' + h(s.entree) : ''; }
  function pl(n, mot) { return n + '\u00a0' + mot + (n > 1 ? 's' : ''); }
  function rpc(f, args) {
    return fetch(SB.BASE + 'rpc/' + f, { method: 'POST', headers: { apikey: SB.KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) })
      .then(function (r) {
        return r.text().then(function (t) {
          var d = t ? JSON.parse(t) : null;
          if (r.ok) return d;
          throw new Error(d && d.code === 'P0001' ? d.message : 'Enregistrement impossible. Vérifiez les champs et réessayez.');
        });
      }, function () { throw new Error('Pas de connexion. Vérifiez le réseau et réessayez.'); });
  }
  /* e-mail unique du tireur : renvoie le nombre d'inscriptions qu'il contient, 0 s'il n'est pas parti */
  function courriel(type, jetons) {
    return fetch(SB.BASE.replace('rest/v1/', 'functions/v1/insc-email'), { method: 'POST', headers: { apikey: SB.KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(jetons.length === 1 ? { type: type, jeton: jetons[0] } : { type: type, jetons: jetons }) })
      .then(function (r) { return r.json(); }).then(function (d) { return d.envoye ? d.nombre || 1 : 0; }).catch(function () { return 0; });
  }
  /* compte MonTirSportif (commun à tous les sites) : créé sans mot de passe si le tireur coche la case.
     Un lien de connexion part à son adresse ; s'il a déjà un compte, c'est ce compte qui s'ouvre. */
  var COMPTE = { URL: 'https://usubspvspiuqirugdurj.supabase.co/auth/v1/otp', KEY: 'sb_publishable_7ebnCy3RhxWwxb75Jo8YBw_7hDN-Fkw', RETOUR: 'https://guide.montirsportif.com/mon-espace.html' };
  function compte(mail) {
    return fetch(COMPTE.URL + '?redirect_to=' + encodeURIComponent(COMPTE.RETOUR), { method: 'POST', headers: { apikey: COMPTE.KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: mail.trim(), create_user: true }) })
      .then(function (r) { return r.ok; }).catch(function () { return false; });
  }
  function adresse(p) { return location.origin + location.pathname.replace(/[^/]*$/, '') + p; }
  function message(t, ok) {
    var m = $('insc-msg'); m.className = 'insc-msg ' + (ok ? 'ok' : 'ko'); m.textContent = t; m.hidden = !t;
    if (t) m.scrollIntoView({ block: 'center' });
  }
  function occuper(b, f) {
    b.disabled = true; message('');
    return f().catch(function (e) { message(e.message); }).then(function () { b.disabled = false; });
  }
  function indispo(e) { zone.innerHTML = '<p>' + esc(e.message || 'Page indisponible pour le moment.') + '</p>'; }
  /* lien secret : lu puis retiré de l'adresse ; gardé le temps de l'onglet */
  function secret() {
    var c = 'insc-' + page, k = (/[#&]k=([0-9a-f]{48})/.exec(location.hash) || [])[1];
    try { if (k) sessionStorage.setItem(c, k); else k = sessionStorage.getItem(c); } catch (e) {}
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    return k;
  }
  function blocLien(titre, texte, url) {
    return '<div class="card insc-lien" data-mts-prive><h3>' + titre + '</h3><p>' + texte + '</p><p><input type="text" readonly value="' + esc(url) + '" aria-label="' + esc(titre) + '"></p>' +
      '<p class="m-acts"><button type="button" class="ics" data-copie="' + esc(url) + '">Copier le lien</button> <a href="' + esc(url) + '">Ouvrir le lien</a></p></div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copie]'); if (!b) return;
    var i = b.closest('.insc-lien').querySelector('input');
    function fait() { b.textContent = 'Lien copié'; }
    function main() { i.focus(); i.select(); }
    if (navigator.clipboard) navigator.clipboard.writeText(b.getAttribute('data-copie')).then(fait, main); else main();
  });

  function clubs() { 
    /* 1000 lignes au plus par lecture ; les clubs de Provence d'abord */
    function lire(deja) { return SB.get('clubs?select=numero_fftir,nom,abreviation,ville,adresse,code_postal,stands,site&order=abreviation.asc.nullslast,nom,numero_fftir&limit=1000&offset=' + deja.length).then(function (l) { deja = deja.concat(l); return l.length === 1000 ? lire(deja) : deja; }); }
    return lire([]).catch(function () { return []; }); }
  /* mémoire facultative, sur l'appareil du tireur seulement : licence -> ses informations, un an au plus, 10 tireurs au plus */
  var SOUV = 'mts-prov-tireurs', GARDES = ['nom', 'prenom', 'club', 'categorie', 'email', 'telephone', 'code_postal', 'ville', 'etranger'];
  function numLic(v) { return String(v || '').replace(/[^0-9a-z]/gi, '').toUpperCase(); }
  function souvenirs() {
    var o = {}; try { o = JSON.parse(localStorage.getItem(SOUV)) || {}; } catch (e) {}
    Object.keys(o).forEach(function (k) { if (!o[k] || !(Date.now() - o[k].le < 365 * 864e5)) delete o[k]; }); return o;
  }
  function retenir(lic, p) {
    var o = souvenirs(), k = numLic(lic), v = { le: Date.now() }; if (!k) return;
    if (p) { GARDES.forEach(function (c) { v[c] = p[c] || ''; }); o[k] = v; } else delete o[k];
    Object.keys(o).sort(function (a, b) { return o[b].le - o[a].le; }).slice(10).forEach(function (x) { delete o[x]; });
    try { if (Object.keys(o).length) localStorage.setItem(SOUV, JSON.stringify(o)); else localStorage.removeItem(SOUV); } catch (e) {}
  }
  /* club proposé d'après les résultats déjà publiés sur le site, seulement s'il n'y en a qu'un pour ce nom et ce prénom */
  function clubConnu(nom, prenom) {
    function q(t) { return encodeURIComponent(t.trim().replace(/[*%_"\\]/g, '')); }
    return SB.get('resultats_publics?select=club&nom=ilike.' + q(nom) + '&prenom=ilike.' + q(prenom) + '&limit=200').then(function (l) {
      var c = l.map(function (x) { return x.club; }).filter(function (x, i, t) { return x && t.indexOf(x) === i; }); return c.length === 1 ? c[0] : '';
    }).catch(function () { return ''; });
  }
  /* licencié de la ligue : son prénom et sa catégorie se remplissent si la licence ET le début du nom (2 lettres au moins) correspondent (fonction insc-licence).
     Un champ rempli à la main n'est jamais remplacé. Les valeurs reprises d'une première inscription comptent comme proposées. */
  var AIDE_LIC = 'Licencié en Provence : tapez votre licence, puis les deux premières lettres de votre nom. Le nom, le prénom, la catégorie et, si possible, le club se remplissent seuls.';
  function brancherLicence(f, g, C) {
    var E = f.elements, l = E.licence, n = E.nom, champs = [[E.prenom, 'prenom'], [E.categorie, 'categorie']], msg = f.querySelector('#lic-msg'), der = '', tour = 0, connu = null;
    function cle() { return l.value.replace(/\s/g, '') + '|' + n.value.trim().toLowerCase(); }
    if (g.licence) der = cle();
    ['nom', 'prenom', 'club', 'categorie', 'email', 'telephone', 'code_postal'].forEach(function (c) { if (g[c]) E[c].dataset.auto = E[c].value; });
    function poser(c, v) { if (c.value && c.dataset.auto !== c.value) return false; if (c.tagName === 'SELECT' && v && ![].some.call(c.options, function (o) { return o.value === v; })) return false; c.value = v; c.dataset.auto = c.value; return true; }
    function poserClub(v) { if (v && poser(E.club, v)) { E.club.dispatchEvent(new Event('change', { bubbles: true })); E.club.dataset.auto = E.club.value; return true; } return false; }
    /* licence déjà retenue sur cet appareil : tout le reste se remplit aussitôt */
    function rappeler() {
      var s = souvenirs()[numLic(l.value)] || null; if (!s && !connu) return; if (s && connu && s.le === connu.le) return;
      var lieu = E.code_postal.value === (E.code_postal.dataset.auto || '');
      connu = s; E.souvenir.checked = !!s;
      ['nom', 'prenom', 'categorie', 'email', 'telephone'].forEach(function (c) { poser(E[c], s ? s[c] : ''); });
      if (s) poserClub(s.club); else poser(E.club, '');
      if (lieu) { E.etranger.checked = !!(s && s.etranger); E.code_postal.value = E.code_postal.dataset.auto = s && !s.etranger ? s.code_postal : ''; f.chercherVille(s ? s.ville : ''); }
      msg.textContent = s ? 'Vos informations gardées sur cet appareil sont remplies : vérifiez-les.' : AIDE_LIC;
      f.dispatchEvent(new Event('change')); if (s) chercher();
    }
    /* pendant la frappe : dire quoi faire, puis chercher après une pause, sans attendre la sortie du champ.
       Trois recherches automatiques sans résultat au plus par licence : la base limite les essais manqués. */
    var pause = 0, autos = {}, dernier = '', RATE = 'Licence et nom non trouvés ensemble. Vérifiez-les, ou remplissez la suite vous-même : c’est normal pour une autre ligue.';
    function guider() {
      clearTimeout(pause); var lic = l.value.replace(/\s/g, ''), ok = /^\d{8,9}$/.test(lic), nom = n.value.trim(); if (connu) return;
      /* nouvelle licence : le nom rempli pour la précédente s'en va */
      if (cle() === der) { if (dernier) msg.textContent = dernier; return; }
      if (this === l && n.dataset.rempli && n.dataset.rempli.toLowerCase() === n.value.trim().toLowerCase()) {
        n.value = nom = n.dataset.rempli = ''; [E.prenom, E.categorie, E.club].forEach(function (c) { if (c.dataset.auto && c.value === c.dataset.auto) { c.value = ''; if (c.selectedIndex < 0) c.selectedIndex = 0; c.dataset.auto = ''; } });
      }
      msg.textContent = !lic ? AIDE_LIC : !ok ? 'Tapez les 8 chiffres de votre licence.' : nom.length < 2 ? 'Tapez maintenant les deux premières lettres de votre nom : le reste se remplira.' : 'Recherche dans un instant…';
      if (ok && nom.length >= 2) pause = setTimeout(function () { if ((autos[lic] || 0) >= 3) { msg.textContent = 'Nom terminé ? Passez au champ suivant pour lancer la recherche.'; return; } chercher(true); }, 600);
    }
    function chercher(auto) {
      clearTimeout(pause); auto = auto === true;
      var lic = l.value.replace(/\s/g, ''), k = cle(); if (k === der || !/^\d{7,9}$/.test(lic) || n.value.trim().length < 2) return;
      der = k; var t = ++tour; msg.textContent = 'Recherche…';
      fetch(SB.BASE.replace('rest/v1/', 'functions/v1/insc-licence'), { method: 'POST', headers: { apikey: SB.KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ licence: lic, nom: n.value.trim() }) })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function () { return { vide: true }; }).then(function (r) {
          if (t !== tour || k !== cle()) return;
          champs.forEach(function (c) { if (c[0].dataset.auto && c[0].value === c[0].dataset.auto) { c[0].value = ''; c[0].dataset.auto = ''; } });
          if (!r.trouve && auto) autos[lic] = (autos[lic] || 0) + 1;
          if (!r.trouve && connu) { poser(E.prenom, connu.prenom); poser(E.categorie, connu.categorie); msg.textContent = 'Vos informations gardées sur cet appareil sont remplies : vérifiez-les.'; }
          else if (r.vide) msg.textContent = 'Remplissez la suite du formulaire.';
          else if (!r.trouve && auto && document.activeElement === n) msg.textContent = 'Pas encore trouvé : terminez votre nom, puis passez au champ suivant.';
          else if (!r.trouve) msg.textContent = RATE;
          else {
            /* nom complété : la partie ajoutée est sélectionnée, pour que continuer à taper la remplace */
            if (r.nom) { var tape = n.value.length, ici = document.activeElement === n; n.value = r.nom; n.dataset.auto = n.dataset.rempli = r.nom; der = k = cle(); if (ici && tape < r.nom.length) n.setSelectionRange(tape, r.nom.length); }
            poser(E.prenom, r.prenom); var ok = poser(E.categorie, r.categorie) || E.categorie.value === r.categorie;
            msg.textContent = ok ? 'Licence trouvée : vérifiez votre nom, votre prénom et votre catégorie.' : E.categorie.value ? 'Licence trouvée : votre catégorie habituelle est « ' + r.categorie + ' ». Vérifiez celle que vous avez choisie.' : 'Licence trouvée. Votre catégorie, « ' + r.categorie + ' », n’est pas admise à ce match : contactez l’organisateur.';
            /* club de la liste ITAC (code FFTir ou nom), s'il est dans l'annuaire ; sinon celui des résultats publiés */
            var itac = r.club && C.filter(function (c) { return c.numero_fftir === r.club || c.nom.toLowerCase() === r.club.toLowerCase(); });
            if (!connu) (itac && itac.length === 1 ? Promise.resolve(itac[0].nom) : clubConnu(n.value, r.prenom || '').then(function (c) { return c || (r.club && !/^\d+$/.test(r.club) ? r.club : ''); })).then(function (c) {
              if (t !== tour || k !== cle() || connu) return;
              if (poserClub(c)) { msg.textContent += ' Votre club est proposé aussi : vérifiez-le.'; dernier = msg.textContent; f.dispatchEvent(new Event('change')); }
            });
          }
          dernier = msg.textContent; f.dispatchEvent(new Event('change'));
        });
    }
    if (g.licence) { connu = souvenirs()[numLic(g.licence)] || null; E.souvenir.checked = !!connu; }
    /* décocher efface tout de suite ce qui était gardé */
    E.souvenir.addEventListener('change', function () { if (!E.souvenir.checked) retenir(l.value, null); });
    l.addEventListener('input', guider); n.addEventListener('input', guider);
    l.addEventListener('input', rappeler); l.addEventListener('change', rappeler);
    l.addEventListener('change', chercher); n.addEventListener('change', chercher);
    n.addEventListener('change', function () { if (/^Pas encore/.test(msg.textContent)) msg.textContent = dernier = RATE; });
  }
  /* champ « Club » : nom choisi dans la liste, code FFTir (7 chiffres) ou abréviation ; le code et l'abréviation sont remplacés par le nom.
     choisi(club) est appelé dès que le club est reconnu, sans attendre la sortie du champ ; choisi(null, plusieurs) quand il ne l'est pas. */
  function brancherClub(i, l, choisi) {
    var num = {}, noms = {}, abr = {}, der = null;
    function cle(t) { return String(t || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' '); }
    function ranger(o, k, c) { if (k) (o[k] = o[k] || []).push(c); }
    l.forEach(function (c) { ranger(num, c.numero_fftir, c); ranger(noms, cle(c.nom), c); ranger(abr, cle(c.abreviation), c); });
    function voir(sorti) {
      var v = i.value.trim(), n = v.replace(/\s/g, ''), code = /^\d+$/.test(n), t = code ? num[n] : noms[cle(v)] || (sorti && abr[cle(v)]) || null, c = t && t.length === 1 ? t[0] : null;
      if (!c && der && der.nom === v) c = der;  /* nom en double, déjà précisé par son code */
      i.setCustomValidity(code && !c ? 'Ce code de club n’est pas connu. Vérifiez les 7 chiffres ou tapez le nom du club.' : '');
      if (c) { if (i.value !== c.nom && (code || sorti)) i.value = c.nom; if (c !== der) { der = c; choisi(c); } return; }
      if (der || sorti || (t && t.length > 1) || (code && n.length >= 7)) { der = null; choisi(null, t && t.length > 1 ? 'plusieurs' : code && (sorti || n.length >= 7) ? 'code' : ''); }
    }
    i.addEventListener('input', function () { voir(false); }); i.addEventListener('change', function () { voir(true); });
  }
  function datalist(l) { return '<datalist id="insc-clubs">' + l.map(function (c) { return '<option value="' + esc(c.nom) + '">' + esc([c.abreviation, c.ville, c.numero_fftir].filter(Boolean).join(' – ')) + '</option>'; }).join('') + '</datalist>'; }
  function champ(id, lib, attrs, v, aide) {
    return '<label for="f-' + id + '">' + lib + '<input id="f-' + id + '" name="' + id + '" ' + attrs + ' value="' + esc(v) + '"' + (aide ? ' aria-describedby="a-' + id + '"' : '') + '>' +
      (aide ? '<small id="a-' + id + '">' + aide + '</small>' : '') + '</label>';
  }
  var OBL = ' <span class="obl">(obligatoire)</span>';
  function valeurs(f) { var o = {}; [].forEach.call(f.elements, function (e) { if (e.name && e.type !== 'checkbox' && e.type !== 'radio') o[e.name] = e.value; }); return o; }
  function coches(f, n) { return [].filter.call(f.elements, function (e) { return e.name === n && e.checked; }).map(function (e) { return e.value; }); }
  /* ---- « Ce qui sera enregistré » : tenu à jour pendant la saisie, d'après les données mêmes de l'envoi ----
     lignes() rend [clé, libellé, valeur, obligatoire, champ à contrôler] ; notes : ce qui est enregistré en plus, ou ne l'est pas. */
  function recap(f, bouton, notes, lignes, suivis) {
    var d = document.createElement('div'), avant = null, large = window.matchMedia('(min-width:1000px)');
    d.className = 'rec-c np'; f.classList.add('a-recap');
    d.innerHTML = '<details class="rec"' + (large.matches ? ' open' : '') + '><summary><b>Ce qui sera enregistré</b><span class="rec-d"></span><span class="rec-r"></span></summary><div class="rec-l"><dl></dl>' + notes.map(function (n) { return '<p>' + n + '</p>'; }).join('') +
      '<p><b>Rien n’est enregistré avant d’appuyer sur « ' + bouton + ' ».</b></p></div></details>';
    f.insertBefore(d, f.firstChild);
    var dl = d.querySelector('dl'), res = d.querySelector('.rec-r'), boite = d.querySelector('.rec-l');
    function maj() {
      var l = lignes(), reste = 0, vus = {}, premier = null;
      dl.innerHTML = l.map(function (x) {
        var v = [].concat(x[2]).filter(Boolean), faux = v.length && x[4] && x[4].validity && !x[4].validity.valid, t = v.map(esc).join('<br>');
        if (x[3] && (!v.length || faux)) reste++;
        vus[x[0]] = t;
        return '<div data-r="' + x[0] + '"' + (avant && t && avant[x[0]] !== t ? ' class="maj"' : '') + '><dt>' + x[1] + '</dt><dd' + (v.length && !faux ? '' : ' class="' + (x[3] || faux ? 'rec-m' : 'rec-v') + '"') + '>' + (v.length ? t + (faux ? '<br><b>À compléter ou à corriger</b>' : '') : x[3] ? 'À remplir' : 'Rien') + '</dd></div>';
      }).join('');
      var ch = avant && l.filter(function (x) { return vus[x[0]] && avant[x[0]] !== vus[x[0]]; })[0]; if (ch) d.querySelector('.rec-d').textContent = ch[1] + ' : ' + [].concat(ch[2]).filter(Boolean).join(', ');
      res.textContent = reste ? 'Encore ' + pl(reste, 'information') + (reste > 1 ? ' obligatoires' : ' obligatoire') : 'Tout ce qui est obligatoire est rempli';
      premier = dl.querySelector('.maj'); avant = vus;
      if (premier && boite.scrollHeight > boite.clientHeight) boite.scrollTop = premier.offsetTop - boite.clientHeight / 3;
    }
    var t = 0;
    function bientot() { clearTimeout(t); t = setTimeout(function () { var l = {}; lignes().forEach(function (x) { l[x[0]] = [].concat(x[2]).filter(Boolean).map(esc).join('<br>') + (x[4] && x[4].validity && !x[4].validity.valid ? '!' : ''); }); var c = JSON.stringify(l); if (c !== maj.c) { maj.c = c; maj(); } }, 60); }
    ['input', 'change', 'click'].forEach(function (e) { f.addEventListener(e, bientot); });
    /* téléphone : le bandeau déplié se referme dès qu'on revient au formulaire, pour ne pas cacher les champs */
    f.addEventListener('focusin', function (e) { if (!large.matches && !d.contains(e.target)) d.firstChild.open = false; });
    var o = new MutationObserver(bientot); [f.querySelector('.v-zone')].concat(suivis || []).forEach(function (z) { if (z) o.observe(z, { childList: true, characterData: true, subtree: true }); });
    maj();
  }
  function restantes(s) { return Math.max(0, s.places - s.prises); }
  function parJour(series, rendu) {
    var j = '', o = '';
    series.forEach(function (s) { if (s.jour !== j) { if (j) o += '</div>'; j = s.jour; o += '<h3 class="cal-month">' + le(j) + '</h3><div class="insc-series">'; } o += rendu(s); });
    return o + (j ? '</div>' : '');
  }
  function dates(m) {
    var a = m.series[0].jour, b = m.series[m.series.length - 1].jour;
    return a === b ? 'Le ' + le(a) : 'Du ' + le(a) + ' au ' + le(b);
  }
  function ou(m) { return [m.lieu, (m.code_postal ? m.code_postal + ' ' : '') + m.ville].filter(Boolean).join(', '); }

  /* bouton « Partager ce match » (js/share.js) : e-mail, réseaux sociaux, SMS, copie.
     Il donne toujours l'adresse publique du match, jamais un lien secret. */
  function partager(m, avant) {
    if (!window.MTS_PARTAGE) return null;
    var d = dates(m), w = window.MTS_PARTAGE({ url: adresse('inscription.html?m=' + m.id), sujet: 'Match de tir : ' + m.titre, titre: m.titre + ', ' + d.charAt(0).toLowerCase() + d.slice(1) + ', à ' + m.ville + '. Inscription en ligne :', bouton: 'Partager ce match', menu: 'Le lien d’inscription au match' });
    if (avant) { if (avant.classList.contains('share-wrap')) avant.replaceWith(w); else avant.appendChild(w); }
    return w;
  }

  /* bouton « Ajouter à mon agenda » du tireur (js/agenda.js) : de l'entrée sur le pas de tir à la fin de sa série.
     o : titre, lieu et ville, épreuve, jour, heures, contact et numéro du match ; le lien secret n'y est jamais. */
  function agenda(o, dans) {
    if (!window.MTS_AGENDA || !dans) return;
    dans.appendChild(window.MTS_AGENDA.bouton({ titre: 'Match : ' + o.titre, lieu: ou(o), jour: o.jour, debut: o.entree || o.debut, arret: o.fin, id: o.match + '-' + o.jour + '-' + o.debut.replace(':', ''),
      texte: [o.epreuve, entree(o), 'Début du match : ' + h(o.debut), o.fin ? 'Fin prévue : ' + h(o.fin) : 'Heure de fin non indiquée : durée d’une heure par défaut', 'Contact du club : ' + o.contact, adresse('inscription.html?m=' + o.match)].filter(Boolean).join('\n') }));
  }

  /* ---- affiche du match : image ou PDF, dans le stockage public « affiches » ---- */
  var MAX_AFF = 5 * 1024 * 1024;
  function urlAffiche(m) { return SB.BASE.replace('rest/v1/', 'storage/v1/object/public/affiches/') + m.affiche; }
  function estPdf(m) { return /\.pdf$/.test(m.affiche); }
  function vueAffiche(m) {
    if (!m.affiche) return '';
    var u = esc(urlAffiche(m));
    return estPdf(m) ? '<p class="m-acts"><a href="' + u + '" target="_blank" rel="noopener">Voir l’affiche (PDF, nouvel onglet)</a></p>'
      : '<p class="insc-aff"><a href="' + u + '" target="_blank" rel="noopener" aria-label="Agrandir l’affiche (nouvel onglet)"><img src="' + u + '" alt="Affiche du match ' + esc(m.titre) + '" loading="lazy"></a></p>';
  }
  /* image réduite à 1800 points et enregistrée en JPEG : plus légère, et sans les données cachées de la photo (lieu, appareil) */
  function preparerAffiche(f) {
    if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) return f.size <= MAX_AFF ? Promise.resolve(f) : Promise.reject(new Error('Ce PDF dépasse 5 Mo. Choisissez un fichier plus léger.'));
    var u = URL.createObjectURL(f);
    return new Promise(function (ok, ko) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ko(new Error('Ce fichier n’est pas une image lisible. Choisissez une image JPEG ou PNG, ou un PDF.')); }; i.src = u; })
      .then(function (i) {
        var k = Math.min(1, 1800 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k));
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
        return new Promise(function (ok, ko) { c.toBlob(function (b) { if (b && b.size <= MAX_AFF) ok(b); else ko(new Error('Cette image est trop lourde.')); }, 'image/jpeg', .88); });
      }).then(function (b) { URL.revokeObjectURL(u); return b; }, function (e) { URL.revokeObjectURL(u); throw e; });
  }
  /* bandeau avec le QR code de la page du match, sous l'affiche (js/qr.js) ; en cas d'échec, l'affiche part telle quelle */
  function avecQR(f, id) {
    return Promise.resolve(window.MTS_QR_PRET).then(function (Q) {
      if (!Q) return f;
      var u = Q.site + 'inscription.html?m=' + id, t = 'Scannez pour vous inscrire';
      return (f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '') ? Q.affichePdf : Q.image)(f, u, t);
    }).then(function (b) { return b.size <= MAX_AFF ? b : f; }, function () { return f; });
  }
  function envoyerAffiche(jeton, a, id) {
    if (!a || !(a.fichier || a.retirer)) return Promise.resolve();
    if (a.fichier && id) return avecQR(a.fichier, id).then(function (b) { return envoyerAffiche(jeton, { fichier: b }); });
    var d = new FormData(); d.append('jeton', jeton);
    if (a.fichier) d.append('fichier', a.fichier, 'affiche'); else d.append('retirer', '1');
    return fetch(SB.BASE.replace('rest/v1/', 'functions/v1/insc-affiche'), { method: 'POST', headers: { apikey: SB.KEY }, body: d }).then(function (r) {
      if (r.ok) return;
      throw new Error(r.status === 413 ? 'L’affiche est trop lourde (5 Mo au plus).' : r.status === 415 ? 'L’affiche doit être une image ou un PDF.' : 'L’affiche n’a pas pu être envoyée.');
    }, function () { throw new Error('L’affiche n’a pas pu être envoyée. Vérifiez le réseau.'); });
  }
  /* itinéraire : recherche Google Maps sur l'adresse du match ; sans adresse, sur le nom du club */
  function lienMaps(m) {
    var ville = [m.code_postal, m.ville].filter(Boolean).join(' ');
    return '<a href="https://www.google.com/maps/search/?api=1&amp;query=' + encodeURIComponent((m.lieu || m.club) + ', ' + ville) + '" target="_blank" rel="noopener">Ouvrir dans Google Maps (nouvel onglet)</a>';
  }
  function lienClub(m) { return /^https?:\/\//i.test(m.site || '') ? '<a href="' + esc(m.site) + '" target="_blank" rel="noopener nofollow ugc">Voir le site du club (nouvel onglet)</a>' : ''; }

  /* ---- code postal et ville : communes lues au service public geo.api.gouv.fr ----
     Une seule commune : la ville est remplie. Plusieurs : liste à choisir. Service en panne : ville à taper. */
  var AIDE_CP = 'La ville se remplit automatiquement avec le code postal.';
  function champsVille(v, hors) {
    return '<div class="row2">' + champ('code_postal', 'Code postal' + OBL, 'required maxlength="5" inputmode="numeric" autocomplete="postal-code"', v.code_postal) +
      '<label for="f-ville">Ville' + OBL + '<span class="v-zone"></span></label></div><p class="v-msg" id="v-msg" aria-live="polite"></p>' +
      (hors ? '<label class="ck"><input type="checkbox" name="etranger" value="1"' + (v.etranger ? ' checked' : '') + '><span>J’habite hors de France</span></label>' : '');
  }
  var CENTRES = {};
  /* position du match pour la carte : l'adresse du stand si elle est reconnue avec certitude, sinon le centre de la commune */
  function position(p) {
    var c = CENTRES[p.code_postal + '|' + p.ville], centre = c ? { lon: c[0], lat: c[1] } : null;
    if (!(p.lieu || '').trim()) return Promise.resolve(centre);
    var fin = new Promise(function (ok) { setTimeout(function () { ok(centre); }, 3000); });
    return Promise.race([fin, fetch('https://data.geopf.fr/geocodage/search?limit=1&postcode=' + encodeURIComponent(p.code_postal) + '&q=' + encodeURIComponent((p.lieu + ' ' + p.ville).slice(0, 200))).then(function (x) { if (!x.ok) throw new Error(x.status); return x.json(); })
      .then(function (d) { var f = d.features && d.features[0]; return f && f.properties.score >= .6 && /^(housenumber|street|locality)$/.test(f.properties.type) ? { lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] } : centre; })
      .catch(function () { return centre; })]);
  }
  function communes(code) {
    if (code === '98000') { CENTRES['98000|Monaco'] = [7.4246, 43.7384]; return Promise.resolve(['Monaco']); }
    return fetch('https://geo.api.gouv.fr/communes?codePostal=' + code + '&fields=nom,centre&format=json').then(function (x) { if (!x.ok) throw new Error(x.status); return x.json(); })
      .then(function (l) { return l.map(function (c) { if (c.centre) CENTRES[code + '|' + c.nom] = c.centre.coordinates; return c.nom; }).sort(function (a, b) { return a.localeCompare(b, 'fr'); }); });
  }
  function brancherVille(f, v) {
    var cp = f.elements.code_postal, hors = f.elements.etranger, z = f.querySelector('.v-zone'), m = f.querySelector('#v-msg'), tour = 0;
    cp.setAttribute('aria-describedby', 'v-msg');
    function dire(t, ko) { m.textContent = t; m.className = 'v-msg' + (ko ? ' ko' : ''); cp.setAttribute('aria-invalid', ko ? 'true' : 'false'); }
    function saisie(val, fixe) { z.innerHTML = '<input id="f-ville" name="ville" required maxlength="80" autocomplete="' + (fixe ? 'off' : 'address-level2') + '" value="' + esc(val) + '"' + (fixe ? ' readonly' : '') + '>'; }
    function cle(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').replace(/\bste\b/g, 'sainte').replace(/\bst\b/g, 'saint').trim(); }
    function chercher(garde) {
      var code = cp.value.replace(/\D/g, '').slice(0, 5), n = ++tour; cp.value = code;
      if (hors && hors.checked) { cp.value = ''; cp.disabled = true; cp.setCustomValidity(''); saisie(garde || '', false); dire('Écrivez votre ville et votre pays.'); return; }
      cp.disabled = false;
      if (code.length < 5) { saisie('', true); cp.setCustomValidity(code ? 'Le code postal a 5 chiffres.' : ''); dire(AIDE_CP); return; }
      saisie('', true); cp.setCustomValidity('Attendez la vérification du code postal.'); dire('Recherche de la ville…');
      communes(code).then(function (l) {
        if (n !== tour) return;
        if (!l.length) { cp.setCustomValidity('Ce code postal n’existe pas.'); dire('Ce code postal n’existe pas. Vérifiez les 5 chiffres, sans CEDEX.', true); return; }
        cp.setCustomValidity('');
        if (l.length === 1) { saisie(l[0], true); dire('Ville trouvée : ' + l[0] + '.'); return; }
        z.innerHTML = '<select id="f-ville" name="ville" required><option value="">Choisir</option>' + l.map(function (c) { return '<option' + (garde && cle(c) === cle(garde) ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select>';
        dire(l.length + ' communes ont ce code postal : choisissez la ville.');
      }).catch(function () { if (n !== tour) return; cp.setCustomValidity(''); saisie(garde || '', false); dire('La recherche de la ville ne répond pas. Écrivez la ville.'); });
    }
    cp.addEventListener('input', function () { chercher(); });
    if (hors) hors.addEventListener('change', function () { chercher(); (hors.checked ? $('f-ville') : cp).focus(); });
    chercher(v.ville);
    f.chercherVille = chercher;
    /* match créé avant l'ajout du code postal : sa ville reste affichée */
    if (!cp.value && v.ville && !(hors && hors.checked)) saisie(v.ville, true);
  }

  /* ---- liste ---- */
  function liste() {
    rpc('insc_liste').then(function (l) {
      function places(m) { var n = m.series.reduce(function (t, s) { return t + (s.passee ? 0 : restantes(s)); }, 0); return !m.inscriptible ? 'Inscriptions closes' : n ? pl(n, 'place') + (n > 1 ? ' libres' : ' libre') : 'Complet'; }
      if (window.mtsCarteMatchs) window.mtsCarteMatchs(l, { esc: esc, dates: dates, ou: ou, places: places, maps: lienMaps });
      zone.innerHTML = l.map(function (m) {
        var n = m.series.reduce(function (t, s) { return t + (s.passee ? 0 : restantes(s)); }, 0), a = m.series[0].jour;
        return '<article class="match card"><div class="m-date" aria-hidden="true"><b>' + (+a.slice(8)) + '</b><span>' + new Date(a + 'T12:00:00').toLocaleDateString('fr-FR', { month: 'short' }) + '</span></div>' +
          '<div class="m-body"><h3>' + esc(m.titre) + '</h3><p class="m-when">' + dates(m) + '</p><p>' + esc(ou(m)) + '</p><p class="m-org">' + esc(m.club) + '</p>' +
          '<p>' + (!m.inscriptible ? 'Inscriptions closes' : n ? pl(n, 'place') + (n > 1 ? ' libres' : ' libre') : 'Complet') + (m.limite && m.inscriptible ? ' · jusqu’au ' + le(m.limite, true) : '') + '</p>' +
          '<p class="m-acts"><a class="cal-b" href="inscription.html?m=' + m.id + '">' + (m.inscriptible && n ? 'Voir et s’inscrire' : 'Voir le match') + '<span class="insc-cache"> : ' + esc(m.titre) + '</span></a></p></div>' + (m.affiche && !estPdf(m) ? '<img class="insc-mini" src="' + esc(urlAffiche(m)) + '" alt="" loading="lazy">' : '') + '</article>';
      }).join('') || '<p>Aucun match n’est ouvert ici pour le moment. Voyez aussi le <a href="calendrier.html">calendrier</a>.</p>';
    }).catch(indispo);
  }

  /* ---- fiche et inscription ---- */
  function fiche() {
    var id = (/[?&]m=([0-9a-f-]{36})/.exec(location.search) || [])[1], garde = null, C = [], compteFait = false;
    if (!id) { zone.innerHTML = '<p>Choisissez d’abord un match dans la <a href="inscriptions.html">liste des matchs</a>.</p>'; return; }
    function dessiner(m) {
      if (!m) { zone.innerHTML = '<p>Ce match n’existe pas ou n’est plus en ligne. <a href="inscriptions.html">Voir les matchs</a></p>'; return; }
      document.title = m.titre + ' – Inscription – Prov – MonTirSportif';
      /* match privé : seul l'organisateur propose le partage */
      var sh = document.querySelector('main .actions .share-wrap'); if (sh) { if (m.prive) sh.remove(); else partager(m, sh); }
      $('insc-titre').textContent = m.titre;
      $('insc-lead').textContent = dates(m) + ', ' + ou(m) + '.';
      var g = garde || {}, dispo = m.inscriptible && m.series.some(function (s) { return !s.passee && restantes(s); });
      /* épreuves des séries ; une série ancienne sans épreuve laisse le choix au tireur */
      var E = m.epreuves.filter(function (x) { return m.series.some(function (s) { return s.epreuve === x; }); }), libreE = m.series.some(function (s) { return !s.epreuve; });
      function opt(l, v) { return (l.length > 1 ? '<option value="">Choisir</option>' : '') + l.map(function (x) { return '<option value="' + esc(x) + '"' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join(''); }
      zone.innerHTML = '<section><h2>Le match</h2><div class="card">' + (m.prive ? '<p><b>Match privé.</b> Il n’est pas dans la liste publique : gardez le lien de cette page.</p>' : '') + vueAffiche(m) + '<p><b>Organisateur :</b> ' + esc(m.club) + (m.site ? '<br>' + lienClub(m) : '') + '</p><p><b>Lieu :</b> ' + esc(ou(m)) + '<br>' + lienMaps(m) + '</p><p><b>Épreuves :</b> ' + m.epreuves.map(esc).join(', ') +
        '</p><p><b>Catégories :</b> ' + m.categories.map(esc).join(', ') + '</p>' + (m.limite ? '<p><b>Inscriptions jusqu’au :</b> ' + le(m.limite) + '</p>' : '') +
        (m.infos ? '<p class="insc-infos">' + esc(m.infos) + '</p>' : '') + '<p><b>Contact :</b> ' + esc(m.contact) + '</p></div></section>' +
        '<form class="annonce" id="insc-form" data-mts-prive><section><h2>Choisir une ou plusieurs séries</h2>' + (E.length > 1 ? '<label for="f-filtre">Votre épreuve<select id="f-filtre"><option value="">Toutes les épreuves</option>' + E.map(function (x) { return '<option' + (x === g.epreuve ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></label><p class="v-msg" id="f-filtre-msg" aria-live="polite"></p>' : '') + '<p>Chaque série correspond à une épreuve. L’heure en gras est celle du début du match'  + (m.series.some(function (s) { return s.fin; }) ? ', puis de la fin prévue' : '') + '. Vous pouvez choisir plusieurs séries.</p>' +
        parJour(m.series, function (s) {
          var r = restantes(s), non = !m.inscriptible || s.passee || !r;
          return '<label class="insc-serie' + (non ? ' non' : '') + '"><input type="checkbox" name="serie" value="' + s.id + '"' + (non ? ' disabled' : '') + '><span><b>' + plage(s) + '</b>' + (s.epreuve ? '<em class="insc-ep">' + esc(s.epreuve) + '</em>' : '') + (s.entree ? '<small>' + entree(s) + '</small>' : '') + '<small>' +
            (s.passee ? 'Passée' : r ? pl(r, 'place') + (r > 1 ? ' libres' : ' libre') + ' sur ' + s.places : 'Complet') + '</small></span></label>';
        }) + '<p class="v-msg" id="f-series-msg" role="status" style="margin-top:.7rem;font-weight:700"></p></section>' + (!dispo ? '<p class="card">' + (m.inscriptible ? 'Toutes les séries sont complètes.' : 'Les inscriptions à ce match sont closes.') + ' Pour toute question, contactez l’organisateur.</p></form>' :
        '<section><h2>Vos informations</h2><div class="insc-champs">' +
        champ('licence', 'Numéro de licence' + OBL, 'required minlength="5" maxlength="16" inputmode="numeric" autocomplete="off" aria-describedby="lic-msg"', g.licence) + '<p class="v-msg" id="lic-msg" role="status">' + AIDE_LIC + '</p>' +
        '<div class="row2">' + champ('nom', 'Nom' + OBL, 'required maxlength="80" autocomplete="family-name"', g.nom) + champ('prenom', 'Prénom' + OBL, 'required maxlength="80" autocomplete="given-name"', g.prenom) + '</div>' +
        champ('club', 'Club' + OBL, 'required minlength="2" maxlength="120" list="insc-clubs" autocomplete="off"', g.club, 'Tapez le nom, la ville ou le code FFTir du club (7 chiffres), ou écrivez son nom s’il n’est pas proposé.') + datalist(C) +
        champsVille(g, true) +
        '<div class="row2"><label for="f-categorie">Catégorie' + OBL + '<select id="f-categorie" name="categorie" required>' + opt(m.categories, g.categorie) + '</select></label>' +
        (libreE ? '<label for="f-epreuve">Épreuve' + OBL + '<select id="f-epreuve" name="epreuve" required>' + opt(m.epreuves, g.epreuve) + '</select></label>' : '') + '</div>' +
        '<div class="row2">' + champ('email', 'E-mail' + OBL, 'type="email" required maxlength="160" autocomplete="email"', g.email) + champ('telephone', 'Téléphone (facultatif)', 'type="tel" maxlength="30" autocomplete="tel"', g.telephone) + '</div>' +
        '<label class="ck"><input type="checkbox" name="accord" value="1" required><span>J’accepte que ces informations soient enregistrées pour organiser ce match. Pour un mineur, je suis son responsable légal ou j’ai son accord.</span></label>' +
        '<label class="ck"><input type="checkbox" name="souvenir" value="1"><span>Garder mes informations sur cet appareil (facultatif). La prochaine fois, taper ma licence remplira tout le formulaire. À éviter sur un ordinateur partagé. Décochez pour les effacer.</span></label>' +
        (compteFait ? '' : '<label class="ck"><input type="checkbox" name="compte" value="1"><span>Créer aussi mon compte MonTirSportif gratuit avec cet e-mail (facultatif). Il garde vos favoris et vos données d’entraînement sur tous vos appareils.</span></label>') +
        '<p class="insc-rgpd">Seuls l’organisateur et MonTirSportif, qui gère l’outil, voient vos informations. Elles sont effacées au plus tard un an après le match. Vous pouvez vous désinscrire à tout moment avec votre lien personnel. <a href="inscriptions.html#donnees">Vos données</a></p>' +
        '<p><button type="submit" class="dop-btn">Valider mon inscription</button></p></div></section></form>');
      var f = $('insc-form'); if (dispo) { brancherVille(f, g); brancherClub(f.elements.club, C, function () {}); }
      /* filtre par épreuve : montre seulement les séries de l'épreuve choisie */
      var fi = $('f-filtre');
      function filtrer() {
        var v = fi.value, n = 0;
        [].forEach.call(f.querySelectorAll('.insc-serie'), function (l) {
          var i = l.querySelector('input'), s = m.series.filter(function (x) { return x.id === i.value; })[0], ok = !v || !s.epreuve || s.epreuve === v;
          /* une série déjà cochée reste visible : on peut en ajouter dans une autre épreuve */
          l.hidden = !ok && !i.checked; if (ok) n++;
        });
        [].forEach.call(f.querySelectorAll('.insc-series'), function (z) { var vide = !z.querySelector('.insc-serie:not([hidden])'); z.hidden = vide; z.previousElementSibling.hidden = vide; });
        $('f-filtre-msg').textContent = v ? pl(n, 'série') + ' pour cette épreuve.' : '';
      }
      if (fi) { fi.addEventListener('change', filtrer); filtrer(); }
      if (dispo) brancherLicence(f, g, C);
      /* une ou plusieurs séries : chacune donne une inscription à part, avec son propre lien */
      function choisies() { var c = coches(f, 'serie'); return m.series.filter(function (x) { return c.indexOf(x.id) >= 0; }); }
      function epreuve(s, p) { return s.epreuve || p.epreuve || ''; }
      function donnees() { var p = valeurs(f); p.accord = 'true'; p.etranger = coches(f, 'etranger').length ? 'true' : ''; return p; }
      /* deux séries à la même heure : prévenir, sans bloquer */
      function verifierSeries() {
        var c = choisies(), t = [], cases = [].slice.call(f.querySelectorAll('input[name=serie]'));
        c.forEach(function (a, i) {
          c.slice(i + 1).forEach(function (b) {
            if (a.jour === b.jour && (a.debut === b.debut || (a.debut < b.debut ? a.fin && a.fin > b.debut : b.fin && b.fin > a.debut))) t.push(le(a.jour, true) + ', ' + h(a.debut) + ' et ' + h(b.debut));
          });
        });
        var z = $('f-series-msg'), x = (c.length > 1 ? c.length + ' séries choisies.' : '') + (t.length ? ' Attention, des séries se chevauchent : ' + t.join(' ; ') + '.' : '');
        if (z.textContent !== x) z.textContent = x;
        cases.forEach(function (i) { i.setCustomValidity(''); });
        var v = !c.length && cases.filter(function (i) { return !i.disabled && !i.closest('.insc-serie').hidden; })[0];
        if (v) v.setCustomValidity('Choisissez au moins une série.');
      }
      if (dispo) { f.addEventListener('change', verifierSeries); verifierSeries(); }
      /* mêmes mises en forme que la base : nom en majuscules, licence sans espace, e-mail en minuscules */
      if (dispo) recap(f, 'Valider mon inscription', ['La date et l’heure de votre accord sont enregistrées aussi.', 'Dès que vous les tapez, votre licence et le début de votre nom servent à chercher votre nom, votre prénom, votre catégorie et votre club.'], function () {
        var p = donnees(), c = choisies(), E = f.elements, seule = c.length === 1 && c[0];
        return (c.length > 1 ? [['serie', 'Séries', c.map(function (s) { return le(s.jour) + ', ' + plage(s) + (epreuve(s, p) ? ' : ' + epreuve(s, p) : ''); }), 1]].concat(c.every(function (s) { return epreuve(s, p); }) ? [] : [['epreuve', 'Épreuve', '', 1]]) :
          [['serie', 'Série', seule && [le(seule.jour) + ', ' + plage(seule), entree(seule)], 1], ['epreuve', 'Épreuve', seule ? epreuve(seule, p) : p.epreuve, 1]]).concat([
          ['licence', 'Licence', p.licence.replace(/[^0-9a-z]/gi, '').toUpperCase(), 1, E.licence], ['nom', 'Nom', p.nom.trim().toUpperCase(), 1, E.nom], ['prenom', 'Prénom', p.prenom.trim(), 1, E.prenom], ['club', 'Club', p.club.trim(), 1, E.club],
          ['ville', 'Ville', [p.etranger ? '' : p.code_postal, p.ville].filter(Boolean).join(' '), 1, p.etranger ? E.ville : E.code_postal], ['categorie', 'Catégorie', p.categorie, 1], ['email', 'E-mail', p.email.trim().toLowerCase(), 1, E.email], ['telephone', 'Téléphone', p.telephone.trim(), 0],
          ['accord', 'Votre accord', coches(f, 'accord').length && 'Donné', 1], ['souvenir', 'Gardé sur cet appareil', coches(f, 'souvenir').length ? 'Vos informations' : 'Non demandé', 0]], E.compte ? [['compte', 'Compte MonTirSportif', coches(f, 'compte').length ? 'À créer avec cet e-mail' : 'Non demandé', 0]] : []);
      });
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var veut = coches(f, 'compte').length > 0, souv = coches(f, 'souvenir').length > 0, c = choisies(), p = donnees(), faits = [], rates = [];
        if (!c.length) { message('Choisissez au moins une série.'); return; }
        occuper(f.querySelector('[type=submit]'), function () {
          /* l'une après l'autre : une série refusée n'empêche pas les autres */
          return c.reduce(function (suite, s) {
            return suite.then(function () {
              var q = Object.assign({}, p, { serie: s.id, epreuve: epreuve(s, p) });
              return rpc('insc_inscrire', { p: q }).then(function (r) { faits.push({ s: s, p: q, jeton: r.jeton }); }, function (err) { rates.push({ s: s, p: q, raison: err.message }); });
            });
          }, Promise.resolve()).then(function () {
            if (!faits.length) throw new Error(rates.map(function (r) { return (c.length > 1 ? nomSerie(r) + ' : ' : '') + r.raison; }).join(' '));
            retenir(p.licence, souv ? p : null);
            garde = Object.assign({}, p, { epreuve: c.length === 1 ? faits[0].p.epreuve : '' }); confirmer(m, faits, rates, p, veut);
          });
        });
      });
    }
    function nomSerie(i) { return le(i.s.jour) + ' à ' + h(i.s.debut) + ', ' + i.p.epreuve; }
    function confirmer(m, faits, rates, p, veut) {
      var un = faits.length === 1, s = faits[0].s;
      message((un ? 'Inscription enregistrée : ' : faits.length + ' inscriptions enregistrées : ') + p.prenom + ' ' + p.nom + ', ' + faits.map(nomSerie).join(' ; ') + '.' + (un && s.entree ? ' ' + entree(s) + '.' : '') +
        (rates.length ? ' Attention : ' + pl(rates.length, 'série') + (rates.length > 1 ? ' n’ont pas été enregistrées' : ' n’a pas été enregistrée') + ', voir ci-dessous.' : ''), !rates.length);
      zone.innerHTML = '<section><h2>' + (rates.length ? 'Inscription en partie enregistrée' : 'C’est fait') + '</h2>' +
        (rates.length ? '<div class="card"><h3>Non enregistré</h3><ul>' + rates.map(function (r) { return '<li><b>' + esc(nomSerie(r)) + '</b> : ' + esc(r.raison) + '</li>'; }).join('') + '</ul></div>' : '') +
        '<p id="insc-mail" aria-live="polite">' + 'Envoi de l’e-mail de confirmation…' + '</p>' +
        (veut ? '<p id="insc-compte" aria-live="polite">Création de votre compte MonTirSportif…</p>' : '') +
        (un ? '' : '<p>Chaque série a son propre lien : vous pouvez vous désinscrire de l’une et garder les autres.</p>') +
        faits.map(function (i, n) {
          return blocLien(un ? 'Votre lien de désinscription' : esc(nomSerie(i)), (!un && i.s.entree ? entree(i.s) + '. ' : '') + 'Gardez ce lien : il sert à revoir votre inscription ou à vous désinscrire' + (un ? '' : ' de cette série') + '.', adresse('inscription-annuler.html#k=' + i.jeton)) +
            (un ? '' : '<div class="insc-part" id="insc-ag-' + n + '"></div>');
        }).join('') +
        '<p class="m-acts"><button type="button" class="ics" id="insc-encore">Faire une autre inscription</button></p><div class="insc-part" id="insc-suite"></div></section>';
      faits.forEach(function (i, n) {
        agenda({ titre: m.titre, lieu: m.lieu, code_postal: m.code_postal, ville: m.ville, epreuve: i.p.epreuve, jour: i.s.jour, entree: i.s.entree, debut: i.s.debut, fin: i.s.fin, contact: m.contact, match: m.id }, $(un ? 'insc-suite' : 'insc-ag-' + n));
      });
      if (!m.prive) partager(m, $('insc-suite'));
      courriel('inscription', faits.map(function (i) { return i.jeton; })).then(function (n) {
        var z = $('insc-mail'); if (!z) return;
        z.textContent = n ? 'Un e-mail de confirmation part à ' + p.email + (un ? '' : n === faits.length ? ', avec toutes vos séries' : ', avec ' + pl(n, 'série') + ' sur ' + faits.length + '. Copiez aussi les liens ci-dessous') + '. Regardez aussi dans les courriers indésirables.' :
          'L’e-mail de confirmation n’a pas pu partir, mais ' + (un ? 'votre inscription est bien enregistrée. Copiez le lien ci-dessous.' : 'vos inscriptions sont bien enregistrées. Copiez les liens ci-dessous.');
      });
      if (veut) compte(p.email).then(function (ok) {
        if (ok) compteFait = true;
        var z = $('insc-compte'); if (!z) return;
        if (ok) z.textContent = 'Compte MonTirSportif : un e-mail avec un lien de connexion part à ' + p.email + '. Ouvrez ce lien pour activer votre compte. Il n’y a pas de mot de passe.';
        else z.innerHTML = 'Votre compte n’a pas pu être créé, mais votre inscription au match est bien enregistrée. <a href="' + COMPTE.RETOUR + '">Créer mon compte plus tard</a>';
      });
      $('insc-encore').addEventListener('click', function () { message(''); charger(); });
    }
    function charger() { return rpc('insc_fiche', { p_id: id }).then(dessiner).catch(indispo); }
    clubs().then(function (l) { C = l; charger(); });
  }

  /* ---- formulaire d'un match : création et modification ---- */
  function deux(n) { return (n < 10 ? '0' : '') + n; }
  function minutes(t) { return +t.slice(0, 2) * 60 + +t.slice(3); }
  function heure(n) { return deux(Math.floor(n / 60)) + ':' + deux(n % 60); }
  function formulaire(m, bouton, envoyer) {
    return Promise.all([window.mtsRef(), clubs(), SB.get('epreuves?select=groupe,libelle,avant_min,duree_elec,duree_papier&active=is.true&order=groupe_ordre,ordre')]).then(function (r) {
      var R = r[0], neuf = !m; m = m || { epreuves: [], series: [] };
      var E = r[2].map(function (e) { return e.libelle; }), K = R.catOrdre.map(function (c) { return R.cat[c]; });
      var autres = m.epreuves.filter(function (x) { return E.indexOf(x) < 0; });
      var plus = (m.categories || []).filter(function (x) { return K.indexOf(x) < 0; });
      function cases(n, l, choisis) { return '<div class="ck-grid">' + l.map(function (x) { return '<label class="ck"><input type="checkbox" name="' + n + '" value="' + esc(x) + '"' + (choisis.indexOf(x) >= 0 ? ' checked' : '') + '><span>' + esc(x) + '</span></label>'; }).join('') + '</div>'; }
      /* une partie repliable par discipline, avec le nombre d'épreuves cochées */
      function groupes() {
        var G = [], par = {};
        r[2].forEach(function (e) { if (!par[e.groupe]) { par[e.groupe] = []; G.push(e.groupe); } par[e.groupe].push(e.libelle); });
        return G.map(function (g) {
          var ouvert = par[g].some(function (x) { return m.epreuves.indexOf(x) >= 0; });
          return '<details class="e-grp"' + (ouvert ? ' open' : '') + '><summary><b>' + esc(g) + '</b> <span class="e-nb"></span></summary>' + cases('epreuves', par[g], m.epreuves) + '</details>';
        }).join('');
      }
      function ligne(s) {
        return '<fieldset class="insc-ligne" data-id="' + esc(s.id || '') + '"><legend>Série</legend><label class="s-ep-l">Épreuve de cette série<select class="s-epreuve" required data-v="' + esc(s.epreuve || '') + '"' + (s.prises && s.epreuve ? ' disabled' : '') + '></select></label>' + '<div class="insc-l4"><label>Date<input type="date" class="s-jour" required value="' + esc(s.jour) +
          '"></label><label>Début du match<input type="time" class="s-debut" required value="' + esc(s.debut) + '"></label><label>Places<input type="number" class="s-places" required min="' + Math.max(1, s.prises || 0) + '" max="200" inputmode="numeric" value="' + esc(s.places) +
          '"></label><label>Entrée sur le pas de tir (facultatif)<input type="time" class="s-entree" value="' + esc(s.entree) + '"></label><label>Fin du match (facultatif)<input type="time" class="s-fin" value="' + esc(s.fin) + '"></label></div>' +
          (s.prises ? '<small>' + pl(s.prises, 'inscrit') + ' : cette série garde son épreuve et ne peut pas être supprimée.</small>' : '<button type="button" class="ics s-moins">Supprimer cette série</button>') + '</fieldset>';
      }
      var f = document.createElement('form'); f.className = 'annonce insc-champs';  /* ordre : ce qui vaut pour tout le match d'abord, les séries en dernier */ f.setAttribute('data-mts-prive', '');
      function choix(v, titre, texte, coche) { return '<label class="insc-serie"><input type="radio" name="visible" value="' + v + '" required' + (coche ? ' checked' : '') + '><span><b>' + titre + '</b><small>' + texte + '</small></span></label>'; }
      f.innerHTML = '<fieldset><legend>Le match est-il public ou privé ?' + OBL + '</legend><div class="insc-series">' +
        choix('public', 'Public', 'Visible par tous, dans la liste et sur la carte.', !neuf && !m.prive) + choix('prive', 'Privé', 'Absent de la liste et de la carte. Il faut le lien pour le voir et s’inscrire.', !neuf && m.prive) + '</div></fieldset><h3>Le match</h3>' + champ('titre', 'Nom du match' + OBL, 'required minlength="3" maxlength="120" autocomplete="off"', m.titre) +
        champ('club', 'Club organisateur, ou code du club' + OBL, 'required minlength="2" maxlength="120" list="insc-clubs" autocomplete="off"', m.club, 'Tapez le nom, la ville, l’abréviation ou le code FFTir (7 chiffres). Le site et l’adresse connus se remplissent seuls.') + datalist(r[1]) + '<p class="v-msg" id="club-info" aria-live="polite"></p><p class="m-acts" id="club-stands"></p>' +
        champ('site', 'Lien vers le site du club (facultatif)', 'type="text" inputmode="url" maxlength="300" autocomplete="url"', m.site, 'Exemple : https://www.mon-club.fr') +
        champ('lieu', 'Stand et adresse', 'maxlength="200" autocomplete="off"', m.lieu) + champsVille(m) +
        '<h3>Les renseignements</h3>' + champ('limite', 'Fin des inscriptions', 'type="date"', m.limite) +
        '<label for="f-infos">Détails / Description<textarea id="f-infos" name="infos" rows="5" maxlength="2000" aria-describedby="a-infos">' + esc(m.infos) + '</textarea><small id="a-infos">Droits d’inscription, règlement sur place, cibles, récompenses, repas…</small></label>' +
        '<label for="f-affiche">' + (m.affiche ? 'Remplacer l’affiche' : 'Affiche du match (facultatif)') + '<input id="f-affiche" type="file" accept="image/jpeg,image/png,image/webp,application/pdf,.pdf" aria-describedby="a-affiche"><small id="a-affiche">Une image ou un PDF, 5 Mo au plus. Elle est visible par tous sur la page du match. Un bandeau avec le QR code de cette page est ajouté dessous.</small></label><p class="v-msg" id="aff-msg" aria-live="polite"></p>' +
        (m.affiche ? '<p><a href="' + esc(urlAffiche(m)) + '" target="_blank" rel="noopener">Voir l’affiche actuelle (nouvel onglet)</a></p><label class="ck"><input type="checkbox" id="aff-non"><span>Retirer l’affiche actuelle</span></label>' : '') +
        champ('contact', 'Contact affiché aux tireurs' + OBL, 'required minlength="5" maxlength="160" autocomplete="off"', m.contact, 'Un e-mail ou un téléphone, visible par tous sur la page du match.') +
        (neuf ? champ('email', 'Votre e-mail d’organisateur' + OBL, 'type="email" required maxlength="160" autocomplete="email"', '', 'Il n’est pas affiché. Vous y recevez le lien pour confirmer et gérer le match : vérifiez-le bien.') : '') +
        '<h3>Les épreuves et les catégories</h3>' +
        '<fieldset><legend>Épreuves' + OBL + '</legend>' + '<p>Ouvrez une discipline, ou cherchez par nom ou par code.</p><label for="e-q">Rechercher une épreuve<input id="e-q" type="search" autocomplete="off"></label><p class="v-msg" id="e-msg" aria-live="polite"></p>' + groupes() + champ('autres', 'Autres épreuves', 'maxlength="600" autocomplete="off"', autres.join(', '), 'Seulement si l’épreuve n’est pas dans la liste. Séparez-les par une virgule.') + '</fieldset>' +
        '<fieldset><legend>Catégories admises' + OBL + '</legend>' + cases('categories', K.concat(plus), neuf ? K : m.categories) + '</fieldset>' +
        '<h3>Les séries</h3><p>Chaque série correspond à <b>une épreuve</b>. Deux épreuves tirées en même temps ? Créez deux séries à la même heure, avec leurs places.</p><p>Indiquez le début du match. L’entrée sur le pas de tir et la fin sont proposées d’après l’épreuve de la série, quand sa durée est connue. Vous pouvez les changer ou les effacer.</p>' +
        '<label for="s-cibles">Type de cibles<select id="s-cibles"><option value="duree_papier">Papier</option><option value="duree_elec">Électroniques</option></select></label>' +
        '<p id="s-info" aria-live="polite"></p><div class="s-liste">' + (m.series.length ? m.series : [{ jour: '', debut: '09:00', places: 10 }]).map(ligne).join('') + '</div>' +
        '<p><button type="button" class="ics s-plus">Ajouter une série</button> <button type="button" class="ics s-prop">Remettre les heures proposées</button></p><p><small>Une série ajoutée suit la précédente, avec le temps de sortir, puis de s’installer.</small></p>' +
        (neuf ? '<label class="ck"><input type="checkbox" name="engage" required><span>J’organise ce match avec l’accord du club. J’utiliserai les informations des tireurs seulement pour ce match.</span></label>' : '') +
        '<p><button type="submit" class="dop-btn">' + bouton + '</button></p>';
      brancherVille(f, m);
      var q = f.querySelector('#e-q'), D = [].slice.call(f.querySelectorAll('.e-grp'));
      function sansAccent(t) { return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
      function compter() {
        D.forEach(function (d) { var n = d.querySelectorAll('input:checked').length; d.querySelector('.e-nb').textContent = pl(d.querySelectorAll('input').length, 'épreuve') + (n ? ', ' + pl(n, 'choisie') : ''); });
      }
      D.forEach(function (d) { d.avant = d.open; });
      q.addEventListener('input', function () {
        var mots = sansAccent(q.value).split(/\s+/).filter(Boolean), n = 0;
        D.forEach(function (d) {
          var g = sansAccent(d.querySelector('summary b').textContent), vus = 0;
          [].forEach.call(d.querySelectorAll('label.ck'), function (l) { var t = g + ' ' + sansAccent(l.textContent), ok = mots.every(function (x) { return t.indexOf(x) >= 0; }); l.hidden = !ok; if (ok) vus++; });
          d.hidden = !vus; d.open = mots.length ? vus > 0 : d.avant || !!d.querySelector('input:checked'); n += vus;
        });
        f.querySelector('#e-msg').textContent = !mots.length ? '' : n ? pl(n, 'épreuve') + (n > 1 ? ' trouvées.' : ' trouvée.') : 'Aucune épreuve trouvée. Vous pouvez l’écrire dans « Autres épreuves ».';
      });
      q.addEventListener('keydown', function (e) { if (e.key === 'Enter') e.preventDefault(); });
      f.addEventListener('change', compter); compter();
      var L = f.querySelector('.s-liste');
      function lire(x) { return { id: x.getAttribute('data-id'), epreuve: x.querySelector('.s-epreuve').value, jour: x.querySelector('.s-jour').value, debut: x.querySelector('.s-debut').value, entree: x.querySelector('.s-entree').value, fin: x.querySelector('.s-fin').value, places: x.querySelector('.s-places').value }; }
      function numeros() { [].forEach.call(L.children, function (x, i) { x.querySelector('legend').textContent = 'Série ' + (i + 1); }); }
      numeros();
      /* heures proposées : la plus longue des épreuves choisies. Une heure tapée ou effacée à la main n'est plus touchée. */
      /* club connu de la base : son site et l'adresse de son stand sont proposés. Un champ rempli à la main n'est jamais remplacé. */
      var club = null, fc = f.elements.club, fl = f.elements.lieu, fs = f.elements.site, fp = f.elements.code_postal, info = f.querySelector('#club-info'), zs = f.querySelector('#club-stands');
      function libre(i) { return !i.value || i.dataset.auto === i.value; }
      function poser(i, v) { if (libre(i)) i.value = i.dataset.auto = v || ''; }
      brancherClub(fc, r[1], function (c, souci) {
        club = c; zs.innerHTML = ''; info.className = 'v-msg' + (souci ? ' ko' : '');
        info.textContent = souci === 'plusieurs' ? 'Plusieurs clubs portent ce nom : tapez le code FFTir du vôtre.' : souci === 'code' ? 'Ce code n’est pas connu. Vérifiez les 7 chiffres ou tapez le nom du club.' : '';
        if (!c) {  /* club inconnu : le site et l'adresse du club précédent ne restent pas */
          [fs, fl, fp].forEach(function (i) { if (i.dataset.auto && i.value === i.dataset.auto) { i.value = i.dataset.auto = ''; if (i === fp) f.chercherVille(''); } });
          return;
        }
        var place = libre(fl) && libre(fp);
        poser(fs, c.site);
        if (!place) { info.textContent = 'Le lieu que vous avez saisi est gardé.'; return; }
        poser(fl, c.adresse); fp.value = fp.dataset.auto = c.code_postal || ''; f.chercherVille(c.ville);
        if (c.stands) {
          info.textContent = 'Ce club a plusieurs stands : choisissez celui du match.';
          zs.innerHTML = c.stands.map(function (x, i) { return '<button type="button" class="ics" data-stand="' + i + '">' + esc(x.nom) + '</button>'; }).join(' ');
          return;
        }
        info.textContent = c.adresse ? 'L’adresse du stand est proposée ci-dessous : vérifiez-la.' : c.code_postal ? 'La ville du club est proposée ci-dessous. Ajoutez l’adresse du stand.' : 'L’adresse de ce club n’est pas connue : indiquez le lieu du match.';
      });
      zs.addEventListener('click', function (e) {
        var b = e.target.closest('[data-stand]'), x = b && club && club.stands[b.dataset.stand]; if (!x) return;
        fl.value = fl.dataset.auto = x.adresse; fp.value = fp.dataset.auto = x.code_postal; f.chercherVille(x.ville);
        info.textContent = 'Adresse proposée : ' + x.adresse + '. Vérifiez-la ci-dessous.';
      });
      /* affiche : vérifiée dès le choix du fichier */
      var fa = f.querySelector('#f-affiche'), am = f.querySelector('#aff-msg'), pret = Promise.resolve(null);
      fa.addEventListener('change', function () {
        var x = fa.files[0]; fa.setCustomValidity(''); am.className = 'v-msg'; am.textContent = x ? 'Vérification du fichier…' : '';
        pret = x ? preparerAffiche(x).then(function (b) { am.textContent = 'Affiche prête : ' + x.name + '.'; return b; }) : Promise.resolve(null);
        pret.catch(function (e) { am.className = 'v-msg ko'; am.textContent = e.message; });
      });
      /* épreuves du match : cases cochées et texte libre ; virgules entre parenthèses gardées dans le nom de l'épreuve */
      function choisies() { return coches(f, 'epreuves').concat(f.elements.autres.value.split(/,(?![^(]*\))/).map(function (x) { return x.trim(); }).filter(Boolean)); }
      /* liste d'épreuves de chaque série, tenue à jour ; une seule épreuve : elle est choisie d'office */
      function epreuvesSeries() {
        var l = choisies();
        [].forEach.call(L.querySelectorAll('.s-epreuve'), function (i) {
          var v = i.value || i.dataset.v || '';
          /* épreuve décochée par erreur : retrouvée si elle est cochée à nouveau */
          if (v) i.dataset.v = v;
          i.innerHTML = '<option value="">' + (l.length ? 'Choisir' : 'Choisissez d’abord les épreuves du match') + '</option>' + l.map(function (x) { return '<option value="' + esc(x) + '">' + esc(x) + '</option>'; }).join('');
          i.value = l.indexOf(v) >= 0 ? v : l.length === 1 ? l[0] : '';
        });
      }
      var parLib = {}, cib = f.querySelector('#s-cibles'); r[2].forEach(function (e) { parLib[e.libelle] = e; });
      function reperes(ep) { var e = parLib[ep] || {}; return { avant: e.avant_min || 0, duree: e[cib.value] || 0 }; }
      function proposer(tout) {
        epreuvesSeries();
        [].forEach.call(L.children, function (x) {
          var d = x.querySelector('.s-debut').value, o = reperes(x.querySelector('.s-epreuve').value);
          [['.s-entree', d && o.avant ? minutes(d) - o.avant : -1], ['.s-fin', d && o.duree ? minutes(d) + o.duree : -1]].forEach(function (c) {
            var i = x.querySelector(c[0]); if (tout) delete i.dataset.main;
            if (!i.dataset.main) i.value = c[1] >= 0 && c[1] < 1440 ? heure(c[1]) : '';
          });
        });
        var t = [], vu = {};
        [].forEach.call(L.querySelectorAll('.s-epreuve'), function (i) {
          var e = i.value, o = reperes(e); if (!e || vu[e]) return; vu[e] = 1;
          t.push(e + ' : ' + (o.avant ? 'entrée ' + o.avant + ' minutes avant le match' : 'heure d’entrée non connue') + ', ' + (o.duree ? 'fin après ' + (o.duree >= 60 ? Math.floor(o.duree / 60) + '\u00a0h' + (o.duree % 60 ? '\u00a0' + deux(o.duree % 60) : '') : o.duree + ' minutes') : 'durée non connue, à vérifier') + '.');
        });
        t = t.length ? t.join(' ') : 'Choisissez l’épreuve de chaque série pour obtenir une proposition d’heures.';
        f.querySelector('#s-info').textContent = t;
      }
      /* heures déjà enregistrées, même vides : gardées telles quelles */
      if (!neuf) [].forEach.call(L.querySelectorAll('.s-entree,.s-fin'), function (i) { i.dataset.main = '1'; });
      f.addEventListener('input', function (e) {
        if (e.target.matches('.s-entree,.s-fin')) e.target.dataset.main = '1';
        else if (e.target.matches('.s-debut')) proposer();
      });
      f.addEventListener('change', function (e) { if (e.target.name === 'epreuves' || e.target.name === 'autres' || e.target === cib) proposer(); else if (e.target.matches('.s-epreuve')) { e.target.dataset.v = e.target.value; proposer(); } });
      f.querySelector('.s-prop').addEventListener('click', function () { proposer(true); });
      proposer();
      f.addEventListener('click', function (e) {
        if (e.target.closest('.s-plus')) {
          var d = L.lastElementChild ? lire(L.lastElementChild) : { jour: '', debut: '09:00', places: 10 }; d.id = '';
          /* la suivante commence après 5 minutes de sortie et le temps d'installation (15 minutes au moins), arrondi à 5 minutes */
          var suite = d.fin ? Math.ceil((minutes(d.fin) + Math.max(15, reperes(d.epreuve).avant + 5)) / 5) * 5 : 1440;
          if (L.lastElementChild) d.debut = suite < 1440 ? heure(suite) : '';
          d.entree = d.fin = '';
          L.insertAdjacentHTML('beforeend', ligne(d)); numeros(); proposer(); L.lastElementChild.querySelector('input').focus();
        }
        var x = e.target.closest('.s-moins'); if (x) { x.closest('fieldset').remove(); numeros(); f.querySelector('.s-plus').focus(); }
      });
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var p = donnees();
        var seules = p.epreuves.filter(function (x) { return !p.series.some(function (s) { return s.epreuve === x; }); });
        if (seules.length) { message('Ajoutez une série pour : ' + seules.join(', ') + '. Sinon, décochez cette épreuve.'); return; }
        occuper(f.querySelector('[type=submit]'), function () {
          return position(p).then(function (o) {
            if (!o && !neuf && m.code_postal === p.code_postal && m.ville === p.ville && typeof m.lat === 'number') o = m;
            if (o) { p.lat = o.lat; p.lon = o.lon; } return pret;
          }).then(function (b) { var n = f.querySelector('#aff-non'); return envoyer(p, { fichier: b, retirer: !!(n && n.checked) }); });
        });
      });
      function donnees() {
        var p = valeurs(f); p.epreuves = choisies(); delete p.autres;
        p.categories = coches(f, 'categories'); p.series = [].map.call(L.children, lire);
        p.prive = coches(f, 'visible')[0] === 'prive' ? 'true' : 'false';
        p.site = p.site.trim(); if (p.site && !/^https?:\/\//i.test(p.site)) p.site = 'https://' + p.site;
        return p;
      }
      recap(f, bouton, ['La position du match sur la carte est enregistrée aussi : elle est trouvée d’après l’adresse.', 'Le type de cibles n’est pas enregistré : il sert à proposer les heures.'].concat(neuf ? ['Le match est créé quand vous ouvrez le lien reçu par e-mail. Sans confirmation, tout est effacé au bout de 2 jours environ.'] : []), function () {
        var p = donnees(), E = f.elements, n = f.querySelector('#aff-non'), x = fa.files[0], v = coches(f, 'visible')[0];
        return [['visible', 'Visibilité', v && (v === 'prive' ? 'Privé' : 'Public'), 1], ['titre', 'Nom du match', p.titre.trim(), 1, E.titre], ['club', 'Club organisateur', p.club.trim(), 1, E.club], ['site', 'Site du club', p.site, 0],
          ['lieu', 'Stand et adresse', p.lieu.trim(), 0], ['ville', 'Ville', [p.code_postal, p.ville].filter(Boolean).join(' '), 1, E.code_postal],
          ['limite', 'Fin des inscriptions', p.limite && le(p.limite) + ' compris', 0], ['infos', 'Détails', p.infos.trim(), 0],
          ['affiche', 'Affiche', x ? (/\bko\b/.test(am.className) ? 'Fichier refusé' : x.name) : n && n.checked ? 'Retirée' : m.affiche ? 'Affiche actuelle gardée' : '', 0],
          ['contact', 'Contact affiché aux tireurs', p.contact.trim(), 1, E.contact]].concat(neuf ? [['email', 'Votre e-mail (non affiché)', p.email.trim().toLowerCase(), 1, E.email]] : [],
          [['epreuves', 'Épreuves', p.epreuves, 1], ['categories', 'Catégories admises', p.categories.join(', '), 1]],
          p.series.length ? p.series.map(function (s, i) {
            var ok = s.epreuve && s.jour && s.debut && s.places, t = [s.epreuve, [s.jour && le(s.jour), s.debut && plage(s)].filter(Boolean).join(', '), entree(s), s.places && pl(+s.places, 'place')];
            return ['s' + i, 'Série ' + (i + 1), t, 1, { validity: { valid: !!ok } }];
          }) : [['s0', 'Séries', '', 1]]);
      }, [am, L]);
      return f;
    });
  }

  /* le lien de gestion part seulement par e-mail : l'ouvrir confirme l'adresse et rend le match visible */
  function creer() {
    formulaire(null, 'Créer le match', function (p, aff) {
      /* identifiant tiré ici : le QR code de l'affiche en a besoin avant l'envoi */
      if (window.crypto && crypto.randomUUID) p.id = crypto.randomUUID();
      var f = aff && aff.fichier;
      return (f && p.id ? avecQR(f, p.id) : Promise.resolve(f)).then(function (b) {
        var d = new FormData(); d.append('p', JSON.stringify(p)); if (b) d.append('fichier', b, 'affiche');
        return fetch(SB.BASE.replace('rest/v1/', 'functions/v1/insc-creer'), { method: 'POST', headers: { apikey: SB.KEY }, body: d });
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (x) { if (r.ok && x.id) return x; throw new Error(x.erreur || 'Le match n’a pas pu être créé. Réessayez plus tard.'); });
      }, function () { throw new Error('Pas de connexion. Vérifiez le réseau et réessayez.'); }).then(function (r) {
        message('Votre demande est enregistrée. Le match « ' + p.titre + ' » sera créé quand vous l’aurez confirmé.', true);
        zone.innerHTML = '<section data-mts-prive><h2>Confirmez avec l’e-mail reçu</h2>' + (r.affiche === false ? '<p class="v-msg ko">L’affiche n’a pas pu être enregistrée. Vous pourrez l’ajouter depuis votre page de gestion.</p>' : '') +
          '<ol><li>Ouvrez l’e-mail envoyé à <b>' + esc(p.email) + '</b>. Regardez aussi dans les courriers indésirables.</li><li>Ouvrez le lien « Confirmer et gérer le match » dans les 2 jours.</li><li>Le match est créé et les inscriptions s’ouvrent.</li></ol>' +
          '<p>Gardez cet e-mail : son lien sert ensuite à voir les inscrits et à modifier le match.</p><p>Rien reçu, ou adresse mal écrite ? <a href="inscription-creer.html">Remplissez le formulaire à nouveau</a> : cette demande sera effacée toute seule.</p></section>';
      });
    }).then(function (f) { zone.innerHTML = ''; zone.appendChild(f); }).catch(indispo);
  }

  /* ---- gestion par l'organisateur ---- */
  /* changement de série : les autres séries du match qui ont encore une place */
  function deplacer(m, i) {
    var l = m.series.filter(function (s) { return s.id !== i.serie && restantes(s); }); if (!l.length) return '';
    return '<div class="insc-dep"><select aria-label="Nouvelle série pour ' + esc(i.prenom + ' ' + i.nom) + '"><option value="">Autre série…</option>' + l.map(function (s) { return '<option value="' + s.id + '">' + esc(le(s.jour, true) + ', ' + h(s.debut) + (s.epreuve && s.epreuve !== i.epreuve ? ', ' + s.epreuve : '') + ' (' + pl(restantes(s), 'place') + ')') + '</option>'; }).join('') +
      '</select><button type="button" class="ics" data-deplacer="' + i.id + '">Changer</button></div>';
  }
  /* colonnes de score de chaque série : 6, ou 8 si son épreuve se tire en plus de 6 séries de coups dans les résultats enregistrés, ou n'y figure pas encore */
  function colonnes(m) {
    var lu = {};
    function nb(x) {
      var c = (/\((\d{3})\)$/.exec(x || '') || [])[1]; if (!c) return Promise.resolve(8);
      return lu[c] = lu[c] || SB.get('resultats_publics?select=serie_7&discipline=eq.' + c + '&order=serie_7.desc.nullslast&limit=1').then(function (l) { return l.length && l[0].serie_7 === null ? 6 : 8; }).catch(function () { return 8; });
    }
    return Promise.all(m.series.map(function (s) { return nb(s.epreuve); }));
  }
  /* classeur Excel : les inscrits, puis une feuille de match à compléter par série (js/feuille-match.js) */
  function telecharger(m) {
    if (!window.MTS_FEUILLES) return Promise.reject(new Error('Le fichier n’a pas pu être préparé. Rechargez la page.'));
    return colonnes(m).then(function (n) {
      var a = document.createElement('a'), u = URL.createObjectURL(window.MTS_FEUILLES(m, n));
      a.href = u; a.download = 'feuilles-de-match-' + (m.titre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'match') + '.xlsx';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 5000);
    });
  }
  function gerer() {
    var k = secret();
    if (!k) { zone.innerHTML = '<p>Ouvrez cette page avec votre lien de gestion, reçu à la création du match.</p>'; return; }
    /* match pas encore confirmé : ouvrir ce lien le crée vraiment, et MonTirSportif est prévenu (fonction insc-confirmer) */
    function confirmerMatch() {
      zone.innerHTML = '<p>Confirmation de votre match…</p>';
      function echec() { throw new Error('La confirmation n’a pas pu se faire. Votre match n’est pas encore créé : rouvrez le lien de l’e-mail dans quelques minutes.'); }
      return fetch(SB.BASE.replace('rest/v1/', 'functions/v1/insc-confirmer'), { method: 'POST', headers: { apikey: SB.KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ jeton: k }) })
        .then(function (r) { return r.ok ? r.json() : {}; }, function () { return {}; }).then(function (d) {
          if (!d.confirme) echec();
          return charger().then(function () { message('C’est confirmé : votre match est créé et les inscriptions sont ouvertes. Gardez votre lien de gestion.', true); });
        });
    }
    var tente = false;
    function charger() {
      return rpc('insc_gerer', { p_jeton: k }).then(function (m) {
        if (!m) { zone.innerHTML = '<p>Ce lien de gestion est inconnu, ou le match a été supprimé.</p>'; return; }
        $('insc-titre').textContent = m.titre;
        if (m.masquee) { zone.innerHTML = '<p><b>Ce match a été retiré du site par MonTirSportif.</b> Les inscrits ne sont plus visibles ici. Pour toute question, écrivez à <a href="mailto:contact@montirsportif.fr">contact@montirsportif.fr</a>.</p>'; return; }
        if (m.a_confirmer && !tente) { tente = true; return confirmerMatch(); }
        var N = m.inscrits.length, P = m.series.reduce(function (t, s) { return t + s.places; }, 0);
        zone.innerHTML = '<section><h2>Le point sur le match</h2><p>' + 'Match ' + (m.prive ? 'privé' : 'public') + '. Inscriptions ' + (m.inscriptible ? 'ouvertes' : 'fermées') + '. ' + pl(N, 'inscrit') + ' pour ' + pl(P, 'place') + '.</p>' +
          '<p class="m-acts"><button type="button" class="ics" id="g-ouvrir">' + (m.ouverte ? 'Fermer les inscriptions' : 'Rouvrir les inscriptions') + '</button> <a href="inscription.html?m=' + m.id + '">Voir la page du match, ou inscrire un tireur</a></p>' +
          blocLien('Le lien à donner aux tireurs', 'Mettez-le sur votre affiche, votre site ou vos réseaux.', adresse('inscription.html?m=' + m.id)) + '<div class="insc-part" id="g-part"></div></section>' +
          '<section data-mts-prive><h2>Les inscrits</h2>' + '<p>Le fichier Excel contient la liste des inscrits, puis une feuille de match à compléter pour chaque série.</p><p class="m-acts"><button type="button" class="ics" id="g-xls">Télécharger les feuilles de match (Excel)</button></p>' + m.series.map(function (s) {
            var l = m.inscrits.filter(function (i) { return i.serie === s.id; });
            return '<h3>' + le(s.jour) + ', ' + plage(s) + ' (' + l.length + ' sur ' + s.places + ')</h3>' + (s.epreuve ? '<p><b>' + esc(s.epreuve) + '</b></p>' : '') + (s.entree ? '<p>' + entree(s) + '</p>' : '') + (l.length ? '<div class="insc-tab" tabindex="0" role="region" aria-label="Inscrits, ' + le(s.jour) + ' à ' + h(s.debut) + '"><table><thead><tr><th>Tireur</th><th>Licence</th><th>Club</th><th>Ville</th><th>Catégorie</th><th>Épreuve</th><th>Contact</th><th class="np">Action</th></tr></thead><tbody>' +
              l.map(function (i) { return '<tr><td><b>' + esc(i.nom) + '</b> ' + esc(i.prenom) + '</td><td>' + esc(i.licence) + '</td><td>' + esc(i.club) + '</td><td>' + esc([i.code_postal, i.ville].filter(Boolean).join(' ')) + '</td><td>' + esc(i.categorie) + '</td><td>' + esc(i.epreuve) + '</td><td><a href="mailto:' + esc(encodeURIComponent(i.email).replace('%40', '@')) + '">' + esc(i.email) + '</a>' + (i.telephone ? '<br>' + esc(i.telephone) : '') +
                '</td><td class="np"><button type="button" class="ics" data-retirer="' + i.id + '" aria-label="Retirer ' + esc(i.prenom + ' ' + i.nom) + '">Retirer</button>' + deplacer(m, i) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p>Aucun inscrit.</p>');
          }).join('') + '</section><section><h2>Modifier le match</h2><p>Les tireurs déjà inscrits ne sont pas prévenus. Écrivez-leur si une date ou une heure change.</p><div id="g-form"></div></section>' +
          '<section><h2>Supprimer le match</h2><p>Le match et toutes ses inscriptions sont effacés tout de suite, sans retour possible.</p><p class="m-acts"><button type="button" class="ics" id="g-suppr">Supprimer le match</button></p></section>';
        formulaire(m, 'Enregistrer les modifications', function (p, aff) {
          return rpc('insc_modifier', { p_jeton: k, p: p }).then(function () { return envoyerAffiche(k, aff, m.id); }).then(function () { return ''; }, function (e) { if (/affiche/.test(e.message)) return e.message; throw e; })
            .then(function (al) { return charger().then(function () { message(al ? 'Le match est modifié, mais pas l’affiche. ' + al : 'Modifications enregistrées.', !al); }); });
        }).then(function (f) { $('g-form').appendChild(f); });
        partager(m, $('g-part'));
        $('g-xls').addEventListener('click', function () { occuper(this, function () { return telecharger(m); }); });
        $('g-ouvrir').addEventListener('click', function () { var b = this; occuper(b, function () { return rpc('insc_ouvrir', { p_jeton: k, p_ouverte: !m.ouverte }).then(charger).then(function () { message(m.ouverte ? 'Inscriptions fermées.' : 'Inscriptions rouvertes.', true); }); }); });
        deuxFois($('g-suppr'), 'Confirmer la suppression', function () {
          return envoyerAffiche(k, m.affiche ? { retirer: true } : null).catch(function () {}).then(function () { return rpc('insc_supprimer', { p_jeton: k }); }).then(function () { try { sessionStorage.removeItem('insc-' + page); } catch (e) {} zone.innerHTML = '<p><a href="inscriptions.html">Voir les matchs</a></p>'; message('Le match et ses inscriptions sont supprimés.', true); });
        });
        [].forEach.call(zone.querySelectorAll('[data-retirer]'), function (b) {
          deuxFois(b, 'Confirmer', function () { return rpc('insc_retirer', { p_jeton: k, p_inscription: b.getAttribute('data-retirer') }).then(charger).then(function () { message('Tireur retiré. Pensez à le prévenir.', true); }); });
        });
        [].forEach.call(zone.querySelectorAll('[data-deplacer]'), function (b) {
          b.addEventListener('click', function () {
            var x = b.parentNode.querySelector('select'); if (!x.value) { x.focus(); return; }
            occuper(b, function () { return rpc('insc_deplacer', { p_jeton: k, p_inscription: b.getAttribute('data-deplacer'), p_serie: x.value }).then(charger).then(function () { message('Série changée. Pensez à prévenir le tireur.', true); }); });
          });
        });
      });
    }
    charger().catch(indispo);
  }
  /* deux notes brèves quand une confirmation est demandée ; sans son possible, rien ne change */
  var audio = null;
  function signal() {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      [[660, 0], [440, .18]].forEach(function (x) {
        var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + x[1] + .02;
        o.frequency.value = x[0]; o.connect(g); g.connect(audio.destination);
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.3, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .16);
        o.start(t); o.stop(t + .17);
      });
    } catch (e) {}
  }
  /* action sans retour : un premier appui demande confirmation, avec un signal sonore, le second agit */
  function deuxFois(b, texte, f) {
    var t0 = b.textContent, t;
    b.addEventListener('click', function () {
      if (!b.classList.contains('sur')) { b.classList.add('sur'); signal(); b.textContent = texte; b.removeAttribute('aria-label'); t = setTimeout(function () { b.classList.remove('sur'); b.textContent = t0; }, 6000); return; }
      clearTimeout(t); occuper(b, f);
    });
  }

  /* ---- désinscription ---- */
  function annuler() {
    var k = secret();
    if (!k) { zone.innerHTML = '<p>Ouvrez cette page avec le lien personnel reçu à votre inscription.</p>'; return; }
    rpc('insc_mon_inscription', { p_jeton: k }).then(function (i) {
      if (!i) { zone.innerHTML = '<p>Cette inscription n’existe plus. <a href="inscriptions.html">Voir les matchs</a></p>'; return; }
      zone.innerHTML = '<div class="card" data-mts-prive><h2>' + esc(i.titre) + '</h2><p><b>' + esc(i.prenom + ' ' + i.nom) + '</b></p><p>' + le(i.jour) + ', ' + plage(i) + '</p>' + (i.entree ? '<p>' + entree(i) + '</p>' : '') + '<p>' + esc(i.epreuve) + ', ' + esc(i.categorie) + '</p><p>' + esc(ou(i)) + '<br>' + lienMaps(i) +
        '</p><p>Contact de l’organisateur : ' + esc(i.contact) + '</p></div>' + (i.passee ? '' : '<div class="insc-part" id="a-agenda"></div>') + '<p>Pour changer de série, désinscrivez-vous puis refaites une inscription. <a href="inscription.html?m=' + i.match + '">Voir le match</a></p><p class="m-acts"><button type="button" class="ics" id="a-non">Me désinscrire</button></p>';
      agenda(i, $('a-agenda'));
      deuxFois($('a-non'), 'Confirmer la désinscription', function () {
        return rpc('insc_annuler', { p_jeton: k }).then(function () { try { sessionStorage.removeItem('insc-' + page); } catch (e) {} zone.innerHTML = '<p>Votre place est libérée et vos informations sont effacées. <a href="inscriptions.html">Voir les matchs</a></p>'; message('Vous êtes désinscrit.', true); });
      });
    }).catch(indispo);
  }

  ({ 'inscriptions': liste, 'inscription': fiche, 'inscription-creer': creer, 'inscription-gerer': gerer, 'inscription-annuler': annuler,
    'inscription-admin': function () { window.mtsInscAdmin({ zone: zone, esc: esc, le: le, h: h, plage: plage, entree: entree, pl: pl, champ: champ, valeurs: valeurs, dates: dates, ou: ou, message: message, occuper: occuper, indispo: indispo,
      deuxFois: deuxFois, formulaire: formulaire, avecQR: avecQR, vueAffiche: vueAffiche }); } })[page]();
})();
