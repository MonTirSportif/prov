/* MonTirSportif – site Prov : classeur Excel d'un match (page de gestion de l'organisateur).
   Première feuille : tous les inscrits, avec leurs coordonnées. Ensuite, une feuille de match par série, à compléter à l'écran ou à la main :
   sans e-mail ni téléphone, elle peut être imprimée et passer de main en main.
   window.MTS_FEUILLES(m, n) renvoie un Blob .xlsx ; m : le match lu par insc_gerer ; n : nombre de colonnes de score de chaque série. Aucune bibliothèque. */
(function () {
  'use strict';
  /* styles du classeur (numéros des cellXfs ci-dessous) */
  var TITRE = 1, SOUS = 2, TETE = 3, TXT = 4, NB = 5, TOTAL = 6, LIBRE = 7;
  function x(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function col(i) { var s = ''; for (i++; i; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; }
  function h(t) { return t ? t.replace(':', ' h ').replace(/^0/, '') : ''; }
  function jour(s) { return new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }
  /* cellule : [texte, style] ou { f: formule, s: style } ; toujours du texte, jamais une formule venue d'une saisie */
  function ligne(r, cel, ht) {
    return '<row r="' + r + '"' + (ht ? ' ht="' + ht + '" customHeight="1"' : '') + '>' + cel.map(function (c, i) {
      if (!c) return ''; var a = ' r="' + col(i) + r + '"';
      if (c.f) return '<c' + a + ' s="' + c.s + '" t="str"><f>' + x(c.f) + '</f><v></v></c>';
      return c[0] === '' || c[0] == null ? '<c' + a + ' s="' + c[1] + '"/>' : '<c' + a + ' s="' + c[1] + '" t="inlineStr"><is><t xml:space="preserve">' + x(c[0]) + '</t></is></c>';
    }).join('') + '</row>';
  }
  function feuille(lignes, larg, tete, fus) {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' +
      '<sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="' + tete + '" topLeftCell="A' + (tete + 1) + '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>' +
      '<cols>' + larg.map(function (l, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + l + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' + lignes.join('') + '</sheetData>' +
      (fus.length ? '<mergeCells count="' + fus.length + '">' + fus.map(function (f) { return '<mergeCell ref="' + f + '"/>'; }).join('') + '</mergeCells>' : '') +
      '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.2" footer="0.25"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>&amp;L&amp;A&amp;RPage &amp;P / &amp;N</oddFooter></headerFooter></worksheet>';
  }
  function lieu(m) { return [m.lieu, [m.code_postal, m.ville].filter(Boolean).join(' ')].filter(Boolean).join(', '); }

  function inscrits(m) {
    var T = ['Série', 'Date', 'Début', 'Nom', 'Prénom', 'Licence', 'Club', 'Catégorie', 'Épreuve', 'E-mail', 'Téléphone', 'Code postal', 'Ville'], L = [], r = 4;
    L.push(ligne(1, [[m.titre, TITRE]], 26), ligne(2, [[m.club + ' – ' + lieu(m) + '. Coordonnées réservées à l’organisateur.', SOUS]], 18), ligne(3, T.map(function (t) { return [t, TETE]; }), 22));
    m.series.forEach(function (s, k) { m.inscrits.forEach(function (i) { if (i.serie === s.id) L.push(ligne(r++, [String(k + 1), s.jour.split('-').reverse().join('/'), h(s.debut), i.nom, i.prenom, i.licence, i.club, i.categorie, i.epreuve, i.email, i.telephone, i.code_postal, i.ville].map(function (v) { return [v, TXT]; }), 18)); }); });
    return feuille(L, [7, 12, 9, 20, 16, 12, 24, 18, 32, 30, 17, 12, 20], 3, ['A1:M1', 'A2:M2']);
  }
  function match(m, s, k, n) {
    /* l'épreuve de la série est dans l'en-tête ; une colonne la donne seulement si la série n'en a pas */
    var sans = !s.epreuve, T = ['Poste', 'Nom', 'Prénom', 'Licence', 'Club', 'Catégorie'].concat(sans ? ['Épreuve'] : []), d = T.length, i, L = [], r = 5;
    for (i = 1; i <= n; i++) T.push('S' + i);
    T.push('Total', 'Mouches', 'Observations');
    var fin = col(T.length - 1), l = m.inscrits.filter(function (i) { return i.serie === s.id; });
    L.push(ligne(1, [['Feuille de match' + (s.epreuve ? ' – ' + s.epreuve : ''), TITRE]], 26), ligne(2, [[m.titre + ' – ' + m.club + ' – ' + lieu(m), SOUS]], 18),
      ligne(3, [['Série ' + (k + 1) + ' – ' + jour(s.jour) + (s.entree ? ' – Entrée : ' + h(s.entree) : '') + ' – Début : ' + h(s.debut) + (s.fin ? ' – Fin prévue : ' + h(s.fin) : ''), SOUS]], 18), ligne(4, T.map(function (t) { return [t, TETE]; }), 22));
    /* une ligne par place : les lignes vides servent aux inscriptions sur place */
    for (i = 0; i < Math.max(s.places, l.length); i++, r++) {
      var t = l[i] || {}, c = [['', NB], [t.nom, TXT], [t.prenom, TXT], [t.licence, TXT], [t.club, TXT], [t.categorie, TXT]].concat(sans ? [[t.epreuve, TXT]] : []), z = col(d) + r + ':' + col(d + n - 1) + r;
      for (var q = 0; q < n; q++) c.push(['', NB]);
      c.push({ f: 'IF(COUNT(' + z + ')=0,"",SUM(' + z + '))', s: TOTAL }, ['', NB], ['', TXT]); L.push(ligne(r, c, 24));
    }
    L.push(ligne(r + 1, [['Arbitre ou responsable du pas de tir :', LIBRE], null, null, null, ['Signature :', LIBRE]], 28));
    return feuille(L, [7, 22, 18, 13, 26, 18].concat(sans ? [30] : [], Array(n).fill(7), [9, 9, 24]), 4, ['A1:' + fin + '1', 'A2:' + fin + '2', 'A3:' + fin + '3']);
  }

  /* archive zip sans compression */
  var CRC = (function () { var t = [], n, c, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc(b) { var c = 0xffffffff, i; for (i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  function zip(F) {
    var e = new TextEncoder(), P = [], C = [], pos = 0, taille = 0;
    function bloc(v) { var b = new Uint8Array(v.reduce(function (t, a) { return t + a[1]; }, 0)), w = new DataView(b.buffer), o = 0; v.forEach(function (a) { if (a[1] === 2) w.setUint16(o, a[0], true); else w.setUint32(o, a[0], true); o += a[1]; }); return b; }
    F.forEach(function (f) {
      var n = e.encode(f[0]), d = e.encode(f[1]), k = [[20, 2], [0x800, 2], [0, 2], [0, 2], [33, 2], [crc(d), 4], [d.length, 4], [d.length, 4], [n.length, 2], [0, 2]];
      var a = bloc([[0x04034b50, 4]].concat(k)), c = bloc([[0x02014b50, 4], [20, 2]].concat(k, [[0, 2], [0, 2], [0, 2], [0, 4], [pos, 4]]));
      P.push(a, n, d); C.push(c, n); pos += a.length + n.length + d.length; taille += c.length + n.length;
    });
    return P.concat(C, [bloc([[0x06054b50, 4], [0, 2], [0, 2], [F.length, 2], [F.length, 2], [taille, 4], [pos, 4], [0, 2]])]);
  }

  window.MTS_FEUILLES = function (m, n) {
    var S = [['Inscrits', inscrits(m), 3]].concat(m.series.map(function (s, k) { return ['Série ' + (k + 1) + ' - ' + s.jour.slice(8) + '-' + s.jour.slice(5, 7) + ' ' + s.debut.replace(':', 'h'), match(m, s, k, n[k]), 4]; }));
    var X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PK = 'http://schemas.openxmlformats.org/package/2006/', CT = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
    var bord = '<border><left/><right/><top/><bottom/><diagonal/></border><border>' + ['left', 'right', 'top', 'bottom'].map(function (c) { return '<' + c + ' style="thin"><color rgb="FF8A94A3"/></' + c + '>'; }).join('') + '<diagonal/></border>';
    function f(gras, t, coul) { return '<font>' + (gras ? '<b/>' : '') + '<sz val="' + t + '"/><color rgb="' + coul + '"/><name val="Calibri"/><family val="2"/></font>'; }
    function xf(p, r, b, al) { return '<xf numFmtId="0" fontId="' + p + '" fillId="' + r + '" borderId="' + b + '" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"' + al + '/></xf>'; }
    var styles = X + '<styleSheet xmlns="' + M + '"><fonts count="5">' + f(0, 11, 'FF1B2430') + f(1, 16, 'FF1B2430') + f(0, 12, 'FF1B2430') + f(1, 11, 'FFFFFFFF') + f(1, 11, 'FF1B2430') + '</fonts>' +
      '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFC8102E"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF3C4"/></patternFill></fill></fills>' +
      '<borders count="2">' + bord + '</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="8"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
      xf(1, 0, 0, '') + xf(2, 0, 0, '') + xf(3, 2, 1, ' horizontal="center" wrapText="1"') + xf(0, 0, 1, ' shrinkToFit="1"') + xf(0, 0, 1, ' horizontal="center"') + xf(4, 3, 1, ' horizontal="center"') + xf(4, 0, 0, '') + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
    var F = [['[Content_Types].xml', X + '<Types xmlns="' + PK + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' + CT + 'sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="' + CT + 'styles+xml"/>' + S.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="' + CT + 'worksheet+xml"/>'; }).join('') + '</Types>'],
      ['_rels/.rels', X + '<Relationships xmlns="' + PK + 'relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', X + '<workbook xmlns="' + M + '" xmlns:r="' + R + '"><sheets>' + S.map(function (s, i) { return '<sheet name="' + x(s[0]) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets><definedNames>' + S.map(function (s, i) { return '<definedName name="_xlnm.Print_Titles" localSheetId="' + i + '">\'' + x(s[0]) + '\'!$1:$' + s[2] + '</definedName>'; }).join('') + '</definedNames><calcPr calcId="0" fullCalcOnLoad="1"/></workbook>'],
      ['xl/_rels/workbook.xml.rels', X + '<Relationships xmlns="' + PK + 'relationships">' + S.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + R + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (S.length + 1) + '" Type="' + R + '/styles" Target="styles.xml"/></Relationships>'],
      ['xl/styles.xml', styles]].concat(S.map(function (s, i) { return ['xl/worksheets/sheet' + (i + 1) + '.xml', s[1]]; }));
    return new Blob(zip(F), { type: CT + 'sheet' });
  };
})();
