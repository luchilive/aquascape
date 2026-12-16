// Coraux : 8 groupes du catalogue, une espèce représentative chacun.
// ⚠ TOUTES les valeurs ci-dessous sont des PARAMÈTRES DE CONCEPTION. Elles reprennent des repères d'aquariophilie couramment cités (température,
// salinité, KH, calcium, magnésium) arrondis, SANS source vérifiée ici, et des ordres de grandeur inventés pour la lumière du jeu (unités de lampe),
// le courant, la croissance et le squelette. Elles servent à faire un jeu cohérent, pas à prédire un vrai récif. La recherche des tolérances réelles
// par groupe est prévue (voir docs/CONTRAT_INVERTEBRES_CORAUX.md §8) ; tant qu'elle n'est pas faite, ne rien présenter comme scientifique.
export type CoralGroup = 'soft' | 'xenia' | 'zoanthid' | 'euphyllia' | 'goniopora' | 'montipora' | 'acropora' | 'tubastraea';
export type Range = [number, number];
export interface CoralDef {
  id: string; group: CoralGroup; fr: string; latin: string; lvl: number; price: number;
  adultCm: number; startCm: number;          // envergure de la colonie adulte / de la bouture
  photo: number;                              // part de l'énergie venant de la lumière (photosymbiose) ; le reste vient de la nourriture en suspension
  light: Range;                               // éclairement au corail, en unités de lampe du jeu (une rampe marine = 90 en surface, atténuée par la profondeur) : en dessous, famine ; au-dessus, photoinhibition
  flow: Range;                                // courant local, dans l'échelle du champ de courant du moteur (src/sim/flow.ts : quelques cm/s, < 2 = eau stagnante), pas en cm/s mesurés
  temp: Range; sal: Range; alk: Range; ca: Range; mg: Range;
  no3max: number; po4max: number;             // au-delà : stress (mg/L ; no3 en N, po4 en PO4)
  growth: number;                             // fraction de la taille adulte gagnée par jour dans les meilleures conditions
  skeletonG: number;                          // g de CaCO3 déposés pour une colonie adulte (0 = négligeable)
  hard: number;                               // robustesse générale 0.7 (délicat) … 1.3 (rustique) : élargit les plages de tolérance et ralentit la perte de tissu
  heat: number;                               // sensibilité au blanchiment thermique 0..1
  nature: 'paramètre de conception';
}
const base = { temp: [24, 27] as Range, sal: [33, 36] as Range, alk: [7, 11] as Range, ca: [380, 450] as Range, mg: [1250, 1400] as Range, nature: 'paramètre de conception' as const };
export const CORALS: CoralDef[] = [
  { id: 'sarcophyton', group: 'soft', fr: 'Corail cuir', latin: 'Sarcophyton sp.', lvl: 2, price: 28, adultCm: 18, startCm: 4, photo: 0.85, light: [22, 120], flow: [1.5, 8], ...base, no3max: 1.5, po4max: 0.2, growth: 0.012, skeletonG: 0.5, hard: 1.25, heat: 0.5 },
  { id: 'xenia', group: 'xenia', fr: 'Xénia pulsante', latin: 'Xenia sp.', lvl: 2, price: 22, adultCm: 14, startCm: 3, photo: 0.9, light: [20, 110], flow: [1, 7], ...base, no3max: 2, po4max: 0.25, growth: 0.03, skeletonG: 0.2, hard: 1.15, heat: 0.45 },
  { id: 'zoanthus', group: 'zoanthid', fr: 'Zoanthaire', latin: 'Zoanthus sp.', lvl: 1, price: 18, adultCm: 10, startCm: 2.5, photo: 0.8, light: [20, 140], flow: [1, 7], ...base, no3max: 3, po4max: 0.3, growth: 0.015, skeletonG: 0.2, hard: 1.3, heat: 0.4 },
  { id: 'euphyllia', group: 'euphyllia', fr: 'Euphyllie', latin: 'Euphyllia sp.', lvl: 3, price: 65, adultCm: 20, startCm: 5, photo: 0.8, light: [35, 130], flow: [1.5, 7], ...base, no3max: 1.2, po4max: 0.12, growth: 0.007, skeletonG: 25, hard: 1.0, heat: 0.6 },
  { id: 'goniopora', group: 'goniopora', fr: 'Goniopore', latin: 'Goniopora sp.', lvl: 4, price: 55, adultCm: 14, startCm: 4, photo: 0.7, light: [35, 120], flow: [1.5, 6], ...base, no3max: 0.8, po4max: 0.08, growth: 0.006, skeletonG: 10, hard: 0.75, heat: 0.7 },
  { id: 'montipora', group: 'montipora', fr: 'Montipora', latin: 'Montipora sp.', lvl: 3, price: 40, adultCm: 22, startCm: 5, photo: 0.9, light: [50, 170], flow: [3, 10], ...base, no3max: 0.8, po4max: 0.06, growth: 0.012, skeletonG: 40, hard: 0.9, heat: 0.65 },
  { id: 'acropora', group: 'acropora', fr: 'Acropora', latin: 'Acropora sp.', lvl: 5, price: 80, adultCm: 28, startCm: 5, photo: 0.95, light: [70, 220], flow: [4, 12], ...base, no3max: 0.5, po4max: 0.04, growth: 0.014, skeletonG: 60, hard: 0.7, heat: 0.85 },
  { id: 'tubastraea', group: 'tubastraea', fr: 'Tubastrée (corail soleil)', latin: 'Tubastraea sp.', lvl: 4, price: 50, adultCm: 12, startCm: 3, photo: 0, light: [0, 40], flow: [2, 9], ...base, no3max: 3, po4max: 0.3, growth: 0.006, skeletonG: 12, hard: 1.0, heat: 0.15 },
  // Pack E, lot E4 : 5 coraux de Codex. Mêmes réserves que ci-dessus : TOUT est paramètre de conception (réglages repris du groupe le plus proche, pas de tolérance sourcée par espèce) ; emprises = celles des modèles (stades jeune / dense).
  { id: 'cat_discosoma', group: 'zoanthid', fr: 'Discosome (corail champignon)', latin: 'Discosoma nummiforme', lvl: 1, price: 20, adultCm: 4.5, startCm: 1.2, photo: 0.6, light: [10, 90], flow: [0.8, 5], ...base, no3max: 3, po4max: 0.3, growth: 0.015, skeletonG: 0, hard: 1.3, heat: 0.4 },
  { id: 'cat_ricordea_yuma', group: 'zoanthid', fr: 'Ricordée', latin: 'Ricordea yuma', lvl: 2, price: 45, adultCm: 12, startCm: 3.6, photo: 0.7, light: [12, 100], flow: [0.8, 5], ...base, no3max: 2, po4max: 0.2, growth: 0.012, skeletonG: 0, hard: 1.1, heat: 0.5 },
  { id: 'cat_clavularia_viridis', group: 'xenia', fr: 'Clavulaire verte', latin: 'Clavularia viridis', lvl: 2, price: 24, adultCm: 10.6, startCm: 5.8, photo: 0.85, light: [20, 110], flow: [1.5, 7], ...base, no3max: 2, po4max: 0.25, growth: 0.02, skeletonG: 0.2, hard: 1.2, heat: 0.45 },
  { id: 'cat_caulastrea_furcata', group: 'euphyllia', fr: 'Caulastrée (corail trompette)', latin: 'Caulastraea furcata', lvl: 2, price: 55, adultCm: 9.5, startCm: 4.2, photo: 0.8, light: [30, 120], flow: [1, 6], ...base, no3max: 1.5, po4max: 0.15, growth: 0.008, skeletonG: 12, hard: 1.1, heat: 0.55 },
  { id: 'cat_seriatopora_hystrix', group: 'acropora', fr: 'Seriatopora (corail à épines)', latin: 'Seriatopora hystrix', lvl: 4, price: 60, adultCm: 32, startCm: 9.8, photo: 0.95, light: [60, 200], flow: [3, 10], ...base, no3max: 0.6, po4max: 0.05, growth: 0.012, skeletonG: 40, hard: 0.8, heat: 0.8 },
];
export const coralById = (id: string) => CORALS.find((c) => c.id === id)!;
/** Interrupteur de la boutique : tant qu'aucun modèle 3D de corail n'existe, ReefLand ne les vend pas (le joueur ne verrait rien). Les tests l'activent. */
export const CORAL_FLAGS: { shop: boolean; modeled: string[] | null } = { shop: false, modeled: null };   // `modeled` : seuls ces coraux ont un modèle 3D validé et sont vendus ; null = tous (tests)
