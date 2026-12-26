/* MonTirSportif – site Prov : boutons « Imprimer le PDF » et « Partager le PDF » des pages Podiums et Podiums de l'arbalète.
   Le PDF (A4, deux podiums par ligne) est dessiné à partir des podiums affichés par js/podiums.js.
   Sur téléphone, le partage de l'appareil envoie le fichier dans n'importe quelle application ;
   les réseaux qui n'acceptent pas de PDF par un lien reçoivent l'adresse de la page (liens repris du menu de js/share.js). */
(function () {
  var barre = document.getElementById('pod-pdf');
  if (!barre) return;
  var bImp = document.getElementById('pod-imprimer'), bPar = document.getElementById('pod-partager'),
    menu = document.getElementById('pod-menu'), msg = document.getElementById('pod-msg');
  var SITE = 'https://prov.montirsportif.com/', PAGE = location.pathname.split('/').pop() || 'podiums.html',
    ZONES = barre.getAttribute('data-zones') || '#pod-finale,#pod-tireurs,#pod-assiduite,#pod-categories,#pod-clubs',  /* zones de podiums de la page */
    ATTENDU = barre.getAttribute('data-pret') || '#pod-clubs .pod-carte';  /* présent quand tout est affiché */
  function net(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function dire(t) { msg.textContent = t; }

  /* ---- lecture des podiums affichés ---- */
  function signature() { return Array.prototype.map.call(document.querySelectorAll(ZONES), function (z) { return z.textContent; }).join('|'); }
  function pret() { return !!document.querySelector(ATTENDU); }
  function lire() {
    var nom = document.querySelector('[data-saison-nom]');
    var P = [];
    Array.prototype.forEach.call(document.querySelectorAll(ZONES), function (z) {
      if (!z.querySelector('.pod-carte')) return;
      var groupes = [];
      Array.prototype.forEach.call(z.querySelectorAll('.pod-grille'), function (g) {
        var h = g.previousElementSibling;
        groupes.push({ titre: h && h.tagName === 'H3' ? net(h.textContent) : '', cartes: Array.prototype.map.call(g.children, function (c) {
          return { titre: net(c.querySelector('h4').textContent), m: [1, 2, 3].map(function (n) {
            var e = c.querySelector('.pdm-' + n); if (!e) return null;
            return { bas: net(e.querySelector('em').textContent), qui: Array.prototype.map.call(e.querySelectorAll('.pdm-qui b'), function (b) {
              var s = b.nextElementSibling && b.nextElementSibling.tagName === 'SPAN' ? b.nextElementSibling : null, a = s && s.querySelector('small');
              var ab = a ? net(a.textContent) : '', l2 = s ? net(s.textContent) : '';
              return { l1: net(b.textContent), club: b.className === 'pdm-club', l2: ab ? net(l2.slice(0, l2.length - ab.length)) : l2, ab: ab };
            }) };
          }) };
        }) });
      });
      P.push({ titre: net(z.closest('section').querySelector('h2').firstChild.textContent), groupes: groupes });
    });
    return { titre: barre.getAttribute('data-titre') || 'Les podiums de Provence', saison: barre.getAttribute('data-soustitre') || (nom ? net(nom.textContent) : ''), prov: window.mtsProvisoire ? window.mtsProvisoire.replace('Classement provisoire', 'Classements provisoires') : '', parties: P };
  }

  /* ---- dessin ---- */
  function dessiner(D, logo, QR) {
    var doc = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
    var M = 12, PW = 210, PH = 297, BAS = PH - 14, W = PW - 2 * M, EC = 6, CW = (W - EC) / 2, y = M;
    var COL = { 1: [222, 188, 80], 2: [193, 200, 208], 3: [216, 158, 110] }, HM = { 1: 25, 2: 21, 3: 17 }, LH = 3.7;
    function police(g, t) { doc.setFont('helvetica', g ? 'bold' : 'normal'); doc.setFontSize(t); }
    function encre(r, v, b) { doc.setTextColor(r, v, b); }
    function noir() { encre(27, 36, 48); }
    /* retour à la ligne aux espaces et après un tiret ; un mot n'est coupé que s'il est plus large que la colonne */
    function lignes(t, lw) {
      var r = [], l = '';
      (t.match(/[^\s-]+-?|-|\s+/g) || ['']).forEach(function (m) {
        if (!l || doc.getTextWidth((l + m).trim()) <= lw) { l += m; return; }
        r.push(l.trim()); l = m.trim() ? m : '';
      });
      if (l.trim()) r.push(l.trim());
      return [].concat.apply([], r.map(function (x) { return doc.splitTextToSize(x, lw + .1); }));
    }
    /* lignes de texte au-dessus et sur la marche */
    function mesurer(c) {
      var lw = (CW - 4) / 3 - 1.5;
      c.l = c.m.map(function (m) {
        if (!m) return null;
        var h = [];
        m.qui.forEach(function (q, i) {
          police(!q.club, 8.5); lignes(q.l1, lw).forEach(function (t, k) { h.push({ g: 1, club: q.club, t: t, sep: i && !k }); });
          if (!q.l2 && !q.ab) return;
          police(false, 8); var wa = q.ab ? doc.getTextWidth(q.ab) : 0;
          police(false, 8.5); var ls = q.l2 ? lignes(q.l2, lw) : [''];
          ls.forEach(function (t, k) {
            var der = k === ls.length - 1, tient = der && wa && doc.getTextWidth(t + ' ') + wa <= lw;
            h.push({ g: 0, t: t, ab: tient ? q.ab : '' });
            if (der && wa && !tient) h.push({ g: 0, t: '', ab: q.ab });
          });
        });
        police(false, 7.5);
        return { h: h, b: lignes(m.bas, lw), hh: h.reduce(function (s, x) { return s + LH + (x.sep ? 1.2 : 0); }, 0) };
      });
      /* hauteur des marches : assez pour le nom du club, en gardant 1 > 2 > 3 */
      c.hm = {}; var plus = 0;
      [1, 2, 3].forEach(function (n) { if (c.l[n - 1]) plus = Math.max(plus, 10.5 + (n === 1 ? 5.5 : 0) + c.l[n - 1].b.length * 3.1 - HM[n]); });
      [1, 2, 3].forEach(function (n) { c.hm[n] = HM[n] + plus; });
      c.h = 9 + Math.max.apply(null, [1, 2, 3].map(function (n) { var l = c.l[n - 1]; return l ? l.hh + 1.5 + c.hm[n] : 0; }));
    }
    function carte(c, x, y0, H) {
      doc.setDrawColor(205, 211, 219); doc.setLineWidth(.25); doc.roundedRect(x, y0, CW, H, 1.5, 1.5, 'S');
      doc.setFillColor(255, 227, 110); doc.rect(x + .1, y0, CW - .2, 1.1, 'F');
      noir(); police(true, 10); doc.text(c.titre, x + CW / 2, y0 + 6, { align: 'center' });
      var lc = (CW - 4) / 3;
      [[2, 0], [1, 1], [3, 2]].forEach(function (p) {
        var n = p[0], l = c.l[n - 1]; if (!l) return;
        var x0 = x + 2 + p[1] * lc, cx = x0 + lc / 2, ym = y0 + H - c.hm[n], f = COL[n];
        doc.setFillColor(f[0], f[1], f[2]); doc.rect(x0 + .5, ym, lc - 1, c.hm[n], 'F');
        noir();
        var yy = ym - 1.5 - l.hh;
        l.h.forEach(function (t) {
          if (t.sep) yy += 1.2;
          yy += LH;
          if (t.g) { police(!t.club, 8.5); doc.text(t.t, cx, yy - .9, { align: 'center' }); return; }
          police(false, 8.5); var w1 = doc.getTextWidth(t.t + (t.t && t.ab ? ' ' : ''));
          police(false, 8); var w2 = t.ab ? doc.getTextWidth(t.ab) : 0, xx = cx - (w1 + w2) / 2;
          if (t.ab) doc.text(t.ab, xx + w1, yy - .9);
          police(false, 8.5); if (t.t) doc.text(t.t, xx, yy - .9);
        });
        var hb = 6 + l.b.length * 3.1, yb = ym + (c.hm[n] - hb - (n === 1 && logo ? 5.5 : 0)) / 2;
        if (n === 1 && logo) {  /* petit logo au pied de la marche 1 */
          var lgh = 4.4, lgw = lgh * logo.w / logo.h, yl = ym + c.hm[n] - 6;
          doc.setFillColor(250, 246, 232); doc.roundedRect(cx - lgw / 2 - .5, yl - .3, lgw + 1, lgh + .6, .8, .8, 'F');
          doc.addImage(logo.data, 'PNG', cx - lgw / 2, yl, lgw, lgh, 'logo', 'FAST');
        }
        police(true, 16); doc.text(String(n), cx, yb + 5, { align: 'center' });
        police(false, 7.5); l.b.forEach(function (t, i) { doc.text(t, cx, yb + 8.6 + i * 3.1, { align: 'center' }); });
      });
    }

    /* en-tête */
    var tx = M;
    if (logo) { var lh = 17, lw = lh * logo.w / logo.h; doc.addImage(logo.data, 'PNG', M, y, lw, lh, 'logo', 'FAST'); tx = M + lw + 5; }
    noir(); police(true, 17); doc.text(D.titre, tx, y + 6.5);
    police(true, 11); encre(200, 16, 46); doc.text(D.saison + (D.prov ? ' · provisoire' : ''), tx, y + 12);
    police(false, 9); encre(90, 102, 118); doc.text('Au ' + new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/^1 /, '1er '), tx, y + 16.5);
    if (QR) QR.pdf(doc, QR.page(), PW - M - 18, y - 1, 18);
    y += 22;
    if (D.prov) { police(false, 9); noir(); var pl = doc.splitTextToSize(D.prov, W); doc.text(pl, M, y + 1); y += pl.length * 4 + 2; }

    D.parties.forEach(function (p) {
      var debut = true;
      p.groupes.forEach(function (g) {
        g.cartes.forEach(mesurer);
        for (var i = 0; i < g.cartes.length; i += 2) {
          var deux = g.cartes.slice(i, i + 2), H = Math.max.apply(null, deux.map(function (c) { return c.h; }));
          var tete = (debut ? 9 : 0) + (!i && g.titre ? 6.5 : 0);
          if (y + tete + H > BAS) { doc.addPage(); y = M; }
          if (debut) { noir(); police(true, 14); doc.text(p.titre, M, y + 5); doc.setDrawColor(200, 16, 46); doc.setLineWidth(.6); doc.line(M, y + 6.8, M + W, y + 6.8); y += 9.5; debut = false; }
          if (!i && g.titre) { encre(200, 16, 46); police(true, 11); doc.text(g.titre, M, y + 4); y += 6; }
          deux.forEach(function (c, k) { carte(c, M + k * (CW + EC), y, H); });
          y += H + 4.5;
        }
      });
      y += 3;
    });
    var np = doc.getNumberOfPages();
    for (var k = 1; k <= np; k++) {
      doc.setPage(k); police(false, 8.5); encre(200, 16, 46); doc.textWithLink('prov.montirsportif.com', M, PH - 8, { url: SITE + PAGE });
      encre(90, 102, 118); doc.text('Page ' + k + ' / ' + np, PW - M, PH - 8, { align: 'right' });
    }
    doc.setProperties({ title: D.titre + ' – ' + D.saison, author: 'MonTirSportif' });
    return doc;
  }

  /* ---- fichier (gardé tant que les podiums ne changent pas) ---- */
  var F = null, encours = null;
  function charger() {
    if (window.jspdf) return Promise.resolve();
    return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = 'js/jspdf.umd.min.js'; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
  }
  function logo() {
    return new Promise(function (ok) {
      var im = new Image();
      im.onload = function () { try { var c = document.createElement('canvas'); c.width = 480; c.height = Math.round(480 * im.naturalHeight / im.naturalWidth); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok({ data: c.toDataURL('image/png'), w: c.width, h: c.height }); } catch (e) { ok(null); } };
      im.onerror = function () { ok(null); };
      im.src = 'img/matchs-en-provence-logo.png';
    });
  }
  function valable() { return F && F.sig === signature() ? F : null; }
  function preparer() {
    if (valable()) return Promise.resolve(F);
    if (encours) return encours;
    if (!pret()) return Promise.reject(new Error('attente'));
    encours = Promise.all([charger(), logo(), window.MTS_QR_PRET]).then(function (r) {
      var D = lire(), sig = signature(), blob = dessiner(D, r[1], r[2]).output('blob');
      var nom = (barre.getAttribute('data-nom') || 'podiums-' + D.saison).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/-$/, '') + '.pdf';
      F = { sig: sig, blob: blob, nom: nom, titre: D.titre + ' – ' + D.saison, file: new File([blob], nom, { type: 'application/pdf' }) };
      encours = null; return F;
    }).catch(function (e) { encours = null; throw e; });
    return encours;
  }
  /* si le fichier est prêt, l'action part tout de suite : le partage de l'appareil n'est permis qu'au moment du clic */
  function avec(fn) {
    var f = valable();
    if (f) { fn(f); return; }
    dire('Préparation du PDF…');
    preparer().then(function (g) { dire(''); fn(g); }, function (e) {
      dire(e && e.message === 'attente' ? 'Les podiums se chargent encore. Réessayez dans un instant.' : 'Impossible de créer le PDF pour le moment.');
    });
  }
  function enregistrer(f) {
    var u = URL.createObjectURL(f.blob), a = document.createElement('a');
    a.href = u; a.download = f.nom; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
  }
  function partageable(f) { return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [f.file] })); }
  function appareil(f) {
    navigator.share({ files: [f.file], title: f.titre }).catch(function (e) {
      if (e && e.name === 'NotAllowedError') dire('Le PDF est prêt. Touchez à nouveau le bouton.');
    });
  }

  /* ---- bouton « Imprimer le PDF » ---- */
  var cadre = null;
  bImp.addEventListener('click', function () {
    fermer();
    avec(function (f) {
      if (window.matchMedia('(pointer:coarse)').matches || navigator.pdfViewerEnabled === false) {  /* téléphone, tablette : le navigateur n'imprime pas un PDF caché */
        if (partageable(f)) { dire('Choisissez « Imprimer » dans la liste.'); appareil(f); }
        else { enregistrer(f); dire('PDF enregistré. Ouvrez-le pour l’imprimer.'); }
        return;
      }
      if (cadre) cadre.remove();
      var u = URL.createObjectURL(f.blob); cadre = document.createElement('iframe');
      cadre.title = 'PDF des podiums'; cadre.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;opacity:0;border:0';
      cadre.onload = function () { try { cadre.contentWindow.focus(); cadre.contentWindow.print(); } catch (e) { enregistrer(f); dire('PDF enregistré. Ouvrez-le pour l’imprimer.'); } };
      cadre.src = u; document.body.appendChild(cadre);
    });
  });

  /* ---- bouton « Partager le PDF » ---- */
  function fermer() { menu.hidden = true; bPar.setAttribute('aria-expanded', 'false'); }
  function bouton(t, fn) { var b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', function () { avec(fn); }); menu.appendChild(b); }
  function titre(t) { var p = document.createElement('p'); p.textContent = t; menu.appendChild(p); }
  function remplir() {
    if (menu.children.length) return;
    var test = window.File && partageable({ file: new File(['%PDF'], 'a.pdf', { type: 'application/pdf' }) });
    titre('Le fichier PDF');
    if (test) bouton('Envoyer le PDF dans une application…', function (f) { fermer(); appareil(f); });
    bouton('Enregistrer le PDF', function (f) { fermer(); enregistrer(f); });
    titre('Le lien de la page (sans le PDF)');
    Array.prototype.forEach.call(document.querySelectorAll('.share-menu a'), function (a) { var c = a.cloneNode(true); c.removeAttribute('role'); c.addEventListener('click', fermer); menu.appendChild(c); });
  }
  bPar.addEventListener('click', function () {
    if (!menu.hidden) { fermer(); return; }
    remplir(); menu.hidden = false; bPar.setAttribute('aria-expanded', 'true');
    preparer().catch(function () {});  /* prêt avant le choix */
  });
  document.addEventListener('click', function (e) { if (!barre.contains(e.target)) fermer(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { fermer(); bPar.focus(); } });
})();
