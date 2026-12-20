/* MonTirSportif – site Prov : PARTICIPATIONS AUX MATCHS
   ------------------------------------------------------------------
   Une ligne par tireur, par arme et par match.
   Pour ajouter un match, copier les lignes d’un match existant et changer match, date et fin.
   La page « Classement par assiduité » compte chaque match une seule fois par tireur,
   même s’il a tiré dans deux armes lors du même match.

   Les champs : match, date (AAAA-MM-JJ), fin (dernier jour, ou ""), nom, prenom, club, arme.
*/
window.MTS_PARTICIPATIONS = [
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "MESTRE", prenom: "Julia", club: "T S A", arme: "Carabine" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "CHADEFAUD", prenom: "Justine", club: "T S A", arme: "Carabine" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "REYNIER", prenom: "Colyne", club: "T S A", arme: "Carabine" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "BIDOTTI", prenom: "Stéphanie", club: "C.T. DE PERTUIS", arme: "Carabine" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "MOURET", prenom: "Tristan", club: "ASSOCIATIR", arme: "Carabine" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "CHLEBOWSKI", prenom: "Louka", club: "T S A", arme: "Carabine" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "RENUCCI", prenom: "Raphaël", club: "C.T.Pertuis", arme: "Carabine" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "RAVOIRE", prenom: "Léon", club: "T S A", arme: "Carabine" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "DOL", prenom: "Benoit", club: "C.T. DE PERTUIS", arme: "Carabine" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "HEYERE", prenom: "Bruno", club: "C.T. SALONAIS", arme: "Carabine" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "PHILIBERT", prenom: "pierre-jean", club: "ASSOCIATIR", arme: "Carabine" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "BOURDET", prenom: "Jean Claude", club: "T S A", arme: "Carabine" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "HUTTLER", prenom: "Lily", club: "EPTA", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "LIAN", prenom: "Noémie", club: "C.T. DE PERTUIS", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "LIAN", prenom: "Eloïse", club: "C.T. DE PERTUIS", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "DEGEORGES", prenom: "Faustine", club: "CTPN", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "LOSSON", prenom: "Lea", club: "V.S.T.", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "LOSSON", prenom: "Justine", club: "V.S.T.", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "GASTAUD", prenom: "Christal", club: "ETPA", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "D'ALBA", prenom: "Julie", club: "V.S.T.", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "VALLI", prenom: "Larissa", club: "C.T. DU CASTELLAS", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "VIELZEUF", prenom: "Nathalie", club: "CLUB CIBLE ORANGE", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "BADAIRE", prenom: "Elena", club: "C.T.P.N.", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "SCHIRRU", prenom: "Sylvie", club: "T S A", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "STEINER", prenom: "Violette", club: "V.S.T.", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "ALFARA", prenom: "Sylvette", club: "S.A.T.", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "DEGEORGES", prenom: "Thomas", club: "CTPN", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "HUGONNIER-NAHON", prenom: "Mahé", club: "C.T. DE PERTUIS", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "FONTES", prenom: "Cédric", club: "Salon", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "MOUNIER", prenom: "Samuel", club: "ASSOCIATIR", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "DURAND", prenom: "Ludovic", club: "C.T. DE PERTUIS", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "MESTRE", prenom: "Guillaume", club: "Monteux", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "DZIAK", prenom: "Martin", club: "SAT", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "COUTELLE", prenom: "Julien", club: "S.A.T.", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "DIMINO", prenom: "Jean Philippe", club: "C.T. DE PERTUIS", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "BIDOTTI", prenom: "Jerome", club: "C.T. DE PERTUIS", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "FIANDESIO", prenom: "Lionel", club: "C.T. SALONAIS", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "GALLARDO", prenom: "Thomas", club: "T.S.A", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "REUTER", prenom: "David", club: "T S A", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "LEVASSEUR", prenom: "Gilles", club: "E.T.P.A.", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "ESTÈVE", prenom: "Philippe", club: "S.A.T.", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "DUVERGER", prenom: "Christian", club: "S.A.T.", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "PHILIBERT", prenom: "pierre-jean", club: "ASSOCIATIR", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "CARAVIA", prenom: "Jean Pierre", club: "V.S.T.", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "BERNEX", prenom: "Jean-Yves", club: "A.S.T. PEYPIN", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "ALFARA", prenom: "Louis", club: "S.A.T.", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "FERRARI", prenom: "Romain", club: "T S A", arme: "Pistolet" },
  { match: "Tournois APT 2026", date: "2026-10-24", fin: "2026-10-25", nom: "REYNARD", prenom: "Jean", club: "T.S.A", arme: "Pistolet" }
];
