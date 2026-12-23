/* MonTirSportif – site Prov : plan du site.
   La carte animée est construite à partir de la liste écrite dans la page (<ul class="plan">) : une seule liste à tenir à jour.
   Les pages de match viennent de la base (table matchs) : un match ajouté avec sa page entre tout seul dans la liste et dans la carte.
   Dessin de la carte : le même que sur le site Pistolet. */
(function () {
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pl(n, m) { return n + ' ' + m + (n > 1 ? 's' : ''); }
  var COUL = ['#c8102e', '#8a5a00', '#a30d25', '#44546a'];
  function lire() {
    var k = Array.prototype.map.call(document.querySelectorAll('.pl-rub'), function (s, i) {
      var p = Array.prototype.map.call(s.querySelectorAll('ul.plan>li'), function (li) {
        var a = li.querySelector('a'), c = Array.prototype.map.call(li.querySelectorAll(':scope ul a'), function (x) { return { t: x.textContent, h: x.getAttribute('href') }; });
        var o = { t: a.textContent, h: a.getAttribute('href') };
        if (c.length) { o.k = c; o.s = pl(c.length, 'partie'); o.u = c.length > 1 ? 'parties' : 'partie'; }
        return o;
      });
      s.querySelector('.pl-nb').textContent = pl(p.length, 'page');
      return { t: s.querySelector('h2').textContent.trim(), c: COUL[i % COUL.length], k: p, s: pl(p.length, 'page'), u: 'pages' };
    });
    return { t: 'Site Prov', h: 'index.html', c: '#c8102e', k: k, u: 'rubriques', logo: 'img/matchs-en-provence-logo.png', L: { home: 'Ouvrir l’accueil', open: 'Ouvrir la page', back: '← Revenir', zoom: 'Zoomer' } };
  }
function carte(MCZ){var R=document.getElementById("mcz");if(!R||R.dataset.ok)return;R.dataset.ok=1;
var D=MCZ,fil=R.querySelector(".mcz-fil"),st=R.querySelector(".mcz-st"),live=R.querySelector(".mcz-live"),path=[D];
function e(s){return String(s||"").replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function draw(anim,ox,oy){var n=path[path.length-1],k=n.k||[],N=k.length,L=N>12,c=n.c||D.c,d=path.length,h="";
if(D.all)h+='<a href="'+D.all+'">'+e(D.L.all)+'</a><span aria-hidden="true">›</span>';
path.forEach(function(p,i){h+=i<d-1?'<button type="button" data-up="'+i+'">'+e(p.t)+'</button><span aria-hidden="true">›</span>':'<b aria-current="location">'+e(p.t)+'</b>';});
fil.innerHTML=h;var w=N<=6?21:N<=8?19:N<=10?18:16,f=N<=6?2.2:N<=8?1.9:1.6,o="";
if(!L){o+='<svg class="mcz-l" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">';var P=[];for(var i=0;i<N;i++){var a=-Math.PI/2+2*Math.PI*i/N,x=50+37.5*Math.cos(a),y=50+37*Math.sin(a);P.push([x,y]);o+='<line x1="50" y1="50" x2="'+x.toFixed(1)+'" y2="'+y.toFixed(1)+'"/>';}o+="</svg>";}
o+='<div class="mcz-c" style="--c:'+c+'">'+(d==1?'<img src="'+D.logo+'" alt="MonTirSportif" width="700" height="449">':"")+"<b>"+e(n.t)+"</b>"+(n.h?'<a href="'+n.h+'">'+(d==1?D.L.home:D.L.open)+" →</a>":"")+(d>1?'<button type="button" data-up="'+(d-2)+'">'+e(D.L.back)+'</button>':"")+"</div>";
k.forEach(function(m,i){var s=L?"":"left:"+P[i][0].toFixed(1)+"%;top:"+P[i][1].toFixed(1)+"%;--w:"+w+"%;--f:"+f+"cqw;",t=' style="'+s+"--c:"+(m.c||c)+'" title="'+e(m.t)+(m.s?" — "+e(m.s):"")+'"',in_="<b>"+e(m.t)+"</b>"+(m.s?"<small>"+e(m.s)+"</small>":"");
o+=m.k?'<button type="button" class="mcz-n" data-i="'+i+'"'+t+">"+in_+'<i>'+e(D.L.zoom)+' ⊕</i></button>':'<a class="mcz-n" href="'+m.h+'"'+t+">"+in_+"</a>";});
st.className="mcz-st"+(L?" liste":"");st.innerHTML=o;
if(anim){st.style.transformOrigin=(ox||50)+"% "+(oy||50)+"%";void st.offsetWidth;st.classList.add(anim);}
live.textContent=n.t+" : "+N+" "+(n.u||"");}
R.addEventListener("click",function(ev){var b=ev.target.closest("[data-i],[data-up]");if(!b||!R.contains(b))return;
if(b.hasAttribute("data-i")){var m=path[path.length-1].k[+b.dataset.i],x=parseFloat(b.style.left),y=parseFloat(b.style.top);path.push(m);draw("mcz-in",x,y);}
else{path.length=+b.dataset.up+1;draw("mcz-out");}
var f=st.querySelector(".mcz-n")||st.querySelector(".mcz-c a");if(f)f.focus({preventScroll:true});});
R.addEventListener("keydown",function(ev){if(ev.key==="Escape"&&path.length>1){path.pop();draw("mcz-out");var f=st.querySelector(".mcz-n");if(f)f.focus({preventScroll:true});}});
draw();}
  function go() { carte(lire()); }
  if (!window.mtsRef) { go(); return; }
  var fait = false, une = function () { if (!fait) { fait = true; go(); } };
  setTimeout(une, 2500);  /* base lente ou absente : la liste de la page suffit */
  window.mtsRef().then(function (R) {
    var ul = document.querySelector('#plan-resultats ul.plan'); if (fait || !ul) return;
    R.matchs.forEach(function (m) {
      if (!m.page || m.annule || ul.querySelector('a[href="' + m.page + '"]')) return;
      ul.insertAdjacentHTML('beforeend', '<li><a href="' + esc(m.page) + '">' + esc(m.nom_court || m.titre) + '</a><span>' + esc(m.titre) + '</span></li>');
    });
  }).catch(function () {}).then(une);
})();
