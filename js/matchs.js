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
    ["MESTRE", "Julia", "TIR SPORTIF APTESIEN", "Carabine"],
    ["CHADEFAUD", "Justine", "TIR SPORTIF APTESIEN", "Carabine"],
    ["REYNIER", "Colyne", "TIR SPORTIF APTESIEN", "Carabine"],
    ["BIDOTTI", "Stéphanie", "CLUB DE TIR DE PERTUIS", "Carabine"],
    ["MOURET", "Tristan", "ASSOCIATIR VAL DURANCE", "Carabine"],
    ["CHLEBOWSKI", "Louka", "TIR SPORTIF APTESIEN", "Carabine"],
    ["RENUCCI", "Raphaël", "CLUB DE TIR DE PERTUIS", "Carabine"],
    ["RAVOIRE", "Léon", "TIR SPORTIF APTESIEN", "Carabine"],
    ["DOL", "Benoit", "CLUB DE TIR DE PERTUIS", "Carabine"],
    ["HEYERE", "Bruno", "CLUB DE TIR SALONAIS", "Carabine"],
    ["PHILIBERT", "pierre-jean", "ASSOCIATIR VAL DURANCE", "Carabine"],
    ["BOURDET", "Jean Claude", "TIR SPORTIF APTESIEN", "Carabine"],
    ["HUTTLER", "Lily", "ECOLE DE TIR DU PAYS D'AUBAGNE", "Pistolet"],
    ["LIAN", "Noémie", "CLUB DE TIR DE PERTUIS", "Pistolet"],
    ["LIAN", "Eloïse", "CLUB DE TIR DE PERTUIS", "Pistolet"],
    ["DEGEORGES", "Faustine", "CTPN - CLUB DE TIR PROVENCE NEMROD", "Pistolet"],
    ["LOSSON", "Lea", "VITROLLES SPORT TIR", "Pistolet"],
    ["LOSSON", "Justine", "VITROLLES SPORT TIR", "Pistolet"],
    ["GASTAUD", "Christal", "ECOLE DE TIR DU PAYS D'AUBAGNE", "Pistolet"],
    ["D'ALBA", "Julie", "VITROLLES SPORT TIR", "Pistolet"],
    ["VALLI", "Larissa", "CLUB DE TIR DU CASTELLAS", "Pistolet"],
    ["VIELZEUF", "Nathalie", "CLUB CIBLE ORANGE", "Pistolet"],
    ["BADAIRE", "Elena", "CTPN - CLUB DE TIR PROVENCE NEMROD", "Pistolet"],
    ["SCHIRRU", "Sylvie", "TIR SPORTIF APTESIEN", "Pistolet"],
    ["STEINER", "Violette", "VITROLLES SPORT TIR", "Pistolet"],
    ["ALFARA", "Sylvette", "SOCIETE AVIGNONNAISE DE TIR", "Pistolet"],
    ["DEGEORGES", "Thomas", "CTPN - CLUB DE TIR PROVENCE NEMROD", "Pistolet"],
    ["HUGONNIER-NAHON", "Mahé", "CLUB DE TIR DE PERTUIS", "Pistolet"],
    ["FONTES", "Cédric", "CLUB DE TIR SALONAIS", "Pistolet"],
    ["MOUNIER", "Samuel", "ASSOCIATIR VAL DURANCE", "Pistolet"],
    ["DURAND", "Ludovic", "CLUB DE TIR DE PERTUIS", "Pistolet"],
    ["MESTRE", "Guillaume", "SOCIETE DE TIR DE MONTEUX", "Pistolet"],
    ["DZIAK", "Martin", "SOCIETE AVIGNONNAISE DE TIR", "Pistolet"],
    ["COUTELLE", "Julien", "SOCIETE AVIGNONNAISE DE TIR", "Pistolet"],
    ["DIMINO", "Jean Philippe", "CLUB DE TIR DE PERTUIS", "Pistolet"],
    ["BIDOTTI", "Jerome", "CLUB DE TIR DE PERTUIS", "Pistolet"],
    ["FIANDESIO", "Lionel", "CLUB DE TIR SALONAIS", "Pistolet"],
    ["GALLARDO", "Thomas", "TIR SPORTIF APTESIEN", "Pistolet"],
    ["REUTER", "David", "TIR SPORTIF APTESIEN", "Pistolet"],
    ["LEVASSEUR", "Gilles", "ECOLE DE TIR DU PAYS D'AUBAGNE", "Pistolet"],
    ["ESTÈVE", "Philippe", "SOCIETE AVIGNONNAISE DE TIR", "Pistolet"],
    ["DUVERGER", "Christian", "SOCIETE AVIGNONNAISE DE TIR", "Pistolet"],
    ["PHILIBERT", "pierre-jean", "ASSOCIATIR VAL DURANCE", "Pistolet"],
    ["CARAVIA", "Jean Pierre", "VITROLLES SPORT TIR", "Pistolet"],
    ["BERNEX", "Jean-Yves", "ASSOC. SPORTIVE DE TIR DE PEYPIN", "Pistolet"],
    ["ALFARA", "Louis", "SOCIETE AVIGNONNAISE DE TIR", "Pistolet"],
    ["FERRARI", "Romain", "TIR SPORTIF APTESIEN", "Pistolet"],
    ["REYNARD", "Jean", "TIR SPORTIF APTESIEN", "Pistolet"]
    ]
  },
  {
    date: "2026-10",
    titre: "Challenge Pertuisien 2026",
    organisateur: "Club de Tir de Pertuis",
    lieu: "", ville: "Pertuis", dep: "84",
    disciplines: ["Carabine 10 m", "Pistolet 10 m"],
    mandat: "", inscription: "", limite: "",
    note: "Date exacte à compléter (octobre 2026). Résultats sur la page Challenge Pertuisien 2026.",
    // Participants : [nom, prénom, club, arme]
    tireurs: [
    ["MOURET", "Tristan", "AVD", "Carabine"],
    ["PANICHI", "Lorenzo", "TIR SPORTIF APTESIEN", "Carabine"],
    ["RENUCCI", "Rafaël", "CLUB DE TIR DE PERTUIS", "Carabine"],
    ["CHADEFAUD", "Justine", "TIR SPORTIF APTESIEN", "Carabine"],
    ["DESTEFANIS", "Chloée", "GTS", "Carabine"],
    ["CAVALLI", "Imène", "GTS", "Carabine"],
    ["BIDOTTI", "Stéphanie", "CLUB DE TIR DE PERTUIS", "Carabine"],
    ["DESTEFANIS", "Bastien", "GTS", "Carabine"],
    ["PANICHI", "Jérémy", "TIR SPORTIF APTESIEN", "Carabine"],
    ["ASTIER", "Axel", "CLUB DE TIR DE PERTUIS", "Carabine"],
    ["SABATIER", "Raphael", "CLUB DE TIR DE PERTUIS", "Carabine"],
    ["PHILIBERT", "Pierre-Jean", "AVD", "Carabine"],
    ["DOL", "Benoit", "CLUB DE TIR DE PERTUIS", "Carabine"],
    ["ALIBERT", "Frédéric", "CLUB DE TIR DE PERTUIS", "Carabine"],
    ["PHILIBERT", "Pierre", "AVD", "Carabine"],
    ["BOURDOT", "Gilles", "CLUB DE TIR DE PERTUIS", "Carabine"],
    ["RUYSSEN", "Muriel", "ECOLE DE TIR DU PAYS D'AUBAGNE", "Carabine"],
    ["MONGAI", "Ethan", "CLUB DE TIR DE PERTUIS", "Pistolet"],
    ["DELEUZE", "Valentine", "CLUB DE TIR DE PERTUIS", "Pistolet"],
    ["LIAN", "Eloïse", "CLUB DE TIR DE PERTUIS", "Pistolet"],
    ["LIAN", "Noémie", "CLUB DE TIR DE PERTUIS", "Pistolet"],
    ["LASSALLE", "Oren", "STASA", "Pistolet"],
    ["ZAMMUT", "Johan", "VITROLLES SPORT TIR", "Pistolet"],
    ["KHAMISSIAN", "Matthieu", "CLUB DE TIR DE PERTUIS", "Pistolet"],
    ["CLOITRE", "Leila", "GTS", "Pistolet"],
    ["BARAT", "Julie", "GTS", "Pistolet"],
    ["HUGONNIER-NAHON", "Mahé", "CLUB DE TIR DE PERTUIS", "Pistolet"],
    ["ROUTIER", "Sandrine", "TIR SPORTIF ROGNAC", "Pistolet"],
    ["HUTCHING", "Maïtena", "CLUB DE TIR DE PERTUIS", "Pistolet"],
    ["CAVALLI", "Imene", "GTS", "Pistolet"],
    ["BADAIRE", "Elena", "CTPN - CLUB DE TIR PROVENCE NEMROD", "Pistolet"],
    ["ZAMMUT", "Anne", "VITROLLES SPORT TIR", "Pistolet"],
    ["SCHIRRU", "Sylvie", "TIR SPORTIF APTESIEN", "Pistolet"],
    ["STEINER", "Violette", "VITROLLES SPORT TIR", "Pistolet"],
    ["DURAND", "Ludovic", "CLUB DE TIR DE PERTUIS", "Pistolet"],
    ["MOURET", "Laurent", "STARiez", "Pistolet"],
    ["DIMINO", "Jean Philippe", "CLUB DE TIR DE PERTUIS", "Pistolet"],
    ["DELEUZE", "Pascal", "CLUB DE TIR DE PERTUIS", "Pistolet"],
    ["BIDOTTI", "Jérôme", "CLUB DE TIR DE PERTUIS", "Pistolet"],
    ["BARAT", "Christophe", "GTS", "Pistolet"],
    ["DESTEFANIS", "Franck", "CTSA", "Pistolet"],
    ["DULONDEL", "Nicolas", "STARiez", "Pistolet"],
    ["GOUABLIN", "Yves", "ATLAS", "Pistolet"],
    ["LEVASSEUR", "Gilles", "ECOLE DE TIR DU PAYS D'AUBAGNE", "Pistolet"],
    ["ESTEVE", "Philippe", "SOCIETE AVIGNONNAISE DE TIR", "Pistolet"],
    ["PHILIBERT", "Pierre", "AVD", "Pistolet"],
    ["MERDY", "Pascal", "CLUB DE TIR DE PERTUIS", "Pistolet"],
    ["REVELLI", "Claude", "CLUB DE TIR DE PERTUIS", "Pistolet"],
    ["LAMOTTE", "Sylvain", "CLUB DE TIR DE PERTUIS", "Pistolet"],
    ["LEMAL", "Hervé", "TIR SPORTIF APTESIEN", "Pistolet"],
    ["MICHELI", "Richard", "CTSA", "Pistolet"]
    ]
  }
];
