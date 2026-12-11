// Registre des incidents IMPLÉMENTÉS (référentiel des incidents §19). Version 1.
// Règles : aucune valeur inventée présentée comme réelle. `sources` vide = aucune source consultée ; `frequence.type` = 'conception' (réglage de jeu) ou 'ND'.
// Rien ici n'est « vérifié » : tout est `non validé` tant qu'une revue scientifique n'a pas eu lieu. Ce registre décrit le moteur, il ne le pilote pas.
export const INCIDENTS_VERSION = 1;
export type Etat = 'implémenté' | 'partiel';
export interface Incident {
  id: string; nom: string; categorie: 'eau' | 'maladie' | 'algues' | 'nuisible' | 'matériel' | 'événement' | 'élevage';
  milieu: ('fresh' | 'salt')[];
  cause: string; aggravants: string[]; protecteurs: string[];
  signes: string; transmission: string; gravite: string;
  diagnostic: string; traitements: string; prevention: string;
  frequence: { type: 'conception' | 'ND'; texte: string };
  sources: { ref: string; url?: string; date?: string }[];
  confiance: 'faible';
  verification: 'non validé';
  implementation: { etat: Etat; code: string[]; limites: string };
}
const base = { sources: [] as Incident['sources'], confiance: 'faible' as const, verification: 'non validé' as const };

