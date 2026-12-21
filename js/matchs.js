/* MonTirSportif – site Prov : LA LISTE DES MATCHS EN PROVENCE
   ------------------------------------------------------------------
   C’est le seul fichier à modifier pour mettre le calendrier à jour.
   Chaque match est un bloc { … } entre les crochets, séparé du suivant par une virgule.
   Les matchs passés restent dans la liste : le site les masque tout seul après la date.
   Après une modification, augmenter le ?v= de matchs.js dans les pages et VERSION dans sw.js.

   Les champs (seuls date, titre, ville et dep sont obligatoires) :
     date         premier jour, au format AAAA-MM-JJ           ex. "2027-01-17"
     fin          dernier jour si le match dure plusieurs jours ex. "2027-01-18"
     titre        nom du match                                  ex. "Challenge d’hiver 10 m"
     tournoi      nom du tournoi dans la base de résultats (si différent du titre)
     organisateur club qui organise
     lieu         nom ou adresse du stand
     ville        commune
     dep          numéro du département                         ex. "13"
     niveau       "amical", "open", "departemental" ou "regional"
     disciplines  liste entre crochets                          ex. ["Pistolet 10 m", "Carabine 10 m"]
     mandat       lien vers le PDF du mandat
     inscription  lien ou adresse de courriel pour s’inscrire
     limite       date limite d’inscription, AAAA-MM-JJ
     note         une phrase libre (horaires, annulation…)
     annule       true si le match est annulé (il reste affiché, barré)

   Modèle à copier (sans les // au début des lignes) :
   // {
   //   date: "2027-01-17", fin: "",
   //   titre: "Nom du match",
   //   organisateur: "Club organisateur",
   //   lieu: "Stand de …", ville: "Ville", dep: "13",
   //   niveau: "amical",
   //   disciplines: ["Pistolet 10 m", "Carabine 10 m"],
   //   mandat: "", inscription: "", limite: "",
   //   note: ""
   // },
*/
window.MTS_MATCHS = [
  {
    date: "2026-10-24", fin: "2026-10-25",
    titre: "Tournois APT 2026",
    tournoi: "Tournois APT 24-25 octobre 2026",
    organisateur: "Tir Sportif Aptésien (TSA)",
    lieu: "", ville: "Apt", dep: "84",
    niveau: "open",
    disciplines: ["Carabine 10 m", "Pistolet 10 m"],
    mandat: "", inscription: "", limite: "",
    note: "Résultats complets sur la page Résultats APT 2026.",
  },
  {
    date: "2026-10-10", fin: "2026-10-11",
    titre: "Challenge Pertuisien 2026",
    tournoi: "Challenge Pertuisien 2026",
    organisateur: "Club de Tir de Pertuis",
    lieu: "", ville: "Pertuis", dep: "84",
    disciplines: ["Carabine 10 m", "Pistolet 10 m"],
    mandat: "", inscription: "", limite: "",
    note: "Résultats sur la page Challenge Pertuisien 2026.",
  },
  {
    date: "2026-11-21", fin: "2026-11-22",
    titre: "Open de Rognac 2026",
    tournoi: "Open de Rognac 2026",
    organisateur: "",
    lieu: "", ville: "Rognac", dep: "13",
    niveau: "open",
    disciplines: ["Carabine 10 m", "Pistolet 10 m"],
    mandat: "", inscription: "", limite: "",
    note: "Résultats complets sur la page Résultats de l’Open de Rognac 2026.",
  }
];
