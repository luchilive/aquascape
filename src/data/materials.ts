import type { WaterType } from '../core/types';

export interface SubstrateDef {
  id: string; fr: string; water: WaterType | 'both'; price: number; // €/L
  lvl: number; sa: number;            // surface bactérienne m²/L
  grain: string[]; // couleurs de rendu
  buffer: number;                     // 0 inerte … 1 fort tampon acide (sol technique)
  dissolve: number;                   // dissolution carbonatée (mg CaCO3/h par L à pH 7)
  nh4: number;                        // relargage d'ammonium initial (mg N/L de substrat)
  po4: number; tannin: number;
  desc: string;
}
export const SUBSTRATES: SubstrateDef[] = [
  { id: 'quartz', fr: 'Sable de quartz', water: 'both', price: 1.1, lvl: 1, sa: 0.12, grain: ['#d8c9a0', '#c4b283', '#e6dab8'], buffer: 0, dissolve: 0, nh4: 0, po4: 0, tannin: 0,
    desc: 'Sable siliceux inerte : ne modifie ni le pH ni la dureté. Doux pour les poissons de fond, sol neutre idéal pour débuter.' },
  { id: 'gravel', fr: 'Gravier roulé', water: 'both', price: 0.9, lvl: 1, sa: 0.08, grain: ['#8f8a80', '#b0a898', '#6e6a62'], buffer: 0, dissolve: 0, nh4: 0, po4: 0, tannin: 0,
    desc: 'Gravier inerte, bon drainage mais retient les déchets. Laisse circuler l’eau et soutient les racines.' },
  { id: 'aquasoil', fr: 'Sol nutritif technique', water: 'fresh', price: 4.2, lvl: 2, sa: 0.55, grain: ['#3a2a20', '#4a3426', '#2a1d16'], buffer: 1, dissolve: 0, nh4: 3.0, po4: 0.4, tannin: 0.08,
    desc: 'Sol d’argile cuite riche en nutriments. Abaisse le pH et le KH (eau douce douce et acide), libère de l’ammonium les premiers jours, excellent pour les plantes.' },
  { id: 'aragonite', fr: 'Sable d’aragonite', water: 'salt', price: 2.2, lvl: 1, sa: 0.2, grain: ['#f0ead8', '#e4dcc4', '#faf6ea'], buffer: 0, dissolve: 2.5, nh4: 0, po4: 0, tannin: 0,
    desc: 'Sable calcaire d’origine marine qui se dissout lentement en soutenant le KH, le calcium et le pH de l’eau de mer. Offre un lit bactérien profond.' },
  { id: 'coral', fr: 'Corail concassé', water: 'both', price: 1.8, lvl: 2, sa: 0.18, grain: ['#efe6d0', '#d8ccb0', '#fff8e6'], buffer: 0, dissolve: 4.5, nh4: 0, po4: 0.02, tannin: 0,
    desc: 'Gravier calcaire qui dissout du calcium et du carbonate : durcit l’eau douce (poissons de Malawi/Tanganyika) ou soutient un bac marin.' },
];
export const substrateById = (id: string) => SUBSTRATES.find((s) => s.id === id)!;