export const INCIDENTS: Incident[] = [
  { id: 'eau.ammoniac', nom: 'Ammoniac / ammonium', categorie: 'eau', milieu: ['fresh', 'salt'], ...base,
    cause: 'Bac non cyclé, surpopulation, suralimentation, perte de bactéries.', aggravants: ['pH et température élevés (fraction NH3)'], protecteurs: ['Cycle de l’azote établi', 'Changement d’eau', 'Plantes'],
    signes: 'Stress, respiration rapide (non spécifique).', transmission: 'Sans objet.', gravite: 'Critique si la fraction libre dépasse la tolérance de l’espèce.',
    diagnostic: 'Test d’eau.', traitements: 'Changement d’eau, conditionneur, arrêt de l’alimentation.', prevention: 'Cycler le bac, peupler progressivement.',
    frequence: { type: 'ND', texte: 'Conséquence directe de l’état du bac, aucun tirage aléatoire.' }, implementation: { etat: 'implémenté', code: ['src/sim/fish.ts', 'src/sim/step.ts'], limites: 'Tolérances par espèce à vérifier (données de jeu).' } },
  { id: 'eau.nitrites', nom: 'Nitrites', categorie: 'eau', milieu: ['fresh', 'salt'], ...base,
    cause: 'Capacité de nitrification insuffisante.', aggravants: ['Surcharge organique'], protecteurs: ['Bactéries installées', 'Changement d’eau'],
    signes: 'Respiration rapide (non spécifique).', transmission: 'Sans objet.', gravite: 'Critique selon concentration et espèce.',
    diagnostic: 'Test d’eau.', traitements: 'Changement d’eau, bactéries.', prevention: 'Cycle complet avant le peuplement.',
    frequence: { type: 'ND', texte: 'Conséquence de l’état du bac.' }, implementation: { etat: 'implémenté', code: ['src/sim/fish.ts', 'src/sim/step.ts'], limites: 'Modulation par la salinité non vérifiée.' } },
  { id: 'eau.oxygene', nom: 'Manque d’oxygène (asphyxie)', categorie: 'eau', milieu: ['fresh', 'salt'], ...base,
    cause: 'Faible brassage, eau chaude, forte respiration ou décomposition.', aggravants: ['Canicule', 'Panne de filtration ou coupure de courant'], protecteurs: ['Brassage de surface', 'Température modérée'],
    signes: 'Poissons à la surface (non spécifique).', transmission: 'Sans objet.', gravite: 'Critique.', diagnostic: 'Test d’oxygène.', traitements: 'Brassage, refroidissement, changement d’eau.', prevention: 'Surface agitée, entretien du filtre.',
    frequence: { type: 'ND', texte: 'Conséquence de l’état du bac.' }, implementation: { etat: 'implémenté', code: ['src/sim/fish.ts', 'src/sim/step.ts'], limites: 'Seuils par espèce à vérifier.' } },
  { id: 'eau.chlore', nom: 'Chlore (eau non conditionnée)', categorie: 'eau', milieu: ['fresh'], ...base,
    cause: 'Eau du robinet ajoutée sans conditionneur.', aggravants: [], protecteurs: ['Conditionneur'], signes: 'Stress, atteinte des branchies (non spécifique).', transmission: 'Sans objet.', gravite: 'Élevée.',
    diagnostic: 'Test de chlore (si disponible).', traitements: 'Conditionneur, changement d’eau.', prevention: 'Toujours conditionner.', frequence: { type: 'ND', texte: 'Erreur du joueur, pas de tirage.' },
    implementation: { etat: 'partiel', code: ['src/sim/fish.ts', 'src/sim/game.ts'], limites: 'Chloramines non distinguées du chlore (à vérifier).' } },
  { id: 'eau.co2', nom: 'CO₂ excessif', categorie: 'eau', milieu: ['fresh'], ...base,
    cause: 'Injection trop forte.', aggravants: ['Faible brassage'], protecteurs: ['Brassage de surface', 'Arrêt de l’injection'], signes: 'Respiration rapide, poissons à la surface (non spécifique).', transmission: 'Sans objet.', gravite: 'Critique.',
    diagnostic: 'Mesure pH/KH.', traitements: 'Couper l’injection, aérer.', prevention: 'Réglage progressif.', frequence: { type: 'ND', texte: 'Erreur du joueur.' },
    implementation: { etat: 'implémenté', code: ['src/sim/fish.ts'], limites: 'Seuils à vérifier.' } },
  { id: 'eau.salinite', nom: 'Salinité trop haute ou trop basse', categorie: 'eau', milieu: ['salt'], ...base,
    cause: 'Évaporation non compensée, appoint ou dosage incorrect.', aggravants: ['Absence ou épuisement de l’osmolateur', 'Absence prolongée'], protecteurs: ['Osmolateur approvisionné'], signes: 'Stress chronique.', transmission: 'Sans objet.', gravite: 'Élevée à critique.',
    diagnostic: 'Réfractomètre / test de salinité.', traitements: 'Appoint d’eau osmosée, changement d’eau progressif.', prevention: 'Osmolateur, vérification régulière.', frequence: { type: 'ND', texte: 'Conséquence du niveau d’eau et de l’évaporation.' },
    implementation: { etat: 'implémenté', code: ['src/sim/step.ts', 'src/sim/vacation.ts'], limites: 'Le temps accéléré rend les absences courtes très pénalisantes (voir ETAT_43_DECISIONS).' } },
  { id: 'elevage.choc', nom: 'Choc d’acclimatation', categorie: 'élevage', milieu: ['fresh', 'salt'], ...base,
    cause: 'Introduction sans acclimatation dans une eau différente (température, pH, salinité).', aggravants: ['Grand écart de paramètres'], protecteurs: ['Acclimatation'], signes: 'Stress à l’arrivée.', transmission: 'Sans objet.', gravite: 'Variable.',
    diagnostic: 'Comparer les paramètres.', traitements: 'Eau calme, ne pas ajouter d’autres facteurs.', prevention: 'Acclimater.', frequence: { type: 'ND', texte: 'Erreur du joueur.' },
    implementation: { etat: 'implémenté', code: ['src/sim/game.ts'], limites: 'Réduction du choc par l’acclimatation = paramètre de conception.' } },
  { id: 'elevage.famine', nom: 'Sous-alimentation', categorie: 'élevage', milieu: ['fresh', 'salt'], ...base,
    cause: 'Pas assez de nourriture, distributeur vide, absence prolongée.', aggravants: ['Absence'], protecteurs: ['Distributeur approvisionné'], signes: 'Amaigrissement, réserves basses.', transmission: 'Sans objet.', gravite: 'Élevée à terme.',
    diagnostic: 'Observer les réserves.', traitements: 'Nourrir.', prevention: 'Distributeur, programmation.', frequence: { type: 'ND', texte: 'Conséquence du comportement du joueur.' },
    implementation: { etat: 'implémenté', code: ['src/sim/fish.ts', 'src/sim/vacation.ts'], limites: 'Résistance au jeûne par espèce à vérifier.' } },
  { id: 'maladie.points_blancs', nom: 'Parasitose externe de type « points blancs » (eau douce) / Cryptocaryon (mer)', categorie: 'maladie', milieu: ['fresh', 'salt'], ...base,
    cause: 'Agent présent dans l’eau, apporté par un poisson porteur ou malade ; jamais de génération spontanée.', aggravants: ['Stress du poisson', 'Espèce sensible'], protecteurs: ['Faible stress', 'UV (réduit l’agent)', 'Quarantaine'],
    signes: 'Frottements, petits points blancs, respiration rapide, apathie (selon la gravité).', transmission: 'Par l’eau ; un malade ou un porteur relâche de l’agent.', gravite: 'Évolutive : dégâts au-delà d’un seuil de gravité.',
    diagnostic: 'Par signes et hypothèses (le nom exact n’est pas affiché) ; FishLab prévu.', traitements: 'Antiparasitaire (toxique pour les invertébrés), bac de soin.', prevention: 'Quarantaine de 21 jours, limiter le stress.',
    frequence: { type: 'conception', texte: 'Porteurs à l’achat : 9 % ou 22 % par poisson selon la sensibilité (paramètre de conception).' },
    implementation: { etat: 'partiel', code: ['src/sim/fish.ts', 'src/sim/game.ts', 'src/sim/symptoms.ts', 'src/data/meds.ts'], limites: 'Un seul agent par milieu ; ni durée d’incubation ni cycle du parasite ; provenance par boutique non modélisée.' } },
  { id: 'maladie.pourriture_nageoires', nom: 'Pourriture des nageoires (syndrome multifactoriel)', categorie: 'maladie', milieu: ['fresh', 'salt'], ...base,
    cause: 'Stress élevé ET eau dégradée (nitrates ou détritus élevés) ; pas de pathogène désigné.', aggravants: ['Stress', 'Nitrates', 'Détritus'], protecteurs: ['Eau propre', 'Faible stress'],
    signes: 'Nageoires ternes puis effilochées.', transmission: 'Non modélisée.', gravite: 'Évolutive.', diagnostic: 'Par signes ; hypothèse alternative : lésions mécaniques.', traitements: 'Antibactérien, amélioration de l’eau.', prevention: 'Entretien.',
    frequence: { type: 'conception', texte: '0,015 par heure de biologie, seulement sous les conditions ci-dessus.' }, implementation: { etat: 'partiel', code: ['src/sim/fish.ts', 'src/sim/symptoms.ts'], limites: 'Une seule maladie bactérienne ; pas de distinction par agent.' } },
  { id: 'algues.vertes', nom: 'Algues vertes (vitres et sol) et eau verte', categorie: 'algues', milieu: ['fresh', 'salt'], ...base,
    cause: 'Lumière et nutriments (nitrates, phosphates).', aggravants: ['Éclairage long', 'Excès de nutriments'], protecteurs: ['Brouteurs', 'Plantes', 'Nettoyage', 'UV (eau verte)'], signes: 'Film vert, eau verte.', transmission: 'Sans objet.', gravite: 'Faible à modérée.',
    diagnostic: 'Observation, tests de nitrates et phosphates.', traitements: 'Nettoyage des vitres, réduction des nutriments, UV.', prevention: 'Équilibre lumière / nutriments.', frequence: { type: 'ND', texte: 'Conséquence de l’état du bac.' },
    implementation: { etat: 'partiel', code: ['src/sim/step.ts'], limites: 'Deux variables seulement : pas de typologie (cyanobactéries, algues rouges, Bryopsis…).' } },
  { id: 'algues.diatomees', nom: 'Diatomées de démarrage (dépôt brun)', categorie: 'algues', milieu: ['fresh', 'salt'], ...base,
    cause: 'Bac jeune, lumière et nutriments.', aggravants: ['Éclairage long'], protecteurs: ['Maturité du bac', 'Brouteurs'], signes: 'Dépôt brun.', transmission: 'Sans objet.', gravite: 'Aucune ; phénomène normal, non alarmant.',
    diagnostic: 'Observation.', traitements: 'Aucun nécessaire ; nettoyage des vitres.', prevention: 'Aucune nécessaire.', frequence: { type: 'conception', texte: 'Pic vers le jour 10 d’un bac neuf, disparition vers 30 jours (mesuré dans le moteur).' },
    implementation: { etat: 'partiel', code: ['src/sim/step.ts'], limites: 'Pas de silicates, pas de rendu 3D, pas de différence mer / eau douce.' } },
  { id: 'algues.cyanobacteries', nom: 'Cyanobactéries (tapis visqueux sur le sol)', categorie: 'algues', milieu: ['fresh', 'salt'], ...base,
    cause: 'Lumière, détritus accumulés au sol, zones d’eau peu brassée (relations qualitatives, non sourcées).', aggravants: ['Déchets non siphonnés', 'Eau stagnante', 'Éclairage long'], protecteurs: ['Siphonnage', 'Brassage', 'Entretien'],
    signes: 'Voile visqueux sur le sol, message d’information du journal.', transmission: 'Sans objet.', gravite: 'Faible à modérée ; aucune alerte permanente.',
    diagnostic: 'Observation ; pas de diagnostic automatique d’après la couleur.', traitements: 'Siphonnage (−70 % du tapis), réduction des déchets, brassage.', prevention: 'Entretien régulier, brassage.',
    frequence: { type: 'conception', texte: 'Aucun tirage : n’apparaît que si les déchets s’accumulent ; mesuré absent (eau douce) ou < 5 % (mer) dans un bac entretenu sur 6 mois.' },
    implementation: { etat: 'partiel', code: ['src/sim/step.ts', 'src/sim/game.ts'], limites: 'Une seule variable pour tous les tapis ; pas de lien avec les nitrates faibles ni les phosphates ; pas de rendu 3D ; pas de traitement chimique ; dinoflagellés non modélisés.' } },
  { id: 'nuisible.aiptasia', nom: 'Aiptasia (passager clandestin marin)', categorie: 'nuisible', milieu: ['salt'], ...base,
    cause: 'Roche vivante (seul vecteur modélisé).', aggravants: ['Eau riche en nutriments'], protecteurs: ['Eau pauvre (extinction naturelle)', 'Retrait manuel'], signes: 'Petites anémones translucides sur la roche.', transmission: 'Par le support introduit.', gravite: 'Faible puis gêne des coraux au-delà de 30 % de population.',
    diagnostic: 'Observation.', traitements: 'Retrait manuel (−70 %).', prevention: 'Inspection, roche sèche, nutriments bas.', frequence: { type: 'conception', texte: '15 % par roche vivante posée ; jamais garanti.' },
    implementation: { etat: 'partiel', code: ['src/sim/game.ts', 'src/sim/step.ts', 'src/ui/care.ts'], limites: 'Un seul organisme sur 14 listés en mer ; pas de prédateur ; bouton absent du prototype 3D.' } },
  { id: 'nuisible.escargots', nom: 'Escargots de plantes (physes, planorbes — passager clandestin d’eau douce)', categorie: 'nuisible', milieu: ['fresh'], ...base,
    cause: 'Œufs apportés avec une plante (seul vecteur modélisé).', aggravants: ['Détritus au sol', 'Nourriture non mangée'], protecteurs: ['Bac propre (population basse)', 'Retrait manuel'], signes: 'Petits escargots sur les vitres et le décor.', transmission: 'Par la plante introduite.', gravite: 'Aucune en soi : broutent les algues ; un grand nombre signale des déchets en excès.',
    diagnostic: 'Observation.', traitements: 'Retrait manuel (−70 %), réduire les déchets et la nourriture.', prevention: 'Ne pas suralimenter, siphonner.', frequence: { type: 'conception', texte: '12 % par plante achetée ; jamais garanti.' },
    implementation: { etat: 'partiel', code: ['src/sim/game.ts', 'src/sim/step.ts', 'src/proto/entretien.ts', 'src/ui/care.ts'], limites: 'Une seule population pour physes, planorbes et mélanoïdes ; pas d’effet des médicaments sur eux ; leurs déchets ne sont pas modélisés ; planaires, hydres, sangsues non faits.' } },
  { id: 'nuisible.vers_plats', nom: 'Vers plats (planaires récifaux — passager clandestin marin)', categorie: 'nuisible', milieu: ['salt'], ...base,
    cause: 'Roche vivante ou bouture de corail (vecteurs modélisés).', aggravants: ['Eau riche en nutriments'], protecteurs: ['Eau pauvre (extinction naturelle)', 'Retrait manuel', 'Siphon'], signes: 'Petits vers rougeâtres sur la roche et les coraux.', transmission: 'Par le support ou la bouture introduite.', gravite: 'Faible puis gêne des coraux au-delà de 30 % de population.',
    diagnostic: 'Observation.', traitements: 'Aspiration à la pipette (−60 %), siphon (−30 %).', prevention: 'Inspecter les boutures, nutriments bas.', frequence: { type: 'conception', texte: '8 % par roche vivante, 10 % par bouture ; jamais garanti.' },
    implementation: { etat: 'partiel', code: ['src/sim/game.ts', 'src/sim/step.ts', 'src/proto/entretien.ts', 'src/ui/care.ts'], limites: 'Un seul organisme pour toute la famille ; pas de traitement spécifique ni de prédateur ; ne distingue pas les espèces mangeuses d’Acropora ; autres vers et nudibranches non faits.' } },
  { id: 'materiel.panne', nom: 'Panne d’appareil (usure, colmatage)', categorie: 'matériel', milieu: ['fresh', 'salt'], ...base,
    cause: 'Usure cumulée selon la durée de service ; colmatage des filtres.', aggravants: ['Entretien insuffisant'], protecteurs: ['Entretien', 'Pièces de rechange'], signes: 'Alerte dans le journal, appareil en panne.', transmission: 'Sans objet.', gravite: 'Variable (chauffage bloqué = critique).',
    diagnostic: 'Diagnostic à l’atelier.', traitements: 'Réparation, SAV, pièces.', prevention: 'Entretien, remplacement.', frequence: { type: 'conception', texte: 'Fonction de la durée de vie moyenne définie par appareil (paramètre de conception).' },
    implementation: { etat: 'implémenté', code: ['src/sim/step.ts', 'src/sim/service.ts'], limites: 'Pas de panne propre à chaque appareil de la liste du référentiel.' } },
  { id: 'evenement.coupure', nom: 'Coupure de courant', categorie: 'événement', milieu: ['fresh', 'salt'], ...base,
    cause: 'Événement extérieur aléatoire.', aggravants: ['Absence', 'Canicule'], protecteurs: ['Aucun (pas d’onduleur dans le jeu)'], signes: 'Journal : appareils à l’arrêt puis retour.', transmission: 'Sans objet.', gravite: 'Variable selon la durée.',
    diagnostic: 'Journal.', traitements: 'Attendre le retour du courant ; surveiller.', prevention: 'Aucune possible dans le jeu.', frequence: { type: 'conception', texte: 'En moyenne une par mois réel, 15 min à ≈ 3 h (paramètre de conception).' },
    implementation: { etat: 'implémenté', code: ['src/sim/step.ts'], limites: 'Pas d’onduleur.' } },
  { id: 'evenement.canicule', nom: 'Canicule', categorie: 'événement', milieu: ['fresh', 'salt'], ...base,
    cause: 'Événement extérieur déterminé par la date.', aggravants: ['Absence de ventilation ou de refroidisseur'], protecteurs: ['Brassage', 'Éclairage court', 'Refroidisseur'], signes: 'Message du journal, température d’eau plus haute.', transmission: 'Sans objet.', gravite: 'Faible sur 2 à 5 jours (mesuré, bacs sans coraux).',
    diagnostic: 'Thermomètre.', traitements: 'Ventilation, éclairage plus court.', prevention: 'Prévenu par le mode vacances.', frequence: { type: 'conception', texte: '35 % des étés, 4 à 9 jours, +5 °C de pièce (paramètre de conception).' },
    implementation: { etat: 'implémenté', code: ['src/sim/game.ts', 'src/sim/step.ts', 'src/sim/vacation.ts'], limites: 'Effet sur les coraux et bacs avec refroidisseur non testé.' } },
  { id: 'evenement.froid', nom: 'Vague de froid', categorie: 'événement', milieu: ['fresh', 'salt'], ...base,
    cause: 'Événement extérieur déterminé par la date (même principe que la canicule).', aggravants: ['Chauffage sous-dimensionné ou mal réglé', 'Coupure de courant simultanée'], protecteurs: ['Chauffage adapté au volume', 'Bac isolé'], signes: 'Message du journal, température d’eau plus basse.', transmission: 'Sans objet.', gravite: 'Faible à modérée selon l’espèce et le chauffage (non mesuré).',
    diagnostic: 'Thermomètre.', traitements: 'Vérifier la consigne et la puissance du chauffage.', prevention: 'Prévenu par le mode vacances.', frequence: { type: 'conception', texte: '25 % des hivers, 3 à 7 jours, −5 °C de pièce (paramètre de conception).' },
    implementation: { etat: 'implémenté', code: ['src/sim/game.ts', 'src/sim/step.ts', 'src/sim/vacation.ts'], limites: 'Effet sur les poissons tropicaux avec chauffage défaillant non mesuré.' } },
  { id: 'medicament.invertebres', nom: 'Toxicité des traitements pour les invertébrés', categorie: 'élevage', milieu: ['fresh', 'salt'], ...base,
    cause: 'Dosage d’un traitement dans un bac abritant des invertébrés.', aggravants: ['Dose élevée', 'Antiparasitaire'], protecteurs: ['Bac de soin'], signes: 'Mortalité des invertébrés.', transmission: 'Sans objet.', gravite: 'Élevée avec l’antiparasitaire ; plus faible avec l’antibactérien à dose simple.',
    diagnostic: 'Cause de mort affichée.', traitements: 'Changement d’eau pour diluer.', prevention: 'Avertissement avant dosage ; bac de soin.', frequence: { type: 'ND', texte: 'Conséquence d’un geste du joueur.' },
    implementation: { etat: 'partiel', code: ['src/data/meds.ts', 'src/sim/fish.ts', 'src/sim/game.ts'], limites: 'Toxicité par groupe d’invertébrés et autres produits (cuivre, sel…) non modélisés ; recherches en attente.' } },
];
export const incidentById = (id: string) => INCIDENTS.find((i) => i.id === id);
