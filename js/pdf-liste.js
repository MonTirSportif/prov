/* MonTirSportif – bouton « Imprimer / PDF » des classements et résultats.
   Génère un PDF des tableaux affichés (filtres appliqués), puis propose :
   imprimer, enregistrer, partager (e-mail, WhatsApp… selon l’appareil). */
(function () {
  var ICO = window.MTS_ICO || function () { return ''; }, LABEL_BTN = ICO('pdf') + 'Partager le PDF';
  var css = '' +
    '.pdf-wrap{position:relative;display:inline-block}' +
    '.pdf-t{margin:.2rem .6rem .1rem;font-size:.85rem;color:var(--mut,#5a6676)}' +
    '.pdf-menu{position:absolute;z-index:50;top:calc(100% + .35rem);left:0;min-width:240px;background:var(--card,#fff);color:var(--txt,#1b2430);border:1px solid var(--line,#d5dbe3);border-radius:12px;box-shadow:0 8px 24px rgba(27,36,48,.14);padding:.35rem;display:flex;flex-direction:column}' +
    '.pdf-menu[hidden]{display:none}' +
    '.pdf-menu button{display:flex;align-items:center;gap:.55rem;padding:.5rem .6rem;border:0;background:none;border-radius:8px;font:inherit;font-size:.92rem;color:inherit;text-align:left;cursor:pointer}' +
    '.pdf-menu button:hover,.pdf-menu button:focus-visible{background:rgba(127,140,155,.14)}' +
    '.pdf-msg{font-size:.85rem;color:var(--mut,#5a6676);padding:.35rem .6rem;margin:0}' +
    '.apt-actions{display:flex;flex-direction:row;align-items:center;gap:.5rem;flex-wrap:wrap}.apt-recherche .apt-actions{grid-column:1/-1}' +
    '@media print{.pdf-wrap{display:none!important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function clean(s) { return String(s == null ? '' : s).replace(/↗/g, '').replace(/\s+/g, ' ').trim(); }  /* ↗ : absent des polices du PDF */
  function morceaux(e, sep) { return e.children.length ? Array.prototype.map.call(e.children, function (c) { return clean(c.textContent); }).filter(Boolean).join(sep) : clean(e.textContent); }
  function dateFr() { return new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function slug(s) { return clean(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function visible(el) { return !!(el.offsetParent || el.getClientRects().length); }

  // Titre du bloc de tableau : le libellé qui précède le tableau dans la page
  function headingFor(t) {
    var el = t.closest('.apt-table-wrap') || t;
    for (var i = 0; i < 4 && el; i++) {
      var p = el.previousElementSibling;
      while (p) {
        if (p.matches && p.matches('.apt-bloc')) return morceaux(p, ' – ');
        if (/^H[1-4]$/.test(p.tagName)) return clean(p.textContent);
        p = p.previousElementSibling;
      }
      el = el.parentElement;
    }
    return '';
  }

  /* Impression simple : sans les colonnes de détail (séries S1, S2…, ou en-tête marqué data-detail : scores de chaque match) */
  var DETAIL = /^(S\d+|Liste des matchs)$/;
  /* Un formulaire peut limiter son PDF à une zone de la page : data-pdf-zone="#id1,#id2" et data-pdf-titre="…". */
  function collect(mode, form) {
    var zone = form && form.getAttribute('data-pdf-zone');
    var title = (form && form.getAttribute('data-pdf-titre')) || clean((document.querySelector('h1') || {}).textContent) || document.title;
    var kpis = Array.prototype.map.call(document.querySelectorAll(zone && form.id !== 'form' ? '.pdf-aucun' : '.apt-kpi'), function (k) { return morceaux(k, ' '); }).filter(Boolean);
    var blocks = Array.prototype.filter.call(document.querySelectorAll('table.apt'), function (t) { return visible(t) && (!zone || t.closest(zone)); }).map(function (t) {
      var ths = t.querySelectorAll('thead th');
      var headers = Array.prototype.map.call(ths, function (th) { return clean(th.textContent) || '#'; });
      var keep = headers.map(function (h, i) { return mode !== 'simple' || !(DETAIL.test(h) || ths[i].hasAttribute('data-detail')); });
      headers = headers.filter(function (h, i) { return keep[i]; });
      var rows = Array.prototype.map.call(t.querySelectorAll('tbody tr'), function (tr) {
        return Array.prototype.map.call(tr.children, function (td) { return clean(td.textContent); })
          .filter(function (v, i) { return keep[i]; });
      });
      return { heading: headingFor(t), headers: headers, rows: rows };
    });
    /* tableaux en plus pour l'impression complète : form.pdfExtra(), renvoie [{ heading, headers, rows }] */
    if (mode !== 'simple' && form && form.pdfExtra) blocks = blocks.concat(form.pdfExtra());
    var lo = document.querySelector('.ligue-only');
    var note = form && form.getAttribute('data-pdf-note');
    var prov = window.mtsProvisoire || '';  /* classements provisoires (js/mts-ref.js) */
    return { title: title + (prov ? ' (provisoire)' : ''), note: [prov, note].filter(Boolean).join(' '), kpis: kpis, blocks: blocks, url: location.href.split('#')[0], mode: mode, ligue: lo ? clean(lo.textContent) : '' };
  }

  var SITE = 'https://prov.montirsportif.com/';
  function loadLogo() {
    return new Promise(function (ok) {
      var im = new Image();
      im.onload = function () {
        try {
          var c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
          c.getContext('2d').drawImage(im, 0, 0);
          ok({ data: c.toDataURL('image/png'), w: im.naturalWidth, h: im.naturalHeight });
        } catch (e) { ok(null); }
      };
      im.onerror = function () { ok(null); };
      im.src = new URL('img/matchs-en-provence-logo.png', document.baseURI).href;
    });
  }

  function buildPdf(data, QR) {
    var doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    var M = 12, PW = 297, PH = 210, W = PW - 2 * M, y = M;
    function newPage() { doc.addPage(); y = M; }
    var tx = M;
    if (data.logo) {
      var lh = 16, lw = lh * data.logo.w / data.logo.h;
      doc.addImage(data.logo.data, 'PNG', M, y, lw, lh);
      tx = M + lw + 5;
    }
    doc.setTextColor(27, 36, 48);
    doc.setFont('helvetica', 'bold'); var tq = QR ? 20 : 0, lt = PW - M - tq - tx - 2;  /* QR code en haut à droite */
    if (QR) QR.pdf(doc, QR.page(), PW - M - tq + 2, y - 1, tq - 2);
    doc.setFontSize(15); doc.setFontSize(Math.min(15, 15 * lt / doc.getTextWidth(data.title))); doc.text(data.title, tx, y + 6); y += 10;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(90, 102, 118);
    doc.text(dateFr() + (data.mode === 'simple' ? ' · impression simple' : ' · impression complète'), tx, y + 1);
    doc.setTextColor(200, 16, 46);
    var lbl = 'prov.montirsportif.com'; doc.textWithLink(lbl, PW - M - tq - (tq ? 2 : 0) - doc.getTextWidth(lbl), y + 1, { url: SITE });
    y += 5;
    doc.setTextColor(90, 102, 118); doc.text(data.url, tx, y + 1); y += 5;
    if (data.ligue) { doc.setFont('helvetica', 'italic'); doc.setFontSize(9.5); doc.setTextColor(27, 36, 48); doc.text(doc.splitTextToSize(data.ligue, W), M, y + 3); y += 6; doc.setFont('helvetica', 'normal'); }
    if (data.note) { doc.setFontSize(9); doc.setTextColor(90, 102, 118); var nl = doc.splitTextToSize(data.note, W); doc.text(nl, M, y + 3); y += 2 + nl.length * 4; }
    if (data.kpis.length) { doc.setTextColor(27, 36, 48); doc.setFontSize(9.5); var kl = doc.splitTextToSize(data.kpis.join('   ·   '), W); doc.text(kl, M, y + 3); y += 3 + kl.length * 4.2 + 2; }

    data.blocks.forEach(function (b) {
      var n = b.headers.length;
      // largeurs proportionnelles au contenu
      var weights = b.headers.map(function (h, c) {
        var m = Math.max(h.length + 3, 4);  /* marge : en-têtes en gras */
        b.rows.forEach(function (r) { m = Math.max(m, Math.min((r[c] || '').length, 60)); });
        return Math.min(m, 60);
      });
      var sum = weights.reduce(function (a, c) { return a + c; }, 0) || 1;
      var widths = weights.map(function (w) { return W * w / sum; });
      var FS = 8.5, LH = 3.8;
      function rowH(cells) {
        var lines = 1;
        cells.forEach(function (txt, c) { lines = Math.max(lines, doc.splitTextToSize(String(txt || ''), widths[c] - 2).length); });
        return lines * LH + 2.4;
      }
      function drawRow(cells, head) {
        var h = rowH(cells);
        if (y + h > PH - M) { newPage(); if (b.heading) { doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.text(b.heading, M, y + 4); y += 7; } drawHead(); }
        var x = M;
        doc.setFont('helvetica', head ? 'bold' : 'normal'); doc.setFontSize(FS);
        cells.forEach(function (txt, c) {
          var lines = doc.splitTextToSize(String(txt || ''), widths[c] - 2);
          doc.text(lines, x + 1, y + 3.4);
          x += widths[c];
        });
        y += h;
        doc.setDrawColor(190, 196, 204); doc.line(M, y, M + W, y);
      }
      function drawHead() { doc.setFillColor(238, 241, 245); doc.rect(M, y, W, 5.6, 'F'); drawRow(b.headers, true); }

      if (y + 14 > PH - M) newPage();
      if (b.heading) { doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(27, 36, 48); doc.text(b.heading, M, y + 4); y += 7; }
      drawHead();
      b.rows.forEach(function (r) { drawRow(r.concat(new Array(Math.max(0, n - r.length)).fill('')), false); });
      y += 5;
    });
    if (!data.blocks.length) { doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.text('Aucun résultat à afficher.', M, y + 5); }
    return doc;
  }

  function loadJsPdf() {
    if (window.jspdf) return Promise.resolve();
    return new Promise(function (ok, ko) {
      var s = document.createElement('script'); s.src = 'js/jspdf.umd.min.js';
      s.onload = ok; s.onerror = function () { ko(new Error('jsPDF')); };
      document.head.appendChild(s);
    });
  }

  function makeFile(mode, form) {
    var data = collect(mode || 'complet', form);
    return Promise.all([loadJsPdf(), loadLogo(), window.MTS_QR_PRET]).then(function (r) {
      data.logo = r[1];
      var doc = buildPdf(data, r[2]);
      var name = slug(data.title || 'classement') + (data.mode === 'simple' ? '-simple' : '') + '-' + new Date().toISOString().slice(0, 10) + '.pdf';
      var blob = doc.output('blob');
      return { blob: blob, name: name, file: new File([blob], name, { type: 'application/pdf' }), title: data.title, url: data.url };
    });
  }

  function download(f) {
    var u = URL.createObjectURL(f.blob), a = document.createElement('a');
    a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
  }
  function printPdf(f) {
    var u = URL.createObjectURL(f.blob), fr = document.createElement('iframe');
    fr.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;opacity:0;border:0';
    fr.src = u; document.body.appendChild(fr);
    fr.onload = function () { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { window.open(u, '_blank'); } };
  }
  function canShareFile(f) { return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [f.file] })); }

  function build() { Array.prototype.forEach.call(document.querySelectorAll('form.apt-recherche'), buildFor); }
  function buildFor(form) {
    var reset = form.querySelector('[id$="-reset"], .pdf-ici');  /* .pdf-ici : repère pour un formulaire sans recherche */
    if (!reset || form.querySelector('.pdf-wrap')) return;
    var wrap = document.createElement('div'); wrap.className = 'pdf-wrap'; 
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'pdf-btn';
    btn.innerHTML = LABEL_BTN; btn.title = 'Créer le PDF des tableaux affichés, puis l’enregistrer ou l’envoyer'; btn.setAttribute('aria-haspopup', 'true'); btn.setAttribute('aria-expanded', 'false');
    var menu = document.createElement('div'); menu.className = 'pdf-menu'; menu.hidden = true; menu.setAttribute('role', 'menu');
    var msg = document.createElement('p'); msg.className = 'pdf-msg'; msg.hidden = true;

    function close() { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
    function item(label, fn) {
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.textContent = label;
      b.addEventListener('click', function () { fn(); }); menu.appendChild(b); return b;
    }
    function say(t) { msg.textContent = t; msg.hidden = false; }
    function busy(on) { btn.disabled = on; if (on) say('Préparation du PDF…'); }
    function go(fn, mode) {
      busy(true);
      makeFile(mode, form).then(function (f) { busy(false); msg.hidden = true; close(); fn(f); })
        .catch(function () { busy(false); say('Impossible de créer le PDF pour le moment.'); });
    }

    menu.innerHTML = '<p class="pdf-t">Le fichier PDF des tableaux</p>';
    item('Enregistrer le PDF', function () { go(download); });
    item('Envoyer le PDF dans une application…', function () {
      go(function (f) {
        if (canShareFile(f)) { navigator.share({ files: [f.file], title: f.title, text: f.title + '\n' + f.url }).catch(function () {}); return; }
        download(f); say('Le partage direct n’est pas disponible ici : le PDF a été téléchargé, joignez-le à votre message.');
        menu.hidden = false;
      });
    });
    item('E-mail (joindre le PDF)', function () {
      go(function (f) {
        if (canShareFile(f)) { navigator.share({ files: [f.file], title: f.title, text: f.title + '\n' + f.url }).catch(function () {}); return; }
        download(f);
        location.href = 'mailto:?subject=' + encodeURIComponent(f.title) + '&body=' + encodeURIComponent(f.title + '\n' + f.url + '\n\nLe PDF est joint.');
      });
    });
    item('WhatsApp (joindre le PDF)', function () {
      go(function (f) {
        if (canShareFile(f)) { navigator.share({ files: [f.file], title: f.title, text: f.title + '\n' + f.url }).catch(function () {}); return; }
        download(f);
        window.open('https://wa.me/?text=' + encodeURIComponent(f.title + ' ' + f.url + ' (PDF joint)'), '_blank', 'noopener');
      });
    });
    menu.appendChild(msg);

    btn.addEventListener('click', function (e) { e.stopPropagation(); menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', String(!menu.hidden)); });
    document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    wrap.appendChild(btn); wrap.appendChild(menu);
    function direct(label, mode) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'apt-btn-sec'; b.innerHTML = ICO('imprimer') + label;
      b.addEventListener('click', function () {
        b.disabled = true;
        makeFile(mode, form).then(function (f) { b.disabled = false; printPdf(f); }, function () { b.disabled = false; alert('Impression impossible pour le moment.'); });
      });
      return b;
    }
    var bs = direct('Impression simple', 'simple'), bc = direct('Impression complète', 'complet');
    reset.parentNode.insertBefore(wrap, reset.nextSibling);
    reset.parentNode.insertBefore(bc, reset.nextSibling);
    reset.parentNode.insertBefore(bs, reset.nextSibling);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
