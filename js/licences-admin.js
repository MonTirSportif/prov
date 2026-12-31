/* MonTirSportif – site Prov : import des licenciés de la ligue (export ITAC) par un administrateur.
   Le fichier est lu dans le navigateur : seules huit informations sont envoyées (licence, civilité, nom, nom de jeune fille, prénom, catégorie, code, club).
   Adresse, e-mail, téléphone et date de naissance ne quittent pas l'ordinateur. Lecture du .xlsx sans bibliothèque.
   MTS_LICENCES.lire(fichier, avance) -> { lignes, saison } ; MTS_LICENCES.panneau(zone, O, demander) */
(function () {
  'use strict';
  function err(t) { return new Error(t); }
  /* ---- fichier zip : morceaux de texte d'une partie du classeur ---- */
  function parties(buf) {
    var v = new DataView(buf), i = buf.byteLength - 22, o = {};
    while (i >= 0 && v.getUint32(i, true) !== 0x06054b50) i--;
    if (i < 0) throw err('Ce fichier n’est pas un classeur Excel (.xlsx).');
    for (var n = v.getUint16(i + 10, true), p = v.getUint32(i + 16, true); n--;) {
      var ln = v.getUint16(p + 28, true), d = v.getUint32(p + 42, true);
      o[new TextDecoder().decode(new Uint8Array(buf, p + 46, ln))] = { m: v.getUint16(p + 10, true), t: v.getUint32(p + 20, true), d: d + 30 + v.getUint16(d + 26, true) + v.getUint16(d + 28, true) };
      p += 46 + ln + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return o;
  }
  /* appelle suite(texte) pour chaque élément <fin> complet : la feuille fait plus de 50 Mo, elle n'est jamais gardée entière */
  async function parcourir(buf, x, fin, suite) {
    var s = new Blob([new Uint8Array(buf, x.d, x.t)]).stream();
    if (x.m === 8) s = s.pipeThrough(new DecompressionStream('deflate-raw'));
    var r = s.getReader(), dec = new TextDecoder(), reste = '';
    for (;;) {
      var c = await r.read(); reste += c.done ? dec.decode() : dec.decode(c.value, { stream: true });
      var j, k = 0; while ((j = reste.indexOf(fin, k)) >= 0) { suite(reste.slice(k, j + fin.length)); k = j + fin.length; }
      reste = reste.slice(k); if (c.done) return;
    }
  }
  function clair(t) { return t.replace(/&(#x?[0-9a-f]+|\w+);/gi, function (m, e) { return e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'' }[e] || m; }); }
  function texte(x) { var o = '', m, re = /<(?:\w+:)?t(?:\s[^>]*)?>([^<]*)<\/(?:\w+:)?t>/g; x = x.replace(/<rPh[\s\S]*?<\/rPh>/g, ''); while ((m = re.exec(x))) o += m[1]; return clair(o); }
  function net(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  var COL = [['n licence'], ['civilite'], ['nom'], ['nom de jeune fille'], ['prenom'], ['categorie d age', 'categorie'], ['code categorie d age', 'code categorie'], ['saison'],
    /* club : son code FFTir de préférence, sinon son nom. Facultatif : sans lui, l'import se fait quand même et le signale. */
    ['n club', 'n de club', 'n du club', 'numero club', 'numero de club', 'numero du club', 'code club', 'code du club', 'club n', 'n association', 'numero association', 'code association', 'n societe', 'n structure', 'code structure', 'numero structure', 'n affiliation', 'numero affiliation'],
    ['club', 'nom club', 'nom du club', 'nom de club', 'libelle club', 'association', 'nom association', 'nom de l association', 'societe', 'nom societe', 'nom de la societe', 'structure', 'nom structure', 'nom de la structure', 'raison sociale']];
  function club(code, nom) { var n = code.replace(/\D/g, ''); if (n.length === 6) n = '0' + n; return n.length === 7 ? n : nom || ''; }

  async function lire(fichier, avance) {
    if (typeof DecompressionStream === 'undefined') throw err('Ce navigateur est trop ancien pour lire le fichier. Utilisez une version récente de Chrome, Edge, Firefox ou Safari.');
    var buf = await fichier.arrayBuffer(), z = parties(buf), S = [], f = Object.keys(z).filter(function (n) { return /^xl\/worksheets\/[^/]+\.xml$/.test(n); }).sort()[0];
    if (!f) throw err('Ce fichier n’est pas un classeur Excel (.xlsx).');
    avance('Lecture du fichier…');
    if (z['xl/sharedStrings.xml']) await parcourir(buf, z['xl/sharedStrings.xml'], '</si>', function (x) { S.push(texte(x.slice(x.lastIndexOf('<si')))); });
    var tete = null, L = [], saisons = {}, vus = {}, soucis = 0;
    await parcourir(buf, z[f], '</row>', function (x) {
      var r = {}, m, re = /<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
      while ((m = re.exec(x))) {
        var col = (/\br="([A-Z]+)/.exec(m[1]) || [])[1]; if (!m[2] || !col || (tete && !tete.utiles[col])) continue;
        var ty = (/\bt="(\w+)"/.exec(m[1]) || [])[1], v = ty === 'inlineStr' ? texte(m[2]) : (/<v[^>]*>([^<]*)<\/v>/.exec(m[2]) || [])[1];
        r[col] = String(ty === 's' ? S[+v] : ty === 'inlineStr' ? v : clair(v || '')).replace(/\s+/g, ' ').trim();
      }
      if (!tete) {
        /* titre de colonne en double (club, puis tireur) : la première est celle du licencié */
        var cols = Object.keys(r).sort(function (a, b) { return a.length - b.length || (a < b ? -1 : 1); }), t = COL.map(function (noms) { return cols.filter(function (c) { return noms.indexOf(net(r[c])) >= 0; })[0]; });
        var manque = ['N° licence', 'Civilité', 'Nom', 'Nom de jeune fille', 'Prénom', 'Catégorie', 'Code catégorie'].filter(function (_, i) { return !t[i]; });
        if (manque.length) throw err('Colonnes introuvables sur la première ligne : ' + manque.join(', ') + '.');
        tete = { c: t, utiles: {}, titres: cols.map(function (c) { return r[c]; }).filter(Boolean) }; t.forEach(function (c) { if (c) tete.utiles[c] = 1; }); return;
      }
      var l = tete.c.map(function (c) { return (c && r[c]) || ''; }); if (!l.join('')) return;
      if (/^\d{1,7}$/.test(l[0])) l[0] = ('0000000' + l[0]).slice(-8);  /* zéro du début perdu par Excel */
      if (l[7]) saisons[l[7]] = 1;
      if (!/^\d{8}$/.test(l[0]) || !/^(M\.|Mme)$/.test(l[1]) || !l[2] || !l[4] || !l[5] || !l[6] || vus[l[0]]) { soucis++; return; }
      vus[l[0]] = 1; L.push(l.slice(0, 7).concat(club(l[8], l[9]))); if (L.length % 5000 === 0) avance('Lecture : ' + L.length.toLocaleString('fr-FR') + ' licenciés…');
    });
    if (!L.length) throw err('Aucun licencié trouvé dans ce fichier.');
    if (soucis) throw err(soucis + ' ligne' + (soucis > 1 ? 's sont incomplètes ou en double' : ' est incomplète ou en double') + '. Rien n’a été envoyé : corrigez le fichier.');
    var sa = Object.keys(saisons); if (sa.length > 1) throw err('Le fichier mélange plusieurs saisons : ' + sa.join(', ') + '.');
    var d = new Date(), a = d.getFullYear() - (d.getMonth() < 8 ? 1 : 0);
    return { titres: tete.titres, clubs: L.filter(function (x) { return x[7]; }).length, lignes: L, saison: sa[0] || a + '/' + (a + 1) };
  }

  function panneau(zone, O, demander) {
    function jour(t) { return new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); }
    function nb(n) { return n.toLocaleString('fr-FR'); }
    function dessiner(e) {
      zone.innerHTML = '<h2>Les licenciés de la ligue</h2><p>' + (e.nombre ? '<b>' + nb(e.nombre) + ' licenciés</b>, saison ' + O.esc(e.saison) + ', importés le ' + jour(e.importe) + '. Ils seront effacés le ' + jour(e.effacer + 'T12:00:00') + '.' : 'Aucun fichier importé pour le moment.') + '</p>' +
        '<p>Quand un tireur tape sa licence <b>et</b> son nom, son prénom, sa catégorie et son club se remplissent. La liste n’est jamais affichée.</p>' +
        '<div class="annonce"><label for="lic-f">Fichier Excel d’ITAC<input id="lic-f" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" aria-describedby="lic-a"><small id="lic-a">Seuls la licence, la civilité, les noms, le prénom, la catégorie et le club sont envoyés. Le nouveau fichier remplace le précédent.</small></label></div>' +
        '<p class="v-msg" id="lic-m" role="status"></p><p class="m-acts"><button type="button" class="ics" id="lic-ok">Importer</button>' + (e.nombre ? ' <button type="button" class="ics" id="lic-non">Effacer la liste</button>' : '') + '</p>';
      var f = zone.querySelector('#lic-f'), m = zone.querySelector('#lic-m'), dire = function (t) { m.textContent = t; };
      zone.querySelector('#lic-ok').addEventListener('click', function () {
        O.occuper(this, async function () {
          if (!f.files[0]) throw err('Choisissez d’abord le fichier Excel d’ITAC.');
          try {
            var r = await lire(f.files[0], dire), n = r.lignes.length;
            await demander({ action: 'licences-debut' });
            for (var i = 0; i < n; i += 2000) { dire('Envoi : ' + nb(i) + ' sur ' + nb(n) + '…'); await demander({ action: 'licences-lot', p: { l: r.lignes.slice(i, i + 2000) } }); }
            dire('Enregistrement…'); await demander({ action: 'licences-fin', p: { saison: r.saison, nombre: n } });
          } catch (x) { dire(''); throw x; }
          dessiner(await demander({ action: 'licences-etat' })); O.message(nb(n) + ' licenciés importés' + (r.clubs ? ', dont ' + nb(r.clubs) + ' avec leur club.' : '. La colonne du club n’a pas été reconnue. Titres du fichier : ' + r.titres.join(' ; ') + '.'), !!r.clubs);
        });
      });
      if (e.nombre) O.deuxFois(zone.querySelector('#lic-non'), 'Confirmer l’effacement', function () { return demander({ action: 'licences-effacer' }).then(function () { return demander({ action: 'licences-etat' }); }).then(function (x) { dessiner(x); O.message('La liste des licenciés est effacée.', true); }); });
    }
    zone.innerHTML = '<h2>Les licenciés de la ligue</h2><p>Chargement…</p>';
    demander({ action: 'licences-etat' }).then(dessiner).catch(function (x) { zone.innerHTML = '<h2>Les licenciés de la ligue</h2><p>' + O.esc(x.message) + '</p>'; });
  }
  window.MTS_LICENCES = { lire: lire, panneau: panneau };
})();