export interface SizeDef { label: string; w: number; h: number; d: number; mass: number; price: number }
export interface HardDef {
  id: string; kind: 'rock' | 'wood'; fr: string; water: WaterType | 'both'; lvl: number;
  sizes: SizeDef[]; density: number;   // kg/L (déplacement)
  sa: number;                          // m²/kg support bactérien
  dissolve: number; tannin: number;    // mg CaCO3/h/kg ; tanins relâchés par kg et heure
  live: number;                        // 0..1 : biologie vivante (roche vivante)
  cover: number;                       // cachette 0..1
  pal: string[]; desc: string; seed?: number;
}
export const HARDSCAPE: HardDef[] = [
  { id: 'dragon', kind: 'rock', fr: 'Pierre dragon', water: 'both', lvl: 1, density: 2.5, sa: 0.06, dissolve: 0, tannin: 0, live: 0, cover: 0.6,
    sizes: [{ label: 'Petite', w: 18, h: 14, d: 12, mass: 3, price: 8 }, { label: 'Moyenne', w: 32, h: 24, d: 20, mass: 12, price: 24 }, { label: 'Grande', w: 52, h: 38, d: 30, mass: 38, price: 62 }],
    pal: ['#8a7658', '#6f6048', '#a8946e'], desc: 'Roche inerte aux motifs creusés, qui ne modifie pas l’eau. Offre des abris variés.' },
  { id: 'limestone', kind: 'rock', fr: 'Roche calcaire', water: 'both', lvl: 1, density: 2.6, sa: 0.08, dissolve: 14, tannin: 0, live: 0, cover: 0.55,
    sizes: [{ label: 'Petite', w: 18, h: 13, d: 12, mass: 3, price: 7 }, { label: 'Moyenne', w: 32, h: 22, d: 20, mass: 12, price: 20 }, { label: 'Grande', w: 50, h: 34, d: 30, mass: 36, price: 52 }],
    pal: ['#d6d0c0', '#bfb8a4', '#e8e3d6'], desc: 'Calcaire : se dissout lentement en eau acide et augmente GH, KH et pH. Utile pour les poissons d’eau dure, nocif pour les poissons d’eau douce.' },
  { id: 'seiryu', kind: 'rock', fr: 'Pierre Seiryu', water: 'both', lvl: 2, density: 2.7, sa: 0.07, dissolve: 6, tannin: 0, live: 0, cover: 0.5,
    sizes: [{ label: 'Petite', w: 16, h: 14, d: 10, mass: 3, price: 12 }, { label: 'Moyenne', w: 30, h: 26, d: 18, mass: 11, price: 34 }, { label: 'Grande', w: 46, h: 40, d: 26, mass: 30, price: 80 }],
    pal: ['#5e6670', '#47505a', '#808a96'], desc: 'Pierre grise veinée de blanc, très prisée en aquascaping. Légèrement carbonatée : augmente un peu la dureté.' },
  { id: 'lava', kind: 'rock', fr: 'Roche volcanique', water: 'both', lvl: 1, density: 1.4, sa: 0.55, dissolve: 0, tannin: 0, live: 0, cover: 0.5,
    sizes: [{ label: 'Petite', w: 16, h: 12, d: 12, mass: 1.6, price: 6 }, { label: 'Moyenne', w: 30, h: 22, d: 20, mass: 6, price: 16 }, { label: 'Grande', w: 46, h: 34, d: 30, mass: 18, price: 42 }],
    pal: ['#5a3a32', '#3d2622', '#7a5044'], desc: 'Très poreuse : excellent support pour les bactéries nitrifiantes et les anfractuosités.' },
  { id: 'slate', kind: 'rock', fr: 'Ardoise', water: 'both', lvl: 1, density: 2.7, sa: 0.04, dissolve: 0, tannin: 0, live: 0, cover: 0.35,
    sizes: [{ label: 'Plaque', w: 28, h: 18, d: 6, mass: 5, price: 9 }, { label: 'Grande plaque', w: 44, h: 28, d: 8, mass: 15, price: 22 }],
    pal: ['#3a4048', '#2a3037', '#4d555e'], desc: 'Plaques inertes pour terrasses, grottes et pontes.' },
  { id: 'liverock', kind: 'rock', fr: 'Roche vivante', water: 'salt', lvl: 1, density: 1.6, sa: 0.9, dissolve: 3, tannin: 0, live: 1, cover: 0.8,
    sizes: [{ label: 'Petite', w: 20, h: 16, d: 14, mass: 3, price: 40 }, { label: 'Moyenne', w: 34, h: 26, d: 22, mass: 8, price: 95 }, { label: 'Grande', w: 50, h: 36, d: 30, mass: 18, price: 190 }],
    pal: ['#8a5a7c', '#6a7a54', '#a86b6b'], desc: 'Roche calcaire colonisée de bactéries, algues calcaires et micro-faune. Assure l’essentiel de la filtration biologique et dénitrifie en profondeur.' },
  { id: 'dryrock', kind: 'rock', fr: 'Roche morte', water: 'salt', lvl: 1, density: 1.6, sa: 0.6, dissolve: 2, tannin: 0, live: 0, cover: 0.8,
    sizes: [{ label: 'Moyenne', w: 34, h: 26, d: 22, mass: 8, price: 28 }, { label: 'Grande', w: 52, h: 38, d: 30, mass: 18, price: 56 }],
    pal: ['#d8d2c2', '#c8c0aa', '#ece7d8'], desc: 'Squelette de corail sec : très poreux mais stérile. Doit être colonisé par les bactéries (cycle du bac).' },
  { id: 'mopani', kind: 'wood', fr: 'Racine de mopani', water: 'fresh', lvl: 1, density: 0.9, sa: 0.12, dissolve: 0, tannin: 1.0, live: 0, cover: 0.7,
    sizes: [{ label: 'Petite', w: 28, h: 18, d: 12, mass: 1, price: 14 }, { label: 'Moyenne', w: 48, h: 28, d: 20, mass: 3, price: 38 }, { label: 'Grande', w: 80, h: 44, d: 28, mass: 8, price: 90 }],
    pal: ['#5a4030', '#3e2b20', '#7a583c'], desc: 'Racine dense bicolore qui relâche beaucoup de tanins : teinte l’eau en brun et abaisse légèrement le pH — idéale pour les poissons d’eaux noires.' },
  { id: 'mangrove', kind: 'wood', fr: 'Racine de mangrove', water: 'both', lvl: 2, density: 0.8, sa: 0.1, dissolve: 0, tannin: 0.45, live: 0, cover: 0.75,
    sizes: [{ label: 'Moyenne', w: 44, h: 30, d: 24, mass: 2.5, price: 30 }, { label: 'Grande', w: 76, h: 48, d: 34, mass: 7, price: 78 }],
    pal: ['#6a5238', '#4a382a', '#8a6c48'], desc: 'Bois noueux aux branches fines. Relargue des tanins modérés ; dispose de nombreuses cachettes.' },
  { id: 'driftwood', kind: 'wood', fr: 'Bois flotté', water: 'both', lvl: 2, density: 0.7, sa: 0.09, dissolve: 0, tannin: 0.2, live: 0, cover: 0.5,
    sizes: [{ label: 'Moyenne', w: 50, h: 22, d: 16, mass: 2, price: 22 }, { label: 'Grande', w: 90, h: 34, d: 24, mass: 5, price: 54 }],
    pal: ['#b9a994', '#9a8a74', '#d3c4ae'], desc: 'Bois blanchi par l’eau et le sel, peu de tanins. Silhouette horizontale élégante.' },
];
export const kgLabel = (m: number) => `${String(m).replace('.', ',')} kg`;
export const hardById = (id: string) => HARDSCAPE.find((h) => h.id === id)!;

