/* MonTirSportif – site Prov : référentiels lus dans la base (disciplines et catégories).
   window.mtsRef() renvoie une promesse { disc: {code: {nom, libelle, description}}, discOrdre: [codes],
   cat: {code: libellé}, catOrdre: [codes], matchs: [ … ], match: {tournoi: { … }} }.
   disc[code].libelle = « nom (code) », par ex. « Carabine 10 m (104) ».
   Rien n'est écrit en dur : la base fait foi. */
(function () {
  var KEY = 'sb_publishable_K7MWp9iGclMyA-8Yn6VYOg_p5vDq3f7';
  var BASE = 'https://jxubyokjdhvrdthnpaze.supabase.co/rest/v1/';
  function get(q) { return fetch(BASE + q, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  /* La base renvoie au plus 1000 lignes par lecture : getTout lit page par page jusqu'au bout.
     Tri sur toutes les colonnes demandées, pour ne sauter ni répéter aucune ligne entre deux pages. */
  var PAS = 1000;
  function getTout(q) {
    var ordre = '&order=' + /[?&]select=([^&]+)/.exec(q)[1];
    function suite(debut, acc) {
      return get(q + ordre + '&limit=' + PAS + '&offset=' + debut).then(function (l) {
        acc = acc.concat(l);
        return l.length < PAS ? acc : suite(debut + PAS, acc);
      });
    }
    return suite(0, []);
  }
  var P = null;
  window.MTS_SB = { KEY: KEY, BASE: BASE, get: get, getTout: getTout };
  window.mtsRef = function () {
    if (P) return P;
    P = Promise.all([
      get('disciplines?select=code,nom,description&order=code'),
      get('categories?select=code,libelle,sexe,naissance_min,naissance_max'),
      get('matchs?select=*&order=date_debut')
    ]).then(function (r) {
      var disc = {}, discOrdre = [];
      /* disciplines dans l'ordre de leur code (100, 102, 103, 104, 171…) */
      r[0].sort(function (a, b) { return a.code.localeCompare(b.code); })
        .forEach(function (d) { disc[d.code] = { nom: d.nom, libelle: d.nom + ' (' + d.code + ')', description: d.description }; discOrdre.push(d.code); });
      /* des plus jeunes aux plus âgés, filles d'abord, para-tir à la fin */
      var cat = {}, catOrdre = [];
      r[1].sort(function (a, b) {
        var ka = a.naissance_min || (a.naissance_max ? '0000' : ''), kb = b.naissance_min || (b.naissance_max ? '0000' : '');
        return kb.localeCompare(ka) || (a.sexe === 'feminin' ? 0 : 1) - (b.sexe === 'feminin' ? 0 : 1) || a.code.localeCompare(b.code);
      }).forEach(function (c) { cat[c.code] = c.libelle; catOrdre.push(c.code); });
      var match = {};
      r[2].forEach(function (m) { match[m.tournoi] = m; });
      return { disc: disc, discOrdre: discOrdre, cat: cat, catOrdre: catOrdre, matchs: r[2], match: match,
        discLib: function (c) { return (disc[c] && disc[c].libelle) || c; } };
    });
    return P;
  };

  /* Textes des pages : <span data-disc-liste> (toutes les disciplines) et
     <span data-disc-tournoi="nom du tournoi"> (celles d'un match) sont remplis depuis la base. */
  function liste(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1]; }
  function remplir() {
    var els = document.querySelectorAll('[data-disc-liste],[data-disc-tournoi]');
    if (!els.length) return;
    window.mtsRef().then(function (R) {
      Array.prototype.forEach.call(els, function (el) {
        var codes = el.hasAttribute('data-disc-tournoi')
          ? ((R.match[el.getAttribute('data-disc-tournoi')] || {}).disciplines || []).slice().sort(function (x, y) { return String(x).localeCompare(String(y)); })
          : R.discOrdre;
        if (codes.length) el.textContent = liste(codes.map(R.discLib));
      });
    }, function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', remplir); else remplir();
})();
