"""Clubs de France : la table « clubs » comparée à l'annuaire « Où pratiquer » de la FFTir.
Lancé chaque mois par .github/workflows/clubs-fftir.yml. Lecture seule : ne modifie ni la base, ni le site.
Écrit rapport.md s'il y a un écart (clubs en plus ou en moins). Au moindre doute, code 3 et aucune conclusion."""
import re, json, sys, time, html, urllib.request
SITE = 'https://www.fftir.org/ou-pratiquer/'
REQ = '?club_id_ligue=%s&club_num=&club_equip_cible=&club_cp='
UA = {'User-Agent': 'MonTirSportif-clubs (+https://prov.montirsportif.com/clubs.html)'}

def doute(m):
    open('rapport.md', 'w').write('La comparaison n’a pas pu être faite : ' + m + '\n'); print(m); sys.exit(3)

def lire(url, tetes=UA):
    for n in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=tetes), timeout=60) as r: return r.read().decode('utf8', 'replace')
        except Exception as e: err = e; time.sleep(15 * (n + 1))
    doute(f'{url} : {err}')

# accès public à la base : le même que celui des pages du site
ref = open('js/mts-ref.js', encoding='utf8').read()
CLE, BASE = (re.search(r"var %s = '([^']+)'" % v, ref)[1] for v in ('KEY', 'BASE'))
base = {}
while True:
    l = json.loads(lire(f'{BASE}clubs?select=numero_fftir,nom,ville,ligue&order=numero_fftir&limit=1000&offset={len(base)}', {'apikey': CLE}))
    base.update((c['numero_fftir'], c) for c in l)
    if len(l) < 1000: break

accueil = lire(SITE)
m = re.search(r'<select[^>]*name="club_id_ligue".*?</select>', accueil, re.S)
ligues = re.findall(r'<option[^>]*value="(\d+)"[^>]*>([^<]+)', m[0]) if m else []
if len(ligues) < 25: doute(f'{len(ligues)} ligues lues seulement sur le site de la FFTir')
fftir = {}
for i, nom in ligues:
    nom = html.unescape(nom).strip(); page = lire(SITE + REQ % i)
    l = re.findall(r'<a href="[^"]*club_num=(\d{7})">\s*\d{7} - (.*?)</a>\s*</h5>\s*<div>(.*?)</div>', page, re.S)
    if not l or len(l) != len(set(re.findall(r'club_num=(\d{7})', page))): doute(f'ligue {nom} illisible')
    for n, c, a in l:
        fftir[n] = [re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', x))).strip() for x in (c, a)] + [nom]
    time.sleep(1)
if not base or abs(len(fftir) - len(base)) > 100: doute(f'{len(fftir)} clubs lus à la FFTir, {len(base)} dans la base : écart trop grand')

plus = [n for n in sorted(fftir) if n not in base]; moins = [n for n in sorted(base) if n not in fftir]
print(f'FFTir {len(fftir)}, base {len(base)}, en plus {len(plus)}, en moins {len(moins)}')
if plus or moins:
    lien = lambda n: f'[{n}]({SITE}?club_num={n})'
    t = [f'Site de la FFTir : **{len(fftir)} clubs**. Base : **{len(base)} clubs**.', '', f'## En plus à la FFTir, absents de la base ({len(plus)})']
    t += [f'- {lien(n)} {fftir[n][0]} — {fftir[n][1] or "adresse non renseignée"} — ligue {fftir[n][2]}' for n in plus] or ['Aucun.']
    t += ['', f'## Dans la base, absents de la FFTir ({len(moins)})']
    t += [f'- {n} {base[n]["nom"]} — {base[n]["ville"] or "ville non renseignée"} — ligue {base[n]["ligue"]}' for n in moins] or ['Aucun.']
    open('rapport.md', 'w').write('\n'.join(t) + '\n\nRien n’a été modifié dans la base.\n')