export interface PlantDef {
  id: string; fr: string; latin: string; water: WaterType; lvl: number; price: number;
  type: 'rosette' | 'grass' | 'stem' | 'carpet' | 'epiphyte' | 'alga-ball' | 'runner' | 'floating';
  maxH: number; startH: number; growth: number;   // cm max, cm initial, vitesse relative
  light: number;      // besoin 0..1 (PAR relatif)
  co2: number;        // dépendance au CO2 0..1
  feed: number;       // gourmandise en nutriments 0..1
  temp: [number, number]; c: [string, string]; desc: string;
}
export const PLANTS: PlantDef[] = [
  { id: 'anubias', fr: 'Anubias nana', latin: 'Anubias barteri var. nana', water: 'fresh', lvl: 1, price: 9, type: 'epiphyte', maxH: 14, startH: 6, growth: 0.25, light: 0.15, co2: 0.1, feed: 0.2, temp: [18, 30], c: ['#1f5a2a', '#3b8a3e'], desc: 'Plante robuste à croissance très lente, qui tolère la pénombre. Ses feuilles épaisses résistent aux brouteurs.' },
  { id: 'javafern', fr: 'Fougère de Java', latin: 'Microsorum pteropus', water: 'fresh', lvl: 1, price: 8, type: 'epiphyte', maxH: 32, startH: 10, growth: 0.3, light: 0.2, co2: 0.1, feed: 0.2, temp: [18, 30], c: ['#2f6a2c', '#58a042'], desc: 'Fougère rustique qui se fixe sur les racines et roches. Pousse même avec peu de lumière.' },
  { id: 'crypto', fr: 'Cryptocoryne wendtii', latin: 'Cryptocoryne wendtii', water: 'fresh', lvl: 1, price: 7, type: 'rosette', maxH: 22, startH: 8, growth: 0.35, light: 0.3, co2: 0.2, feed: 0.45, temp: [22, 28], c: ['#6a4a2a', '#9a7a3a'], desc: 'Rosette de sous-bois, idéale en premier plan. Peut « fondre » après un changement d’eau brutal avant de repartir.' },
  { id: 'sword', fr: 'Épée amazone', latin: 'Echinodorus bleheri', water: 'fresh', lvl: 1, price: 12, type: 'rosette', maxH: 55, startH: 18, growth: 0.45, light: 0.4, co2: 0.3, feed: 0.8, temp: [20, 30], c: ['#1f6b2a', '#4aa83a'], desc: 'Grande plante centrale gourmande en nutriments du sol. Ses feuilles s’élèvent vers la surface.' },
  { id: 'vallisneria', fr: 'Vallisnérie', latin: 'Vallisneria spiralis', water: 'fresh', lvl: 1, price: 6, type: 'grass', maxH: 80, startH: 20, growth: 0.65, light: 0.35, co2: 0.3, feed: 0.5, temp: [18, 30], c: ['#3b8a2a', '#7ac04a'], desc: 'Rubans ondulants qui forment un rideau vert à l’arrière-plan. Se multiplie par stolons ; très efficace contre les nitrates.' },
  { id: 'ludwigia', fr: 'Ludwigia repens', latin: 'Ludwigia repens', water: 'fresh', lvl: 2, price: 7, type: 'stem', maxH: 50, startH: 14, growth: 0.9, light: 0.55, co2: 0.45, feed: 0.8, temp: [20, 29], c: ['#8a3a2a', '#c05a3a'], desc: 'Plante à tiges à croissance rapide, feuilles rougissantes sous une forte lumière. Absorbe beaucoup de nutriments.' },
  { id: 'cabomba', fr: 'Cabomba', latin: 'Cabomba caroliniana', water: 'fresh', lvl: 2, price: 7, type: 'stem', maxH: 70, startH: 18, growth: 1.1, light: 0.65, co2: 0.6, feed: 0.9, temp: [20, 28], c: ['#3a8a3a', '#78c050'], desc: 'Tiges fines à feuillage plumeux. Très rapide, mais exigeante en lumière et en CO₂.' },
  { id: 'rotala', fr: 'Rotala rotundifolia', latin: 'Rotala rotundifolia', water: 'fresh', lvl: 3, price: 9, type: 'stem', maxH: 40, startH: 12, growth: 0.95, light: 0.8, co2: 0.8, feed: 0.85, temp: [22, 30], c: ['#c0503a', '#f08a5a'], desc: 'Tiges rosées pour aquascaping. Exige beaucoup de lumière et du CO₂ pour bien croître.' },
  { id: 'eleocharis', fr: 'Éléocharis (gazon)', latin: 'Eleocharis parvula', water: 'fresh', lvl: 3, price: 12, type: 'carpet', maxH: 9, startH: 3, growth: 0.5, light: 0.75, co2: 0.75, feed: 0.6, temp: [20, 28], c: ['#4ba03a', '#90d050'], desc: 'Gazon fin de premier plan. Il ne s’étale qu’avec une lumière forte et du CO₂.' },
  { id: 'chaeto', fr: 'Chaetomorpha', latin: 'Chaetomorpha linum', water: 'salt', lvl: 1, price: 14, type: 'alga-ball', maxH: 14, startH: 6, growth: 0.8, light: 0.5, co2: 0.1, feed: 1.0, temp: [20, 30], c: ['#2a8a38', '#5ac058'], desc: 'Macro-algue en pelote qui absorbe nitrates et phosphates : un exportateur de nutriments naturel pour l’eau de mer.' },
  { id: 'caulerpa', fr: 'Caulerpa prolifera', latin: 'Caulerpa prolifera', water: 'salt', lvl: 2, price: 11, type: 'runner', maxH: 18, startH: 7, growth: 0.9, light: 0.45, co2: 0.1, feed: 0.9, temp: [20, 30], c: ['#3a9a40', '#78d060'], desc: 'Macro-algue en lames vertes. Croît vite en absorbant les nutriments, mais peut envahir le bac.' },
  // Campagne 3 (pack B, modèles de Codex) : plantes d'eau douce. Besoins en lumière, CO₂, nutriments, vitesse et températures = PARAMÈTRES DE CONCEPTION qualitatifs (non sourcés), à affiner.
  { id: 'bucephalandra', fr: 'Bucéphalandra', latin: 'Bucephalandra sp.', water: 'fresh', lvl: 2, price: 16, type: 'epiphyte', maxH: 15, startH: 5, growth: 0.12, light: 0.2, co2: 0.1, feed: 0.2, temp: [22, 28], c: ['#1d4a3a', '#3f8a6a'], desc: 'Petite plante de rivière de Bornéo qui se fixe sur les roches et les racines. Croissance très lente, feuilles sombres souvent irisées ; elle supporte mal les eaux trop chaudes et les algues.' },
  { id: 'taxiphyllum_barbieri', fr: 'Mousse de Java (Taxiphyllum)', latin: 'Taxiphyllum barbieri', water: 'fresh', lvl: 1, price: 8, type: 'epiphyte', maxH: 9, startH: 3, growth: 0.3, light: 0.2, co2: 0.1, feed: 0.2, temp: [18, 30], c: ['#2f6a2c', '#6aa84a'], desc: 'Mousse robuste qui s’accroche aux racines et aux roches. Elle offre un abri aux alevins et aux crevettes ; les dépôts d’algues s’y fixent facilement.' },
  { id: 'vesicularia_montagnei', fr: 'Mousse de Noël (Vesicularia)', latin: 'Vesicularia montagnei', water: 'fresh', lvl: 1, price: 9, type: 'epiphyte', maxH: 7, startH: 3, growth: 0.3, light: 0.25, co2: 0.1, feed: 0.2, temp: [18, 28], c: ['#2a6a34', '#5aa04a'], desc: 'Mousse aux ramifications en triangle, proche de la mousse de Java. Idéale pour habiller le bois et abriter les jeunes crevettes.' },
  { id: 'monte_carlo', fr: 'Monte Carlo', latin: 'Micranthemum tweediei \u2018Monte Carlo\u2019', water: 'fresh', lvl: 3, price: 11, type: 'carpet', maxH: 5, startH: 1.5, growth: 0.55, light: 0.55, co2: 0.5, feed: 0.55, temp: [18, 28], c: ['#4aa03a', '#8ad050'], desc: 'Tapis de premier plan aux feuilles rondes. Plus facile que d’autres gazons, mais il lui faut de la lumière ; sans cela il reste clairsemé.' },
  { id: 'hemianthus_callitrichoides', fr: 'Hemianthus ‘Cuba’', latin: 'Hemianthus callitrichoides', water: 'fresh', lvl: 3, price: 12, type: 'carpet', maxH: 4, startH: 1, growth: 0.5, light: 0.8, co2: 0.8, feed: 0.65, temp: [20, 28], c: ['#4fb040', '#98e060'], desc: 'Minuscule gazon aux feuilles rondes. Très exigeant en lumière et en CO₂ : sans eux, il flotte, s’arrache ou disparaît.' },
  { id: 'glossostigma', fr: 'Glossostigma', latin: 'Glossostigma elatinoides', water: 'fresh', lvl: 3, price: 12, type: 'carpet', maxH: 4, startH: 1, growth: 0.6, light: 0.85, co2: 0.8, feed: 0.65, temp: [20, 28], c: ['#4aa83c', '#90d84e'], desc: 'Tapis dense aux feuilles en cuillère. Il réclame une lumière forte et du CO₂ ; en pénombre il s’étire et se détache.' },
  { id: 'staurogyne_repens', fr: 'Staurogyne repens', latin: 'Staurogyne repens', water: 'fresh', lvl: 2, price: 9, type: 'carpet', maxH: 8, startH: 2, growth: 0.45, light: 0.45, co2: 0.35, feed: 0.5, temp: [20, 28], c: ['#3a8a34', '#78c050'], desc: 'Tapis bas aux feuilles ovales, plus tolérant que les gazons exigeants. Il forme un tapis compact si on le taille.' },
  { id: 'alternanthera_reineckii', fr: 'Alternanthera reineckii', latin: 'Alternanthera reineckii', water: 'fresh', lvl: 2, price: 8, type: 'stem', maxH: 35, startH: 10, growth: 0.7, light: 0.7, co2: 0.6, feed: 0.7, temp: [20, 28], c: ['#9a2a3a', '#d04a5a'], desc: 'Plante à tiges rouges à croissance moyenne. Plus la lumière est forte, plus le feuillage rougit ; une lumière faible le ramène au vert.' },
  // Série 43 (pack B). Même statut : besoins et vitesses = PARAMÈTRES DE CONCEPTION qualitatifs (non sourcés). Les flottantes n'ont pas besoin de substrat et se posent à la surface.
  { id: 'riccia_fluitans', fr: 'Riccia fluitans', latin: 'Riccia fluitans', water: 'fresh', lvl: 2, price: 8, type: 'carpet', maxH: 5, startH: 1.5, growth: 0.5, light: 0.6, co2: 0.5, feed: 0.5, temp: [18, 28], c: ['#3f9a3a', '#86cc4c'], desc: 'Hépatique en coussins filamenteux, utilisable flottante ou plaquée au sol sous un filet. Elle aime la lumière et un peu de CO₂ ; mal fixée, elle remonte en paquets.' },
  { id: 'nymphaea_lotus', fr: 'Nymphéa lotus', latin: 'Nymphaea lotus', water: 'fresh', lvl: 2, price: 14, type: 'rosette', maxH: 45, startH: 12, growth: 0.35, light: 0.5, co2: 0.3, feed: 0.6, temp: [22, 28], c: ['#3a7a34', '#8a3a3a'], desc: 'Grande plante à bulbe aux feuilles larges, vertes ou rougeâtres, qui finit par couvrir la surface. Elle s’installe vite, mais il faut la tailler pour laisser passer la lumière.' },
  { id: 'salvinia_natans', fr: 'Salvinia natans', latin: 'Salvinia natans', water: 'fresh', lvl: 1, price: 7, type: 'floating', maxH: 3, startH: 1, growth: 0.6, light: 0.6, co2: 0, feed: 0.6, temp: [18, 28], c: ['#4a8a3a', '#9ac85a'], desc: 'Petite fougère flottante aux feuilles velues et aux racines pendantes. Elle ombrage le bac et abrite les alevins ; elle se multiplie vite si l’eau est riche.' },
  { id: 'lemna_minor', fr: 'Lentille d’eau (Lemna)', latin: 'Lemna minor', water: 'fresh', lvl: 1, price: 5, type: 'floating', maxH: 2, startH: 0.5, growth: 0.9, light: 0.5, co2: 0, feed: 0.85, temp: [10, 30], c: ['#3a9a3a', '#7ad050'], desc: 'Minuscules feuilles rondes qui couvrent la surface. Elle absorbe beaucoup de nutriments mais envahit le bac et prive les plantes du fond de lumière.' },
  { id: 'javafern_trident', fr: 'Fougère de Java ‘Trident’', latin: 'Microsorum pteropus \u2018Trident\u2019', water: 'fresh', lvl: 2, price: 14, type: 'epiphyte', maxH: 32, startH: 10, growth: 0.3, light: 0.2, co2: 0.1, feed: 0.2, temp: [18, 30], c: ['#1f4a2a', '#3f7a40'], desc: 'Cultivar de fougère de Java aux frondes découpées en trois pointes. Mêmes besoins que l’espèce : à fixer sur une roche ou une racine, sans l’enterrer.' },
  { id: 'limnophila_sessiliflora', fr: 'Limnophila sessiliflora', latin: 'Limnophila sessiliflora', water: 'fresh', lvl: 1, price: 6, type: 'stem', maxH: 35, startH: 10, growth: 0.9, light: 0.45, co2: 0.35, feed: 0.8, temp: [18, 30], c: ['#3a8a34', '#80c050'], desc: 'Tiges à feuilles finement divisées, rustique et rapide. Elle absorbe beaucoup de nutriments et aide à contenir les algues dans un bac jeune.' },
  { id: 'ceratophyllum_demersum', fr: 'Cornifle (Ceratophyllum)', latin: 'Ceratophyllum demersum', water: 'fresh', lvl: 1, price: 5, type: 'stem', maxH: 35, startH: 10, growth: 1.0, light: 0.4, co2: 0.3, feed: 0.85, temp: [10, 28], c: ['#2f7a3a', '#6aaa50'], desc: 'Plante sans racines, indigène des eaux calmes d’Europe, qui flotte ou se laisse planter. Pousse très vite en absorbant les nutriments ; elle perd ses aiguilles si la lumière manque.' },
];
export const plantById = (id: string) => PLANTS.find((p) => p.id === id)!;
