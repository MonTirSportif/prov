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
    organisateur: "Tir Sportif Aptésien (TSA)",
    lieu: "", ville: "Apt", dep: "84",
    niveau: "open",
    disciplines: ["Carabine 10 m", "Pistolet 10 m"],
    mandat: "", inscription: "", limite: "",
    note: "Résultats complets sur la page Résultats APT 2026.",
    // Participants : [nom, prénom, club, arme]
    tireurs: [
    ["MESTRE", "Julia", "Tir Sportif Aptésien", "Carabine"],
    ["CHADEFAUD", "Justine", "Tir Sportif Aptésien", "Carabine"],
    ["REYNIER", "Colyne", "Tir Sportif Aptésien", "Carabine"],
    ["BIDOTTI", "Stéphanie", "Club de Tir de Pertuis", "Carabine"],
    ["MOURET", "Tristan", "ASSOCIATIR", "Carabine"],
    ["CHLEBOWSKI", "Louka", "Tir Sportif Aptésien", "Carabine"],
    ["RENUCCI", "Raphaël", "Club de Tir de Pertuis", "Carabine"],
    ["RAVOIRE", "Léon", "Tir Sportif Aptésien", "Carabine"],
    ["DOL", "Benoit", "Club de Tir de Pertuis", "Carabine"],
    ["HEYERE", "Bruno", "Club de tir Salonais", "Carabine"],
    ["PHILIBERT", "pierre-jean", "ASSOCIATIR", "Carabine"],
    ["BOURDET", "Jean Claude", "Tir Sportif Aptésien", "Carabine"],
    ["HUTTLER", "Lily", "EPTA", "Pistolet"],
    ["LIAN", "Noémie", "Club de Tir de Pertuis", "Pistolet"],
    ["LIAN", "Eloïse", "Club de Tir de Pertuis", "Pistolet"],
    ["DEGEORGES", "Faustine", "Club de Tir Provence NEMROD", "Pistolet"],
    ["LOSSON", "Lea", "Vitrolles Sport Tir", "Pistolet"],
    ["LOSSON", "Justine", "Vitrolles Sport Tir", "Pistolet"],
    ["GASTAUD", "Christal", "École de Tir du Pays d’Aubagne", "Pistolet"],
    ["D'ALBA", "Julie", "Vitrolles Sport Tir", "Pistolet"],
    ["VALLI", "Larissa", "C.T. DU CASTELLAS", "Pistolet"],
    ["VIELZEUF", "Nathalie", "CLUB CIBLE ORANGE", "Pistolet"],
    ["BADAIRE", "Elena", "Club de Tir Provence NEMROD", "Pistolet"],
    ["SCHIRRU", "Sylvie", "Tir Sportif Aptésien", "Pistolet"],
    ["STEINER", "Violette", "Vitrolles Sport Tir", "Pistolet"],
    ["ALFARA", "Sylvette", "Société Avignonnaise de Tir", "Pistolet"],
    ["DEGEORGES", "Thomas", "Club de Tir Provence NEMROD", "Pistolet"],
    ["HUGONNIER-NAHON", "Mahé", "Club de Tir de Pertuis", "Pistolet"],
    ["FONTES", "Cédric", "Club de tir Salonais", "Pistolet"],
    ["MOUNIER", "Samuel", "ASSOCIATIR", "Pistolet"],
    ["DURAND", "Ludovic", "Club de Tir de Pertuis", "Pistolet"],
    ["MESTRE", "Guillaume", "Monteux", "Pistolet"],
    ["DZIAK", "Martin", "Société Avignonnaise de Tir", "Pistolet"],
    ["COUTELLE", "Julien", "Société Avignonnaise de Tir", "Pistolet"],
    ["DIMINO", "Jean Philippe", "Club de Tir de Pertuis", "Pistolet"],
    ["BIDOTTI", "Jerome", "Club de Tir de Pertuis", "Pistolet"],
    ["FIANDESIO", "Lionel", "Club de tir Salonais", "Pistolet"],
    ["GALLARDO", "Thomas", "Tir Sportif Aptésien", "Pistolet"],
    ["REUTER", "David", "Tir Sportif Aptésien", "Pistolet"],
    ["LEVASSEUR", "Gilles", "École de Tir du Pays d’Aubagne", "Pistolet"],
    ["ESTÈVE", "Philippe", "Société Avignonnaise de Tir", "Pistolet"],
    ["DUVERGER", "Christian", "Société Avignonnaise de Tir", "Pistolet"],
    ["PHILIBERT", "pierre-jean", "ASSOCIATIR", "Pistolet"],
    ["CARAVIA", "Jean Pierre", "Vitrolles Sport Tir", "Pistolet"],
    ["BERNEX", "Jean-Yves", "A.S.T. PEYPIN", "Pistolet"],
    ["ALFARA", "Louis", "Société Avignonnaise de Tir", "Pistolet"],
    ["FERRARI", "Romain", "Tir Sportif Aptésien", "Pistolet"],
    ["REYNARD", "Jean", "Tir Sportif Aptésien", "Pistolet"]
    ]
  }
];
