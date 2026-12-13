import type { WaterType } from '../core/types';

export type EqKind = 'filter' | 'heater' | 'chiller' | 'pump' | 'light' | 'skimmer' | 'ato' | 'feeder' | 'co2' | 'uv' | 'probe' | 'ro' | 'lid' | 'air';
export interface EqDef {
  id: string; kind: EqKind; fr: string; water: WaterType | 'both'; lvl: number; price: number;
  w: number; h: number; d: number;                  // dimensions cm
  watts: number;                                    // consommation
  place: 'wall' | 'floor' | 'rim' | 'cabinet' | 'top' | 'none';
  vmin: number; vmax: number;                       // volume recommandé (L)
  flow?: number;                                    // L/h
  media?: { L: number; sa: number; label: string }; // filtres
  heat?: number;                                    // W thermiques (chauffage) / retiré (refroidisseur)
  smart?: boolean; // éclairage haut de gamme : spectre programmable (couleur selon l'heure) et rampes d'aube/crépuscule
  par?: number; spectrum?: 'fresh' | 'marine' | 'plant'; len?: number; // éclairage
  sump?: number;                                    // volume d'eau ajouté (L)
  cap?: number;                                     // capacité consommable (g, L)
  skim?: number;                                    // L/h traités
  air?: number;                                     // débit d'air du bulleur (L/h)
  mtbf: number;                                     // heures de fonctionnement moyennes avant panne probable (paramètre de conception) ; ignoré si `wearless`
  /** Pièce passive sans usure ni panne simulées (vitre, par exemple). Remplace l'ancienne durée de vie « infinie » de 1 milliard d'heures. */
  wearless?: boolean;
  desc: string;
}
export const EQUIPMENT: EqDef[] = [
  // Filtres
  { id: 'sponge', kind: 'filter', fr: 'Filtre à mousse (air)', water: 'both', lvl: 1, price: 24, w: 10, h: 24, d: 10, watts: 4, place: 'floor', vmin: 10, vmax: 160, flow: 280,
    media: { L: 2.5, sa: 1.0, label: 'Mousse' }, mtbf: 20000, desc: 'Petit filtre biologique à mousse. Idéal pour un bac de quarantaine ou en appoint.' },
  { id: 'canister700', kind: 'filter', fr: 'Filtre externe 700 L/h', water: 'both', lvl: 1, price: 140, w: 24, h: 40, d: 24, watts: 14, place: 'cabinet', vmin: 60, vmax: 250, flow: 700,
    media: { L: 8, sa: 0.6, label: 'Anneaux céramiques + mousse' }, mtbf: 15000, desc: 'Filtre externe classique placé dans le meuble, avec tuyaux d’aspiration et de refoulement visibles dans le bac.' },
  { id: 'canister2000', kind: 'filter', fr: 'Filtre externe 2000 L/h', water: 'both', lvl: 1, price: 420, w: 30, h: 52, d: 30, watts: 45, place: 'cabinet', vmin: 250, vmax: 700, flow: 2000,
    media: { L: 24, sa: 0.65, label: 'Céramiques haute surface' }, mtbf: 15000, desc: 'Filtre externe performant pour bacs moyens. Plusieurs peuvent travailler ensemble.' },
  { id: 'canister4000', kind: 'filter', fr: 'Filtre externe pro 4000 L/h', water: 'both', lvl: 2, price: 980, w: 38, h: 66, d: 38, watts: 120, place: 'cabinet', vmin: 600, vmax: 1800, flow: 4000,
    media: { L: 50, sa: 0.7, label: 'Biomédia K1 + mousses' }, mtbf: 18000, desc: 'Gros filtre externe adapté à 1000 L : forte surface bactérienne et débit élevé.' },
  { id: 'sump', kind: 'filter', fr: 'Décantation 150 L + pompe de remontée', water: 'both', lvl: 2, price: 890, w: 90, h: 45, d: 40, watts: 75, place: 'cabinet', vmin: 300, vmax: 1800, flow: 3200, sump: 120,
    media: { L: 40, sa: 0.55, label: 'Compartiments média + brosses' }, mtbf: 20000, desc: 'Bac technique sous le meuble : ajoute du volume d’eau, héberge médias, écumeur et chauffage. Standard de l’eau de mer.' },
  // Chauffage
  { id: 'heater100', kind: 'heater', fr: 'Chauffage 100 W', water: 'both', lvl: 1, price: 22, w: 3, h: 28, d: 3, watts: 100, place: 'wall', vmin: 20, vmax: 120, heat: 100, mtbf: 9000, desc: 'Pour bacs de quarantaine et petits volumes.' },
  { id: 'heater300', kind: 'heater', fr: 'Chauffage 300 W', water: 'both', lvl: 1, price: 54, w: 4, h: 40, d: 4, watts: 300, place: 'wall', vmin: 120, vmax: 400, heat: 300, mtbf: 9000, desc: 'Chauffage thermostaté pour bacs de taille moyenne.' },
  { id: 'heater500', kind: 'heater', fr: 'Chauffage 500 W', water: 'both', lvl: 1, price: 96, w: 5, h: 50, d: 5, watts: 500, place: 'wall', vmin: 250, vmax: 900, heat: 500, mtbf: 9000, desc: 'Chauffage puissant ; utilisez-en deux pour 1000 L afin de limiter le risque en cas de panne.' },
  { id: 'chiller', kind: 'chiller', fr: 'Groupe froid 1/4 CV', water: 'both', lvl: 2, price: 690, w: 40, h: 40, d: 32, watts: 180, place: 'cabinet', vmin: 150, vmax: 1200, heat: 550, mtbf: 20000, flow: 1500, desc: 'Refroidit l’eau en été ou sous de fortes lampes. Placé dans le meuble, raccordé au filtre.' },
  // Pompes de brassage
  { id: 'pump2000', kind: 'pump', fr: 'Pompe de brassage 2 000 L/h', water: 'both', lvl: 1, price: 48, w: 8, h: 8, d: 10, watts: 5, place: 'wall', vmin: 60, vmax: 350, flow: 2000, mtbf: 30000, desc: 'Petite pompe de circulation orientable avec ventouse.' },
  { id: 'pump6000', kind: 'pump', fr: 'Pompe de brassage 6 000 L/h', water: 'both', lvl: 1, price: 150, w: 12, h: 12, d: 14, watts: 22, place: 'wall', vmin: 250, vmax: 1200, flow: 6000, mtbf: 30000, desc: 'Pompe de circulation. Orientation et position déterminent les zones de courant et de stagnation.' },
  { id: 'wave12000', kind: 'pump', fr: 'Pompe vague 12 000 L/h', water: 'both', lvl: 3, price: 390, w: 16, h: 16, d: 14, watts: 40, place: 'wall', vmin: 600, vmax: 2500, flow: 12000, mtbf: 30000, desc: 'Brassage intense pour récifs et poissons de courant.' },
  // Bulleurs (pompe à air + diffuseur) : agitent la surface et dégazent ; ne font pas de courant utile
  { id: 'air100', kind: 'air', fr: 'Bulleur simple (pompe à air + pierre) 100 L/h', water: 'both', lvl: 1, price: 16, w: 4, h: 4, d: 4, watts: 3, place: 'floor', vmin: 10, vmax: 150, air: 100, mtbf: 15000, desc: 'Pompe à air silencieuse et pierre poreuse : un filet de bulles qui agite la surface et ravive l’eau. Utile en quarantaine, avec des médicaments ou par forte chaleur.' },
  { id: 'air300', kind: 'air', fr: 'Bulleur double 300 L/h', water: 'both', lvl: 1, price: 34, w: 5, h: 4, d: 5, watts: 6, place: 'floor', vmin: 80, vmax: 400, air: 300, mtbf: 15000, desc: 'Deux sorties d’air : un rideau de bulles plus dense pour les bacs moyens.' },
  { id: 'airbar', kind: 'air', fr: 'Rampe à bulles 60 cm, 600 L/h', water: 'both', lvl: 2, price: 62, w: 60, h: 2, d: 2, watts: 10, place: 'floor', vmin: 200, vmax: 900, air: 600, mtbf: 15000, desc: 'Barre diffuseuse le long de la vitre arrière : un rideau de fines bulles. Attention : un fort bullage fait dégazer le CO₂ d’un bac planté.' },
  // Éclairage
  { id: 'led_fresh100', kind: 'light', fr: 'Rampe LED eau douce 100 cm', water: 'fresh', lvl: 1, price: 150, w: 100, h: 4, d: 8, watts: 70, place: 'top', vmin: 60, vmax: 5000, par: 55, spectrum: 'fresh', len: 100, mtbf: 30000, desc: 'Rampe LED blanche chaude. Éclairage modéré pour plantes d’ombre et de mi-lumière.' },
  { id: 'led_plant100', kind: 'light', fr: 'Rampe LED plantes 100 cm', water: 'fresh', lvl: 2, price: 260, w: 100, h: 4, d: 8, watts: 110, place: 'top', vmin: 60, vmax: 5000, par: 105, spectrum: 'plant', len: 100, mtbf: 30000, desc: 'Spectre croissance pour plantes exigeantes (avec CO₂). Intensité forte, risque d’algues si les nutriments sont déséquilibrés.' },
  { id: 'led_smart100', kind: 'light', fr: 'Rampe LED haut de gamme 100 cm — spectre horaire', water: 'fresh', lvl: 3, price: 640, w: 100, h: 4, d: 8, watts: 95, place: 'top', vmin: 60, vmax: 5000, par: 100, spectrum: 'plant', smart: true, len: 100, mtbf: 40000, desc: 'Éclairage programmable : la couleur suit l’heure (aube ambrée, midi blanc froid, couchant orangé, nuit bleu lune) et l’intensité monte et descend en douceur. Même puissance qu’une rampe plantes ; le gain est le confort visuel et un rythme jour/nuit progressif.' },
  { id: 'led_smart_marine100', kind: 'light', fr: 'Rampe LED marine haut de gamme 100 cm — spectre horaire', water: 'salt', lvl: 3, price: 790, w: 100, h: 4, d: 8, watts: 130, place: 'top', vmin: 60, vmax: 5000, par: 90, spectrum: 'marine', smart: true, len: 100, mtbf: 40000, desc: 'Rampe récif programmable : bleus profonds à l’aube et au couchant, blanc-bleu à midi, clair de lune la nuit, avec montée et descente progressives.' },
  { id: 'led_marine100', kind: 'light', fr: 'Rampe LED marine 100 cm', water: 'salt', lvl: 1, price: 290, w: 100, h: 4, d: 8, watts: 120, place: 'top', vmin: 60, vmax: 5000, par: 90, spectrum: 'marine', len: 100, mtbf: 30000, desc: 'Rampe bleu/blanc pour récifs. Forte intensité, spectre favorable aux macro-algues.' },
  // Écumeur, osmolateur, distributeur, CO2, UV, sondes, osmoseur
  { id: 'skimmer', kind: 'skimmer', fr: 'Écumeur interne', water: 'salt', lvl: 1, price: 320, w: 24, h: 52, d: 24, watts: 28, place: 'cabinet', vmin: 400, vmax: 1500, skim: 1500, mtbf: 15000, desc: 'Extrait les matières organiques dissoutes avant leur minéralisation et oxygène l’eau. Indispensable en eau de mer fortement peuplée.' },
  { id: 'ato', kind: 'ato', fr: 'Osmolateur + réserve 20 L', water: 'both', lvl: 1, price: 160, w: 12, h: 20, d: 12, watts: 3, place: 'rim', vmin: 20, vmax: 5000, cap: 20, mtbf: 20000, desc: 'Compense l’évaporation avec de l’eau pure dès que le niveau baisse. Garde la salinité stable ; réserve à remplir.' },
  { id: 'ato60', kind: 'ato', fr: 'Osmolateur + grande réserve 60 L', water: 'both', lvl: 2, price: 340, w: 12, h: 20, d: 12, watts: 4, place: 'rim', vmin: 20, vmax: 5000, cap: 60, mtbf: 24000, desc: 'Version à grande réserve (3 fois plus d’autonomie, pour les grands bacs ou les absences longues). Compense l’évaporation avec de l’eau pure dès que le niveau baisse. Garde la salinité stable ; réserve à remplir.' },
  { id: 'feeder', kind: 'feeder', fr: 'Distributeur automatique', water: 'both', lvl: 1, price: 58, w: 12, h: 14, d: 10, watts: 1, place: 'rim', vmin: 20, vmax: 5000, cap: 60, mtbf: 20000, desc: 'Distribue une ration à heures fixes. Programmable ; sa réserve est limitée.' },
  { id: 'co2', kind: 'co2', fr: 'Kit injection CO₂', water: 'fresh', lvl: 2, price: 190, w: 8, h: 8, d: 8, watts: 4, place: 'wall', vmin: 30, vmax: 1500, cap: 500, mtbf: 20000, desc: 'Bouteille, détendeur, électrovanne et diffuseur : ajoute du CO₂ pendant la photopériode. Attention au surdosage qui asphyxie les poissons.' },
  { id: 'lid_glass', kind: 'lid', fr: 'Couvercle vitré sur mesure', water: 'both', lvl: 1, price: 45, w: 100, h: 1, d: 40, watts: 0, place: 'top', vmin: 10, vmax: 5000, mtbf: 0, wearless: true, desc: 'Vitres de couverture avec découpes pour les câbles et le tuyau de nourrissage. Empêche les poissons sauteurs de quitter le bac (réduit fortement le risque, ne l’annule pas) et limite l’évaporation.' },
  { id: 'uv', kind: 'uv', fr: 'Stérilisateur UV 36 W', water: 'both', lvl: 2, price: 185, w: 14, h: 52, d: 14, watts: 36, place: 'cabinet', vmin: 200, vmax: 1500, flow: 1200, mtbf: 8000, desc: 'Détruit algues en suspension et pathogènes dans l’eau qui le traverse. Lampe à remplacer régulièrement.' },
  { id: 'probe_ph', kind: 'probe', fr: 'Sonde pH', water: 'both', lvl: 2, price: 120, w: 3, h: 16, d: 3, watts: 1, place: 'wall', vmin: 20, vmax: 5000, mtbf: 8000, desc: 'Affiche le pH en continu (étalonnage à refaire de temps en temps).' },
  { id: 'probe_o2', kind: 'probe', fr: 'Sonde oxygène dissous', water: 'both', lvl: 3, price: 260, w: 3, h: 16, d: 3, watts: 1, place: 'wall', vmin: 20, vmax: 5000, mtbf: 8000, desc: 'Mesure l’oxygène dissous en continu.' },
  { id: 'probe_sal', kind: 'probe', fr: 'Sonde de salinité', water: 'salt', lvl: 1, price: 110, w: 3, h: 16, d: 3, watts: 1, place: 'wall', vmin: 20, vmax: 5000, mtbf: 8000, desc: 'Affiche la salinité en continu.' },
  { id: 'ro', kind: 'ro', fr: 'Osmoseur 4 étages', water: 'both', lvl: 1, price: 140, w: 30, h: 40, d: 12, watts: 0, place: 'cabinet', vmin: 20, vmax: 5000, mtbf: 0, wearless: true, desc: 'Produit de l’eau pure : permet de couper l’eau du robinet pour obtenir des eaux très douces, et d’alimenter l’osmolateur sans sels.' },
];
export const eqById = (id: string) => EQUIPMENT.find((e) => e.id === id)!;

