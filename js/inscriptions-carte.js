/* MonTirSportif – site Prov : carte des lieux des matchs ouverts à l'inscription (inscriptions.html).
   Positions lues dans la base (lat, lon). Fond de carte : Plan IGN, service public de la Géoplateforme.
   Leaflet n'est chargé que s'il y a au moins un match à placer. La liste sous la carte donne les mêmes informations. */
window.mtsCarteMatchs = function (matchs, outils) {
  var zone = document.getElementById('insc-carte'), bloc = document.getElementById('carte');
  if (!zone || !bloc) return;
  var P = matchs.filter(function (m) { return typeof m.lat === 'number' && typeof m.lon === 'number'; });
  if (!P.length) return;
  function charger() {
    var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'css/leaflet-1.9.4.css'; document.head.appendChild(css);
    return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = 'js/vendor/leaflet-1.9.4.js'; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
  }
  charger().then(function () {
    bloc.hidden = false;
    var L = window.L, esc = outils.esc, calme = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
    var c = L.map(zone, { scrollWheelZoom: false, zoomControl: false, zoomAnimation: !calme, fadeAnimation: !calme, markerZoomAnimation: !calme });
    L.control.zoom({ position: 'bottomleft', zoomInTitle: 'Agrandir la carte', zoomOutTitle: 'Réduire la carte' }).addTo(c);
    c.attributionControl.setPrefix('');
    L.tileLayer('https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/png&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}',
      { minZoom: 5, maxZoom: 18, attribution: '© IGN – Géoplateforme' }).addTo(c);
    /* un seul repère par lieu, avec le nombre de matchs */
    var G = {}, ordre = [];
    P.forEach(function (m) { var k = m.lat.toFixed(3) + ',' + m.lon.toFixed(3); if (!G[k]) { G[k] = []; ordre.push(k); } G[k].push(m); });
    ordre.forEach(function (k) {
      var g = G[k], n = g.length, nom = n > 1 ? n + ' matchs à ' + g[0].ville : g[0].titre + ', ' + g[0].ville;
      L.marker([g[0].lat, g[0].lon], { title: nom, alt: nom, icon: L.divIcon({ className: 'insc-pin', html: '<span aria-hidden="true"><b>' + (n > 1 ? n : '●') + '</b></span>', iconSize: [44, 44], iconAnchor: [22, 44], popupAnchor: [0, -42] }) })
        .bindPopup(g.map(function (m) {
          return '<p><b>' + esc(m.titre) + '</b><br>' + outils.dates(m) + '<br>' + esc(outils.ou(m)) + '<br>' + outils.maps(m) + '<br>' + outils.places(m) + '<br><a href="inscription.html?m=' + m.id + '">Voir le match<span class="insc-cache"> : ' + esc(m.titre) + '</span></a></p>';
        }).join(''), { maxWidth: 260, maxHeight: 170, closeButton: true, autoPanPadding: [12, 12] }).addTo(c);
    });
    var b = L.latLngBounds(P.map(function (m) { return [m.lat, m.lon]; }));
    function cadrer() { c.fitBounds(b, { padding: [45, 45], maxZoom: 11, animate: false }); }
    cadrer();
    document.getElementById('carte-tout').addEventListener('click', cadrer);
    var sans = matchs.length - P.length;
    if (sans) document.getElementById('carte-sans').textContent = sans > 1 ? sans + ' matchs n’ont pas de position connue : ils sont seulement dans la liste.' : 'Un match n’a pas de position connue : il est seulement dans la liste.';
  }).catch(function () { bloc.hidden = true; });
};
