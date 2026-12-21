/* MonTirSportif – site Prov : référentiels lus dans la base (disciplines et catégories).
   window.mtsRef() renvoie une promesse { disc: {code: {nom, description}}, discOrdre: [codes],
   cat: {code: libellé}, catOrdre: [codes] }. Rien n'est écrit en dur : la base fait foi. */
(function () {
  var KEY = 'sb_publishable_K7MWp9iGclMyA-8Yn6VYOg_p5vDq3f7';
  var BASE = 'https://jxubyokjdhvrdthnpaze.supabase.co/rest/v1/';
  function get(q) { return fetch(BASE + q, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  var P = null;
  window.MTS_SB = { KEY: KEY, BASE: BASE, get: get };
  window.mtsRef = function () {
    if (P) return P;
    P = Promise.all([
      get('disciplines?select=code,nom,description&order=code'),
      get('categories?select=code,libelle,sexe,naissance_min,naissance_max')
    ]).then(function (r) {
      var disc = {}, discOrdre = [];
      /* carabine puis pistolet, puis par code */
      r[0].sort(function (a, b) { var ca = /carabine/i.test(a.nom) ? 0 : 1, cb = /carabine/i.test(b.nom) ? 0 : 1; return ca - cb || a.code.localeCompare(b.code); })
        .forEach(function (d) { disc[d.code] = { nom: d.nom, description: d.description }; discOrdre.push(d.code); });
      /* des plus jeunes aux plus âgés, filles d'abord, para-tir à la fin */
      var cat = {}, catOrdre = [];
      r[1].sort(function (a, b) {
        var ka = a.naissance_min || (a.naissance_max ? '0000' : ''), kb = b.naissance_min || (b.naissance_max ? '0000' : '');
        return kb.localeCompare(ka) || (a.sexe === 'feminin' ? 0 : 1) - (b.sexe === 'feminin' ? 0 : 1) || a.code.localeCompare(b.code);
      }).forEach(function (c) { cat[c.code] = c.libelle; catOrdre.push(c.code); });
      return { disc: disc, discOrdre: discOrdre, cat: cat, catOrdre: catOrdre };
    });
    return P;
  };
})();