export interface FoodDef { id: string; fr: string; per: number; price: number; pkg: number; kind: string; mass: number; sink: number; float: number; size: number; herb: number;
  /** Valeur nutritive RELATIVE (coefficient multiplicatif sur la masse ingérée, 1 = aliment de référence) ; ce n'est pas une fraction entre 0 et 1. Paramètre de conception, non sourcé. */
  nut: number; desc: string }
// per = masse d'une particule (mg) ; sink cm/s ; float = temps de flottaison s ; size mm
export const FOODS: FoodDef[] = [
  { id: 'flakes', fr: 'Flocons', per: 1, price: 6, pkg: 100, kind: 'flakes', mass: 1, sink: 0.7, float: 8, size: 4, herb: 0.4, nut: 0.95, desc: 'Flocons multi-usages : flottent quelques secondes puis coulent doucement.' },
  { id: 'micro', fr: 'Micro-granulés', per: 0.8, price: 9, pkg: 100, kind: 'micro', mass: 0.8, sink: 1.4, float: 2, size: 1.5, herb: 0.3, nut: 1.0, desc: 'Petits granulés pour poissons à petite bouche.' },
  { id: 'pellets', fr: 'Granulés', per: 120, price: 15, pkg: 300, kind: 'pellets', mass: 120, sink: 2.0, float: 1, size: 8, herb: 0.2, nut: 1.05, desc: 'Gros granulés carnés pour poissons de taille moyenne à grande.' },
  { id: 'frozen', fr: 'Mysis & artémias surgelés', per: 60, price: 7, pkg: 100, kind: 'frozen', mass: 60, sink: 1.6, float: 1, size: 6, herb: 0, nut: 1.15, desc: 'Proies surgelées riches en protéines. Les carnivores en raffolent.' },
  { id: 'wafer', fr: 'Pastilles végétales', per: 600, price: 8, pkg: 150, kind: 'wafer', mass: 600, sink: 3.0, float: 0, size: 18, herb: 1, nut: 1.0, desc: 'Pastilles qui coulent au fond, pour poissons de fond et brouteurs.' },
  { id: 'nori', fr: 'Algues séchées (nori)', per: 700, price: 10, pkg: 50, kind: 'nori', mass: 700, sink: 0.5, float: 12, size: 30, herb: 1, nut: 0.9, desc: 'Feuilles d’algues pour chirurgiens et herbivores marins.' },
];
export const foodById = (id: string) => FOODS.find((f) => f.id === id)!;

export interface ConsDef { id: string; fr: string; price: number; qty: number; unit: string; group: 'eau' | 'bio' | 'soin' | 'test' | 'engrais'; water?: WaterType | 'both'; lvl: number; desc: string }
export const CONSUMABLES: ConsDef[] = [
  { id: 'silicone', fr: 'Silicone aquarium', price: 9, qty: 1, unit: 'cartouche', group: 'eau', lvl: 1, desc: 'Silicone neutre spécial aquarium pour reprendre un joint qui fuit. Le bac doit être vidé sous le joint, et le silicone sèche avant la remise en eau.' },
  { id: 'conditioner', fr: 'Conditionneur d’eau', price: 7, qty: 20, unit: 'doses', group: 'eau', lvl: 1, desc: 'Neutralise le chlore et les chloramines du robinet. Une dose par 100 L neuve.' },
  { id: 'bact', fr: 'Bactéries de démarrage', price: 14, qty: 4, unit: 'flacons', group: 'bio', lvl: 1, desc: 'Culture de bactéries nitrifiantes vivantes pour accélérer le cycle de l’azote (1 flacon par 250 L).' },
  { id: 'nh4', fr: 'Source d’ammoniaque (chlorure d’ammonium)', price: 9, qty: 10, unit: 'doses', group: 'bio', lvl: 1, desc: 'Permet de cycler un bac sans poisson. Une dose = 250 mg d’azote ammoniacal (+0,25 mg/L dans 1 000 L).' },
  { id: 'salt', fr: 'Sel marin récifal', price: 22, qty: 5, unit: 'kg', group: 'eau', water: 'salt', lvl: 1, desc: 'Mélange de sels pour eau de mer. ≈ 33 g par litre pour 35 ‰.' },
  { id: 'khup', fr: 'Bicarbonate (KH+)', price: 8, qty: 20, unit: 'doses', group: 'eau', lvl: 1, desc: 'Augmente l’alcalinité (+1 dKH par 100 L et par dose environ).' },
  { id: 'ghup', fr: 'Minéraux (GH+)', price: 9, qty: 20, unit: 'doses', group: 'eau', water: 'fresh', lvl: 1, desc: 'Ajoute calcium et magnésium en eau douce.' },
  { id: 'phdown', fr: 'Acide (pH−)', price: 8, qty: 20, unit: 'doses', group: 'eau', lvl: 1, desc: 'Abaisse l’alcalinité et le pH — à doser très lentement.' },
  { id: 'caup', fr: 'Supplément calcium', price: 14, qty: 20, unit: 'doses', group: 'eau', water: 'salt', lvl: 1, desc: 'Complète le calcium de l’eau de mer.' },
  { id: 'fert', fr: 'Engrais liquide', price: 11, qty: 20, unit: 'doses', group: 'engrais', water: 'fresh', lvl: 1, desc: 'Nitrates, phosphates et oligo-éléments pour plantes affamées.' },
  { id: 'med_ich', fr: 'Traitement anti-parasitaire', price: 16, qty: 5, unit: 'doses', group: 'soin', lvl: 1, desc: 'Contre les points blancs (Ichthyophthirius / Cryptocaryon). Ralentit aussi les bactéries : à utiliser en bac de soin.' },
  { id: 'med_bact', fr: 'Traitement antibactérien', price: 18, qty: 5, unit: 'doses', group: 'soin', lvl: 1, desc: 'Contre les infections bactériennes (pourriture des nageoires).' },
  { id: 'shells', fr: 'Coquilles vides', price: 6, qty: 6, unit: 'coquilles', group: 'bio', water: 'salt', lvl: 2, desc: 'Coquilles de gastéropodes vides, de rechange pour les bernard-l’ermite. Une au moins par bernard-l’ermite.' },
  { id: 'rg_ph', fr: 'Réactifs pH', price: 7, qty: 30, unit: 'tests', group: 'test', lvl: 1, desc: 'Tests de pH.' },
  { id: 'rg_nh', fr: 'Réactifs ammoniaque', price: 9, qty: 30, unit: 'tests', group: 'test', lvl: 1, desc: 'Tests NH₃/NH₄⁺.' },
  { id: 'rg_no2', fr: 'Réactifs nitrites', price: 9, qty: 30, unit: 'tests', group: 'test', lvl: 1, desc: 'Tests NO₂⁻.' },
  { id: 'rg_no3', fr: 'Réactifs nitrates', price: 9, qty: 30, unit: 'tests', group: 'test', lvl: 1, desc: 'Tests NO₃⁻.' },
  { id: 'rg_gh', fr: 'Réactifs GH', price: 7, qty: 30, unit: 'tests', group: 'test', lvl: 1, desc: 'Dureté totale.' },
  { id: 'rg_kh', fr: 'Réactifs KH', price: 7, qty: 30, unit: 'tests', group: 'test', lvl: 1, desc: 'Alcalinité carbonatée.' },
  { id: 'rg_po4', fr: 'Réactifs phosphates', price: 12, qty: 20, unit: 'tests', group: 'test', lvl: 2, desc: 'Tests PO₄³⁻.' },
  { id: 'rg_ca', fr: 'Réactifs calcium', price: 14, qty: 20, unit: 'tests', group: 'test', water: 'salt', lvl: 1, desc: 'Tests Ca²⁺.' },
  { id: 'rg_mg', fr: 'Réactifs magnésium', price: 14, qty: 20, unit: 'tests', group: 'test', water: 'salt', lvl: 1, desc: 'Tests Mg²⁺.' },
  { id: 'rg_sal', fr: 'Réfractomètre (étalonné)', price: 38, qty: 1, unit: 'unité', group: 'test', water: 'salt', lvl: 1, desc: 'Mesure de la salinité (usage illimité).' },
  { id: 'rg_o2', fr: 'Réactifs oxygène', price: 12, qty: 20, unit: 'tests', group: 'test', lvl: 2, desc: 'Tests O₂ dissous.' },
];
export const consById = (id: string) => CONSUMABLES.find((c) => c.id === id)!;

export interface TankModel { id: string; fr: string; l: number; h: number; d: number; glass: number; price: number; lvl: number; cabinet: boolean; desc: string }
export const TANK_MODELS: TankModel[] = [
  { id: 'std40', fr: 'Quarantaine 40 L', l: 50, h: 30, d: 30, glass: 5, price: 70, lvl: 1, cabinet: false, desc: 'Petit bac de soin / quarantaine.' },
  { id: 'std120', fr: 'Standard 120 L', l: 80, h: 45, d: 40, glass: 6, price: 190, lvl: 1, cabinet: true, desc: 'Bac familial.' },
  { id: 'std250', fr: 'Standard 250 L', l: 120, h: 55, d: 50, glass: 8, price: 520, lvl: 2, cabinet: true, desc: 'Bac communautaire.' },
  { id: 'std500', fr: 'Standard 500 L', l: 150, h: 65, d: 60, glass: 10, price: 1250, lvl: 3, cabinet: true, desc: 'Grand bac.' },
  { id: 'std1000', fr: 'Standard 1000 L', l: 160, h: 85, d: 75, glass: 12, price: 3200, lvl: 4, cabinet: true, desc: 'Un second grand bac.' },
];
