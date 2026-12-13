import type { WaterType } from '../core/types';

export type FoodKind = 'flakes' | 'micro' | 'pellets' | 'frozen' | 'wafer' | 'nori';

export interface Pattern {
  t: 'hstripe' | 'bars' | 'spots' | 'patch' | 'rear' | 'front' | 'edge' | 'ocelli';
  c: string; y?: number; w?: number; a?: number; b?: number; xs?: number[]; n?: number; r?: number; x?: number; o?: string;
}
export interface Look {
  hgt: number;            // hauteur / longueur du corps
  belly: number;          // position du point le plus haut (0..1)
  head: number;           // 0 = museau arrondi, 1 = très pointu
  back: number;           // proportion de hauteur au-dessus de la ligne médiane (0.5 = symétrique)
  tail: { type: 'fork' | 'round' | 'fan' | 'lyre' | 'trunc'; len: number; span: number; c?: string };
  dors?: { a: number; b: number; h: number; sail?: boolean; c?: string };
  anal?: { a: number; b: number; h: number; c?: string };
  pelv?: { a: number; h: number; long?: boolean; c?: string };
  cols: { top: string; mid: string; low: string; fin: string; eye?: string };
  pat?: Pattern[];
  barbels?: boolean;
  jaw?: number;           // prognathisme (piranha)
  flat?: boolean;         // poisson de fond : ventre plat
}

export interface Repro {
  type: 'livebearer' | 'egg-scatter' | 'egg-pair' | 'mouth' | 'none';
  gestDays?: number; brood?: [number, number]; matDays: number; cooldownDays?: number;
  fryLen?: number; implemented: boolean;
  /** Pontes (œufs) : nombre d'œufs, durée avant éclosion (h), garde parentale, nécessite un support/abri. */
  eggs?: [number, number]; hatchH?: number; guard?: boolean; needCover?: number;
}

export interface SpeciesDef {
  id: string; fr: string; latin: string; water: WaterType; family: string; origin: string;
  lvl: number; price: number;
  adult: number; juv: number; life: number; growDays: number; ma: number;
  temp: [number, number, number]; ph: [number, number]; gh?: [number, number]; sal?: [number, number];
  o2min: number; nh3: number; no2: number; no3: number;
  herb: number; eats: FoodKind[]; mouth: number; predator: boolean;
  zone: [number, number]; school: number; aggr: number; terr: number;
  noct: number; speed: number; hide: number; flow: number;
  suscept: number; hardy: number; graze: number; minL: number;
  /** Invertébré : insensible aux maladies de poissons, détruit par les médicaments, ne nage pas en banc. */
  invert?: boolean;
  /** Propension à sauter hors du bac, 0 (jamais) à 1 (sauteur notoire). PARAMÈTRE DE CONCEPTION, non validé : seules les tendances sont étayées (guppy sauteur ; cardinal, rasbora, corydoras à faible risque : articles d'aquariophilie grand public consultés le 12/12/2026, voir docs/ETAT_43_DECISIONS.md) ; les valeurs marines sont des estimations. */
  /** Force de la personnalité individuelle (0 = traits quasi uniformes, 1 = fortement marquée) : appétit, audace et sociabilité modulent des déplacements existants. Conception, non sourcé. */
  persona?: number;
  /** Taille adulte du mâle / taille adulte de l'espèce (la fiche donne la femelle) ; absent = presque pas de dimorphisme. Conception, d'après les tailles du référentiel. */
  maleScale?: number;
  jump?: number;
  /** Gastéropode à coquille : proie des bernard-l'ermite qui manquent de coquilles de rechange. */
  shelled?: boolean;
  /** Cherche une coquille vide (bernard-l'ermite) ; sans coquille de rechange dans le bac, il peut tuer un gastéropode pour la sienne. */
  shellSeeker?: boolean;
  repro: Repro; look: Look; desc: string; tips: string[];
}

const std = (tail: Look['tail']['type'] = 'fork') => ({ type: tail, len: 0.2, span: 0.22 });

export const SPECIES: SpeciesDef[] = [
  // ───────────── EAU DOUCE ─────────────
  {
    id: 'neon', persona: 1, jump: 0.3, fr: 'Néon bleu', latin: 'Paracheirodon innesi', water: 'fresh', family: 'Characidés', origin: 'Haut Amazone (Pérou, Colombie)',
    lvl: 1, price: 3, adult: 3.5, juv: 2.2, life: 4, growDays: 150, ma: 0.0058,
    temp: [20, 23, 26], ph: [5.5, 7.5], gh: [1, 10], o2min: 4, nh3: 0.03, no2: 0.4, no3: 60,
    herb: 0.2, eats: ['flakes', 'micro'], mouth: 0, predator: false, zone: [0.35, 0.2], school: 8, aggr: 0.02, terr: 0,
    noct: 0, speed: 3.2, hide: 0.3, flow: 0.25, suscept: 0.7, hardy: 0.4, graze: 0, minL: 60,
    repro: { type: 'egg-scatter', matDays: 240, eggs: [60, 130], hatchH: 24, needCover: 0.15, fryLen: 0.25, implemented: true },
    look: { hgt: 0.2, belly: 0.5, head: 0.5, back: 0.46, tail: std(), dors: { a: 0.45, b: 0.62, h: 0.1 }, anal: { a: 0.6, b: 0.78, h: 0.08 },
      cols: { top: '#3d5a78', mid: '#9fb7c8', low: '#e9f0f3', fin: 'rgba(210,225,235,0.55)' },
      pat: [{ t: 'hstripe', y: -0.02, w: 0.1, c: '#19e6ff', a: 0.12, b: 0.97 }, { t: 'rear', c: '#e02631', a: 0.5, y: 0.1 }] },
    desc: 'Petit poisson grégaire à la bande bleu néon iridescente. Vit en banc dense, apprécie l’eau douce et plutôt fraîche. Très sensible aux variations brutales et aux prédateurs.',
    tips: ['Minimum 8 individus : seul ou en petit groupe il stresse.', 'Proie facile pour tout poisson dont la bouche dépasse 1 cm.', 'Préfère un éclairage tamisé et des plantes.'],
  },
  {
    id: 'cardinal', jump: 0.15, fr: 'Tétra cardinal', latin: 'Paracheirodon axelrodi', water: 'fresh', family: 'Characidés', origin: 'Rio Negro (Brésil)',
    lvl: 3, price: 6, adult: 4.5, juv: 2.5, life: 4, growDays: 170, ma: 0.0062,
    temp: [23, 26, 29], ph: [4.5, 6.8], gh: [1, 6], o2min: 4, nh3: 0.02, no2: 0.25, no3: 40,
    herb: 0.2, eats: ['flakes', 'micro'], mouth: 0, predator: false, zone: [0.4, 0.2], school: 8, aggr: 0.02, terr: 0,
    noct: 0, speed: 3.0, hide: 0.35, flow: 0.2, suscept: 0.75, hardy: 0.3, graze: 0, minL: 100,
    repro: { type: 'egg-scatter', matDays: 300, eggs: [60, 130], hatchH: 24, needCover: 0.15, fryLen: 0.25, implemented: true },
    look: { hgt: 0.2, belly: 0.5, head: 0.5, back: 0.46, tail: std(), dors: { a: 0.45, b: 0.62, h: 0.1 }, anal: { a: 0.55, b: 0.78, h: 0.08 },
      cols: { top: '#2d4560', mid: '#7f9db5', low: '#cfe0ea', fin: 'rgba(220,230,235,0.5)' },
      pat: [{ t: 'hstripe', y: -0.03, w: 0.1, c: '#00e4ff', a: 0.1, b: 0.97 }, { t: 'rear', c: '#e11d2a', a: 0.1, y: 0.1 }] },
    desc: 'Cousin du néon, à la bande rouge sur toute la longueur. Exige une eau douce, acide et chaude, de type « eau noire » riche en tanins.',
    tips: ['Eau très douce (GH ≤ 6) et acide.', 'Racines (tanins) et plantes flottantes appréciées.', 'Plus exigeant que le néon bleu.'],
  },
  {
    id: 'guppy', jump: 1, fr: 'Guppy', latin: 'Poecilia reticulata', water: 'fresh', family: 'Poeciliidés', origin: 'Venezuela, Trinité-et-Tobago',
    lvl: 1, price: 3, adult: 5, juv: 2.8, life: 3, growDays: 140, ma: 0.0075,
    temp: [20, 25, 28], ph: [6.8, 8.2], gh: [8, 22], o2min: 3.5, nh3: 0.04, no2: 0.5, no3: 80,
    herb: 0.4, eats: ['flakes', 'micro', 'wafer'], mouth: 0.2, predator: false, zone: [0.3, 0.25], school: 4, aggr: 0.04, terr: 0,
    noct: 0, speed: 2.4, hide: 0.2, flow: 0.15, suscept: 0.5, hardy: 0.65, graze: 0.05, minL: 40,
    repro: { type: 'livebearer', gestDays: 26, brood: [4, 14], matDays: 75, cooldownDays: 10, fryLen: 0.7, implemented: true },
    look: { hgt: 0.22, belly: 0.45, head: 0.4, back: 0.45, tail: { type: 'fan', len: 0.34, span: 0.3 }, dors: { a: 0.5, b: 0.68, h: 0.14 },
      cols: { top: '#7a8a6a', mid: '#b9c4a8', low: '#eef0e0', fin: 'rgba(255,140,60,0.7)' },
      pat: [{ t: 'spots', n: 4, c: '#2a2a2a', r: 0.035, a: 0.55, b: 0.85 }] },
    desc: 'Vivipare rustre et coloré, à l’appétit vorace. Se reproduit facilement : prévoyez des plantes denses pour protéger les alevins, sinon les adultes les mangeront.',
    tips: ['Eau plutôt dure et alcaline.', 'La population explose sans régulation.', 'Les mâles sont plus petits et plus colorés.'],
  },
  {
    id: 'cory', fr: 'Corydoras bronzé', latin: 'Corydoras aeneus', water: 'fresh', family: 'Callichthyidés', origin: 'Amérique du Sud (Trinité à l’Argentine)',
    lvl: 1, price: 5, adult: 7, juv: 3.5, life: 10, growDays: 300, ma: 0.021,
    temp: [22, 25, 27], ph: [6.0, 7.8], gh: [2, 15], o2min: 3.5, nh3: 0.04, no2: 0.5, no3: 70,
    herb: 0.2, eats: ['pellets', 'wafer', 'frozen', 'micro'], mouth: 0, predator: false, zone: [0.97, 0.05], school: 5, aggr: 0.01, terr: 0,
    noct: 0.3, speed: 1.6, hide: 0.2, flow: 0.2, suscept: 0.55, hardy: 0.6, graze: 0, minL: 80,
    repro: { type: 'egg-scatter', matDays: 400, eggs: [30, 80], hatchH: 96, needCover: 0.1, fryLen: 0.5, implemented: true },
    look: { hgt: 0.34, belly: 0.4, head: 0.35, back: 0.6, flat: true, barbels: true, tail: std('trunc'), dors: { a: 0.32, b: 0.5, h: 0.2 }, pelv: { a: 0.45, h: 0.13 },
      cols: { top: '#6a5a3a', mid: '#b98f52', low: '#e9c98f', fin: 'rgba(230,205,160,0.6)' },
      pat: [{ t: 'hstripe', y: -0.02, w: 0.06, c: '#5a8f4a', a: 0.1, b: 0.9 }] },
    desc: 'Poisson de fond sociable et utile, il fouille le sol à la recherche de nourriture. Se nourrit de ce qui tombe — le substrat doit être doux pour préserver ses barbillons.',
    tips: ['Minimum 5, toujours en groupe.', 'Substrat fin (sable) recommandé.', 'Sensible aux bactérioses du sol sale.'],
  },
  {
    id: 'rasbora', jump: 0.15, fr: 'Rasbora arlequin', latin: 'Trigonostigma heteromorpha', water: 'fresh', family: 'Cyprinidés', origin: 'Asie du Sud-Est (Thaïlande, Malaisie)',
    lvl: 2, price: 3, adult: 4.5, juv: 2.6, life: 6, growDays: 180, ma: 0.009,
    temp: [22, 25, 28], ph: [5.5, 7.5], gh: [2, 12], o2min: 4, nh3: 0.03, no2: 0.4, no3: 60,
    herb: 0.3, eats: ['flakes', 'micro'], mouth: 0, predator: false, zone: [0.4, 0.2], school: 8, aggr: 0.02, terr: 0,
    noct: 0, speed: 2.8, hide: 0.3, flow: 0.25, suscept: 0.55, hardy: 0.5, graze: 0, minL: 100,
    repro: { type: 'egg-scatter', matDays: 300, eggs: [30, 80], hatchH: 30, needCover: 0.2, fryLen: 0.3, implemented: true },
    look: { hgt: 0.3, belly: 0.5, head: 0.4, back: 0.5, tail: std(), dors: { a: 0.4, b: 0.55, h: 0.12 }, anal: { a: 0.55, b: 0.75, h: 0.08 },
      cols: { top: '#c9854a', mid: '#e9a56a', low: '#f4c897', fin: 'rgba(255,170,100,0.55)' },
      pat: [{ t: 'patch', x: 0.7, y: 0.02, r: 0.2, c: '#14141c' }] },
    desc: 'Banc élégant au triangle noir caractéristique sur le flanc cuivré. Très calme, se fond bien dans un bac planté.',
    tips: ['8 individus minimum.', 'Plantes et lumière douce.'],
  },
  {
    id: 'ancistrus', fr: 'Ancistrus', latin: 'Ancistrus cirrhosus', water: 'fresh', family: 'Loricariidés', origin: 'Amazonie, Orénoque',
    lvl: 2, price: 10, adult: 12, juv: 5, life: 8, growDays: 420, ma: 0.012,
    temp: [21, 24, 26], ph: [6.0, 7.8], gh: [2, 15], o2min: 3.5, nh3: 0.04, no2: 0.5, no3: 80,
    herb: 0.8, eats: ['wafer', 'pellets', 'flakes'], mouth: 0, predator: false, zone: [0.95, 0.05], school: 1, aggr: 0.15, terr: 25,
    noct: 0.85, speed: 1.0, hide: 0.8, flow: 0.35, suscept: 0.35, hardy: 0.75, graze: 1.0, minL: 150,
    repro: { type: 'egg-pair', matDays: 500, eggs: [30, 90], hatchH: 144, guard: true, needCover: 0.15, fryLen: 0.9, implemented: true },
    look: { hgt: 0.2, belly: 0.3, head: 0.3, back: 0.65, flat: true, barbels: true, tail: std('trunc'), dors: { a: 0.3, b: 0.5, h: 0.22, sail: true }, pelv: { a: 0.4, h: 0.12 },
      cols: { top: '#4a4030', mid: '#6b5d45', low: '#9c8a68', fin: 'rgba(110,95,70,0.7)' },
      pat: [{ t: 'spots', n: 14, c: '#e9dfc6', r: 0.018, a: 0.15, b: 0.9 }] },
    desc: 'Poisson-chat nocturne qui broute les algues et le biofilm. Territorial vis-à-vis de ses congénères, il demande des cachettes (racines, grottes).',
    tips: ['Excellent pour contenir les algues des vitres.', 'Complément de wafers pour les herbivores.', 'Active la nuit : il se cache de jour.'],
  },
  {
    id: 'angel', fr: 'Scalaire', latin: 'Pterophyllum scalare', water: 'fresh', family: 'Cichlidés', origin: 'Bassin amazonien',
    lvl: 3, price: 14, adult: 12, juv: 4.5, life: 10, growDays: 360, ma: 0.032,
    temp: [24, 27, 30], ph: [6.0, 7.5], gh: [3, 12], o2min: 4, nh3: 0.02, no2: 0.3, no3: 50,
    herb: 0.15, eats: ['flakes', 'pellets', 'frozen', 'micro'], mouth: 0.3, predator: true, zone: [0.4, 0.25], school: 3, aggr: 0.2, terr: 35,
    noct: 0, speed: 1.4, hide: 0.4, flow: 0.15, suscept: 0.55, hardy: 0.45, graze: 0, minL: 200,
    repro: { type: 'egg-pair', matDays: 400, eggs: [150, 400], hatchH: 60, guard: true, needCover: 0.1, fryLen: 0.5, implemented: true },
    look: { hgt: 0.95, belly: 0.5, head: 0.7, back: 0.5, tail: { type: 'fan', len: 0.25, span: 0.5 }, dors: { a: 0.35, b: 0.8, h: 0.75, sail: true }, anal: { a: 0.4, b: 0.85, h: 0.65 }, pelv: { a: 0.35, h: 0.8, long: true },
      cols: { top: '#aab4bc', mid: '#d4dadd', low: '#f1f3f2', fin: 'rgba(230,235,240,0.45)', eye: '#c0372c' },
      pat: [{ t: 'bars', xs: [0.28, 0.5, 0.72], w: 0.065, c: '#15181e', o: 'full' }] },
    desc: 'Élégant cichlidé en forme de disque aux longs filaments. Tranquille mais prédateur : il avale les petits poissons (néons, alevins) qui passent à portée de bouche.',
    tips: ['Ne pas associer avec des néons si vous tenez à eux.', 'Grande hauteur d’eau nécessaire.', 'Les couples défendent un territoire pour pondre.'],
  },
  {
    id: 'discus', fr: 'Discus', latin: 'Symphysodon aequifasciatus', water: 'fresh', family: 'Cichlidés', origin: 'Amazonie centrale',
    lvl: 5, price: 70, adult: 14, juv: 7, life: 12, growDays: 500, ma: 0.0805,   // 14 cm SL (Seriously Fish 140 mm ; FishBase 13,7 cm) ; ma recalé pour garder la masse adulte (≈ 221 g)
    temp: [26, 29, 30], ph: [5.5, 7.0], gh: [1, 8], o2min: 5, nh3: 0.012, no2: 0.15, no3: 25,
    herb: 0.1, eats: ['pellets', 'frozen', 'flakes'], mouth: 0.1, predator: false, zone: [0.5, 0.25], school: 5, aggr: 0.12, terr: 30,
    noct: 0, speed: 1.0, hide: 0.5, flow: 0.15, suscept: 0.85, hardy: 0.2, graze: 0, minL: 300,
    repro: { type: 'egg-pair', matDays: 700, eggs: [100, 250], hatchH: 56, guard: true, needCover: 0.1, fryLen: 0.5, implemented: true },
    look: { hgt: 0.98, belly: 0.5, head: 0.2, back: 0.5, tail: { type: 'round', len: 0.1, span: 0.4 }, dors: { a: 0.2, b: 0.9, h: 0.22 }, anal: { a: 0.35, b: 0.9, h: 0.22 },
      cols: { top: '#b6551f', mid: '#d9772b', low: '#eca25a', fin: 'rgba(220,100,40,0.55)', eye: '#d02820' },
      pat: [{ t: 'bars', xs: [0.15, 0.32, 0.48, 0.64, 0.8], w: 0.03, c: '#2f9fb8', o: 'soft' }] },
    desc: 'Le « roi de l’aquarium » : disque coloré, exigeant et délicat. Eau chaude, très douce, très propre, et nourriture variée. Pour aquariophiles expérimentés.',
    tips: ['28–31 °C, GH très bas.', 'Changements d’eau fréquents : les nitrates les affectent.', 'Très sensible au stress et aux maladies.'],
  },
  {
    id: 'piranha', fr: 'Piranha rouge', latin: 'Pygocentrus nattereri', water: 'fresh', family: 'Serrasalmidés', origin: 'Amazonie, Paraguay',
    lvl: 4, price: 22, adult: 35, juv: 9, life: 12, growDays: 700, ma: 0.04,
    temp: [24, 26, 28], ph: [5.5, 7.5], gh: [2, 12], o2min: 4, nh3: 0.03, no2: 0.35, no3: 60,
    herb: 0, eats: ['pellets', 'frozen'], mouth: 0.38, predator: true, zone: [0.5, 0.3], school: 4, aggr: 0.55, terr: 0,
    noct: 0.2, speed: 1.8, hide: 0.5, flow: 0.4, suscept: 0.4, hardy: 0.6, graze: 0, minL: 1300,
    repro: { type: 'egg-pair', matDays: 900, eggs: [500, 2000], hatchH: 72, guard: true, needCover: 0.1, fryLen: 0.5, implemented: true },
    look: { hgt: 0.5, belly: 0.5, head: 0.3, back: 0.45, jaw: 0.07, tail: std('trunc'), dors: { a: 0.4, b: 0.55, h: 0.14 }, anal: { a: 0.5, b: 0.85, h: 0.12, c: 'rgba(220,60,50,0.8)' },
      cols: { top: '#4a5560', mid: '#8a97a0', low: '#d8503a', fin: 'rgba(120,125,130,0.7)', eye: '#ffb02a' },
      pat: [{ t: 'spots', n: 18, c: 'rgba(20,25,30,0.55)', r: 0.012, a: 0.25, b: 0.85 }] },
    desc: 'Redoutable prédateur de banc. Par petits groupes il reste craintif ; la faim et le manque de cachettes le rendent dangereux pour tout poisson de taille inférieure à sa gueule.',
    tips: ['Aucun colocataire de petite taille ne survivra durablement.', 'Besoin d’un gros volume et de nourriture carnée.', 'Évitez les groupes trop petits : stress et agressions.'],
  },
  {
    id: 'oscar', fr: 'Oscar', latin: 'Astronotus ocellatus', water: 'fresh', family: 'Cichlidés', origin: 'Amazonie, Orénoque',
    lvl: 5, price: 28, adult: 30, juv: 8, life: 12, growDays: 650, ma: 0.04,
    temp: [22, 25, 28], ph: [6.0, 7.8], gh: [4, 18], o2min: 4, nh3: 0.04, no2: 0.5, no3: 80,
    herb: 0.05, eats: ['pellets', 'frozen'], mouth: 0.35, predator: true, zone: [0.5, 0.3], school: 1, aggr: 0.6, terr: 70,
    noct: 0, speed: 1.2, hide: 0.4, flow: 0.3, suscept: 0.4, hardy: 0.7, graze: 0, minL: 540,
    repro: { type: 'egg-pair', matDays: 800, eggs: [500, 1500], hatchH: 72, guard: true, needCover: 0.1, fryLen: 0.5, implemented: true },
    look: { hgt: 0.46, belly: 0.5, head: 0.35, back: 0.5, tail: { type: 'round', len: 0.16, span: 0.32 }, dors: { a: 0.3, b: 0.9, h: 0.2 }, anal: { a: 0.45, b: 0.9, h: 0.18 },
      cols: { top: '#2a2e2a', mid: '#3d4034', low: '#7a6a4e', fin: 'rgba(50,55,45,0.8)', eye: '#d6482a' },
      pat: [{ t: 'ocelli', c: '#f08a22', x: 0.83, y: -0.05, r: 0.085 }, { t: 'spots', n: 7, c: '#d8641e', r: 0.03, a: 0.25, b: 0.7 }] },
    desc: 'Cichlidé massif, intelligent, qui reconnaît son propriétaire. Territorial et glouton, il dévore tout ce qu’il peut avaler et bouscule les décors.',
    tips: ['Un bac de grand volume pour un seul oscar.', 'Mange tout ce qui rentre dans sa bouche.', 'Très productif en déchets : filtration puissante.'],
  },
  // ───────────── Lot 3 de Codex (13 déc. 2026) : 11 espèces d'eau douce communautaire ─────────────
  // Tailles et plages de température : catalogue du référentiel V1 (provisoires). pH, dGH, tolérances, comportement, reproduction, prix et niveau : PARAMÈTRES DE CONCEPTION (ordres de grandeur d'aquariophilie, non sourcés champ par champ).
  {
    id: 'faux_neon', jump: 0.25, fr: 'Faux néon', latin: 'Paracheirodon simulans', water: 'fresh', family: 'Characidés', origin: 'Bassin du Rio Negro et du Orénoque (Colombie, Venezuela, Brésil)',
    lvl: 2, price: 3, adult: 3, juv: 1.8, life: 4, growDays: 140, ma: 0.006,
    temp: [23, 25.5, 28], ph: [5.0, 7.2], gh: [1, 8], o2min: 4, nh3: 0.03, no2: 0.35, no3: 50,
    herb: 0.2, eats: ['flakes', 'micro'], mouth: 0, predator: false, zone: [0.4, 0.2], school: 8, aggr: 0.02, terr: 0,
    noct: 0, speed: 3.0, hide: 0.3, flow: 0.2, suscept: 0.7, hardy: 0.4, graze: 0, minL: 60,
    repro: { type: 'egg-scatter', matDays: 250, eggs: [40, 100], hatchH: 24, needCover: 0.15, fryLen: 0.2, implemented: true },
    look: { hgt: 0.2, belly: 0.5, head: 0.5, back: 0.46, tail: std(), dors: { a: 0.45, b: 0.62, h: 0.1 }, anal: { a: 0.6, b: 0.78, h: 0.08 },
      cols: { top: '#56686c', mid: '#b3bfbf', low: '#eceeed', fin: 'rgba(210,225,225,0.5)' },
      pat: [{ t: 'hstripe', y: -0.02, w: 0.1, c: '#34d9ee', a: 0.12, b: 0.95 }, { t: 'rear', c: '#d92b2b', a: 0.5, y: 0.1 }] },
    desc: 'Cousin du néon bleu, très proche par la silhouette. Petit poisson de banc, calme, qui préfère une eau douce et tendre et des plantes.',
    tips: ['Minimum 8 individus.', 'Ne le mélangez pas avec des poissons qui pourraient l’avaler.', 'Éclairage tamisé et plantes appréciés.'],
  },
  {
    id: 'tetra_amande', jump: 0.2, fr: 'Tétra amande', latin: 'Hyphessobrycon amandae', water: 'fresh', family: 'Characidés', origin: 'Rio Araguaia (Brésil)',
    lvl: 2, price: 3, adult: 3, juv: 1.8, life: 3, growDays: 130, ma: 0.007,
    temp: [23, 25.5, 28], ph: [5.5, 7.5], gh: [2, 12], o2min: 4, nh3: 0.03, no2: 0.35, no3: 50,
    herb: 0.2, eats: ['flakes', 'micro'], mouth: 0, predator: false, zone: [0.4, 0.2], school: 8, aggr: 0.02, terr: 0,
    noct: 0, speed: 2.8, hide: 0.3, flow: 0.15, suscept: 0.65, hardy: 0.45, graze: 0, minL: 50,
    repro: { type: 'egg-scatter', matDays: 200, eggs: [40, 90], hatchH: 24, needCover: 0.15, fryLen: 0.2, implemented: true },
    look: { hgt: 0.26, belly: 0.5, head: 0.45, back: 0.47, tail: std(), dors: { a: 0.45, b: 0.62, h: 0.14 }, anal: { a: 0.55, b: 0.8, h: 0.08 },
      cols: { top: '#d9832b', mid: '#f0a038', low: '#f6cc85', fin: 'rgba(245,170,60,0.6)' },
      pat: [{ t: 'hstripe', y: 0, w: 0.05, c: '#cf5a28', a: 0.2, b: 0.95 }] },
    desc: 'Minuscule tétra orangé, calme et grégaire. À garder en banc dans un bac planté, avec des compagnons de même gabarit.',
    tips: ['Minimum 8 individus.', 'Trop petit pour partager le bac de gros poissons.', 'Eau plutôt douce et propre.'],
  },
  {
    id: 'nez_rouge', jump: 0.2, fr: 'Tétra nez rouge', latin: 'Hemigrammus rhodostomus', water: 'fresh', family: 'Characidés', origin: 'Bassin amazonien et Rio Negro (Brésil, Guyana)',
    lvl: 3, price: 5, adult: 5, juv: 2.8, life: 5, growDays: 170, ma: 0.0055,
    temp: [24, 26, 28], ph: [5.0, 7.2], gh: [1, 10], o2min: 4, nh3: 0.025, no2: 0.3, no3: 40,
    herb: 0.2, eats: ['flakes', 'micro'], mouth: 0, predator: false, zone: [0.4, 0.2], school: 8, aggr: 0.02, terr: 0,
    noct: 0, speed: 3.4, hide: 0.3, flow: 0.25, suscept: 0.7, hardy: 0.4, graze: 0, minL: 80,
    repro: { type: 'egg-scatter', matDays: 300, eggs: [50, 110], hatchH: 24, needCover: 0.15, fryLen: 0.25, implemented: true },
    look: { hgt: 0.22, belly: 0.5, head: 0.55, back: 0.46, tail: { type: 'fork', len: 0.2, span: 0.24, c: '#1a1a1a' }, dors: { a: 0.45, b: 0.62, h: 0.1 }, anal: { a: 0.55, b: 0.78, h: 0.08 },
      cols: { top: '#8c9a9d', mid: '#d0d9d9', low: '#eef2f1', fin: 'rgba(225,232,232,0.55)' },
      pat: [{ t: 'front', c: '#e0202b', a: 0.2 }] },
    desc: 'Tétra argenté à la tête rouge vif, réputé pour son banc très serré et synchronisé. Sensible à la qualité de l’eau.',
    tips: ['Minimum 8 individus : le banc fait sa beauté.', 'Eau stable, douce et légèrement acide.', 'Sa tête pâlit quand l’eau est mauvaise.'],
  },
  {
    id: 'danio', jump: 0.6, fr: 'Danio zébré', latin: 'Danio rerio', water: 'fresh', family: 'Cyprinidés', origin: 'Sous-continent indien (Inde, Bangladesh, Népal)',
    lvl: 1, price: 2.5, adult: 6, juv: 2.8, life: 4, growDays: 130, ma: 0.0065,
    temp: [18, 21.5, 25], ph: [6.5, 8.0], gh: [5, 19], o2min: 3.8, nh3: 0.04, no2: 0.45, no3: 70,
    herb: 0.3, eats: ['flakes', 'micro'], mouth: 0, predator: false, zone: [0.2, 0.2], school: 6, aggr: 0.05, terr: 0,
    noct: 0, speed: 4.2, hide: 0.15, flow: 0.55, suscept: 0.45, hardy: 0.7, graze: 0, minL: 60,
    repro: { type: 'egg-scatter', matDays: 100, eggs: [100, 300], hatchH: 48, needCover: 0.1, fryLen: 0.3, implemented: true },
    look: { hgt: 0.2, belly: 0.5, head: 0.5, back: 0.47, tail: std(), dors: { a: 0.55, b: 0.72, h: 0.1 }, anal: { a: 0.45, b: 0.85, h: 0.1 },
      cols: { top: '#8a9aa6', mid: '#c9d0d0', low: '#e8e6dc', fin: 'rgba(120,140,190,0.55)' },
      pat: [{ t: 'hstripe', y: -0.1, w: 0.06, c: '#2a4a82', a: 0.1, b: 1 }, { t: 'hstripe', y: 0.02, w: 0.06, c: '#2a4a82', a: 0.1, b: 1 }, { t: 'hstripe', y: 0.14, w: 0.06, c: '#2a4a82', a: 0.1, b: 1 }] },
    desc: 'Poisson rayé de bleu, vif et endurant, qui nage en groupe près de la surface et au milieu du bac. Aime un peu de courant ; il peut sauter.',
    tips: ['Minimum 6 individus.', 'Bac couvert recommandé : bon sauteur.', 'Supporte une eau plutôt fraîche.'],
  },
  {
    id: 'neon_chinois', jump: 0.4, fr: 'Néon chinois', latin: 'Tanichthys albonubes', water: 'fresh', family: 'Cyprinidés', origin: 'Sud de la Chine (région de Canton)',
    lvl: 1, price: 2.5, adult: 4, juv: 2.2, life: 4, growDays: 120, ma: 0.006,
    temp: [16, 19, 22], ph: [6.0, 8.0], gh: [5, 15], o2min: 3.8, nh3: 0.04, no2: 0.45, no3: 70,
    herb: 0.3, eats: ['flakes', 'micro'], mouth: 0, predator: false, zone: [0.3, 0.2], school: 6, aggr: 0.03, terr: 0,
    noct: 0, speed: 3.2, hide: 0.2, flow: 0.4, suscept: 0.45, hardy: 0.7, graze: 0, minL: 60,
    repro: { type: 'egg-scatter', matDays: 120, eggs: [30, 80], hatchH: 48, needCover: 0.1, fryLen: 0.25, implemented: true },
    look: { hgt: 0.2, belly: 0.5, head: 0.5, back: 0.46, tail: { type: 'fork', len: 0.2, span: 0.24, c: '#e0482a' }, dors: { a: 0.45, b: 0.65, h: 0.14, c: '#e0482a' }, anal: { a: 0.55, b: 0.8, h: 0.1, c: '#e0482a' },
      cols: { top: '#8a7a64', mid: '#cdbfa6', low: '#efe8d6', fin: 'rgba(235,90,50,0.7)' },
      pat: [{ t: 'hstripe', y: -0.02, w: 0.08, c: '#f6f6f0', a: 0.15, b: 0.9 }, { t: 'hstripe', y: -0.1, w: 0.07, c: '#1a1a1a', a: 0.15, b: 0.9 }] },
    desc: 'Petit poisson robuste de l’eau fraîche, qui n’a pas besoin de chauffage dans une pièce tempérée. Vit en groupe et se reproduit assez facilement.',
    tips: ['Préfère 16–22 °C : trop chaud, il s’affaiblit.', 'Minimum 6 individus.', 'Bon candidat pour un bac non chauffé.'],
  },
  {
    id: 'barbus_tetrazona', jump: 0.15, fr: 'Barbus de Sumatra', latin: 'Puntigrus tetrazona', water: 'fresh', family: 'Cyprinidés', origin: 'Sumatra et Bornéo (Indonésie)',
    lvl: 2, price: 3, adult: 7, juv: 3.2, life: 6, growDays: 180, ma: 0.005,
    temp: [22, 24.5, 27], ph: [6.0, 7.8], gh: [5, 19], o2min: 4, nh3: 0.035, no2: 0.4, no3: 60,
    herb: 0.3, eats: ['flakes', 'micro', 'pellets', 'frozen'], mouth: 0.1, predator: false, zone: [0.45, 0.2], school: 6, aggr: 0.32, terr: 0,
    noct: 0, speed: 4.0, hide: 0.2, flow: 0.4, suscept: 0.5, hardy: 0.6, graze: 0, minL: 100,
    repro: { type: 'egg-scatter', matDays: 200, eggs: [100, 300], hatchH: 48, needCover: 0.15, fryLen: 0.3, implemented: true },
    look: { hgt: 0.42, belly: 0.5, head: 0.5, back: 0.5, tail: { type: 'fork', len: 0.2, span: 0.26 }, dors: { a: 0.4, b: 0.66, h: 0.28, c: '#d8261c' }, anal: { a: 0.6, b: 0.8, h: 0.12 }, pelv: { a: 0.4, h: 0.18, c: '#d8261c' },
      cols: { top: '#b99a4a', mid: '#e3cd8a', low: '#f2e8c5', fin: 'rgba(225,60,40,0.65)' },
      pat: [{ t: 'bars', xs: [0.2, 0.42, 0.66, 0.9], w: 0.06, c: '#14141a', o: 'full' }] },
    desc: 'Barbus rayé de noir, très actif et en groupe. Connu pour mordiller les nageoires des poissons lents ou à voiles : à garder en groupe d’au moins six pour limiter les conflits.',
    tips: ['Minimum 6 individus : en petit nombre, il harcèle les autres.', 'Éviter les poissons à longues nageoires (combattant, scalaire).', 'Aime nager : bac long.'],
  },
  {
    id: 'molly', jump: 0.4, fr: 'Molly', latin: 'Poecilia sphenops', water: 'fresh', family: 'Poeciliidés', origin: 'Amérique centrale (Mexique à la Colombie)',
    lvl: 1, price: 3.5, adult: 10, juv: 4.5, life: 4, growDays: 180, ma: 0.007, maleScale: 0.8,
    temp: [24, 26, 28], ph: [7.0, 8.5], gh: [10, 25], o2min: 3.5, nh3: 0.04, no2: 0.5, no3: 80,
    herb: 0.6, eats: ['flakes', 'micro', 'wafer', 'nori'], mouth: 0.15, predator: false, zone: [0.3, 0.25], school: 3, aggr: 0.05, terr: 0,
    noct: 0, speed: 2.4, hide: 0.2, flow: 0.15, suscept: 0.5, hardy: 0.65, graze: 0.1, minL: 100,
    repro: { type: 'livebearer', gestDays: 30, brood: [6, 20], matDays: 120, cooldownDays: 14, fryLen: 0.8, implemented: true },
    look: { hgt: 0.3, belly: 0.5, head: 0.4, back: 0.46, tail: { type: 'fan', len: 0.3, span: 0.3 }, dors: { a: 0.4, b: 0.65, h: 0.2 },
      cols: { top: '#4f6468', mid: '#7fa0a4', low: '#c8d6d4', fin: 'rgba(200,170,90,0.6)' },
      pat: [{ t: 'spots', n: 22, c: '#1d2a2e', r: 0.02, a: 0.2, b: 0.85 }] },
    desc: 'Vivipare robuste, tacheté, qui apprécie une eau dure, un peu minéralisée, et complète son régime avec des végétaux. Se reproduit facilement.',
    tips: ['Eau dure et alcaline ; un peu de sel marin ne lui nuit pas.', 'Donnez des végétaux (nori, légumes blanchis).', 'Les femelles sont plus grandes que les mâles.'],
  },
  {
    id: 'platy', jump: 0.3, fr: 'Platy', latin: 'Xiphophorus maculatus', water: 'fresh', family: 'Poeciliidés', origin: 'Est du Mexique, Guatemala, Belize',
    lvl: 1, price: 3, adult: 6, juv: 3, life: 3, growDays: 140, ma: 0.0072, maleScale: 0.67,
    temp: [22, 24, 26], ph: [7.0, 8.3], gh: [10, 25], o2min: 3.5, nh3: 0.04, no2: 0.5, no3: 80,
    herb: 0.5, eats: ['flakes', 'micro', 'wafer', 'nori'], mouth: 0.12, predator: false, zone: [0.3, 0.25], school: 3, aggr: 0.05, terr: 0,
    noct: 0, speed: 2.5, hide: 0.2, flow: 0.2, suscept: 0.5, hardy: 0.65, graze: 0.05, minL: 80,
    repro: { type: 'livebearer', gestDays: 28, brood: [6, 20], matDays: 100, cooldownDays: 12, fryLen: 0.7, implemented: true },
    look: { hgt: 0.34, belly: 0.5, head: 0.4, back: 0.46, tail: { type: 'trunc', len: 0.22, span: 0.3, c: '#1a1a1e' }, dors: { a: 0.4, b: 0.62, h: 0.2, c: '#2a2a2e' },
      cols: { top: '#d9852b', mid: '#e9b873', low: '#a9d6dc', fin: 'rgba(40,40,45,0.7)' },
      pat: [{ t: 'rear', c: '#c9441e', a: 0.55, y: 0 }] },
    desc: 'Vivipare coloré et sans histoire, de petite taille. Très prolifique : prévoyez des plantes denses ou un plan pour la population.',
    tips: ['Eau plutôt dure.', 'Les mâles sont plus petits que les femelles.', 'La population explose sans régulation.'],
  },
  {
    id: 'xipho', jump: 0.5, fr: 'Porte-épée', latin: 'Xiphophorus hellerii', water: 'fresh', family: 'Poeciliidés', origin: 'Mexique (Veracruz) à l’Amérique centrale',
    lvl: 1, price: 3.5, adult: 12, juv: 4.5, life: 5, growDays: 200, ma: 0.0065, maleScale: 0.67,
    temp: [22, 24.5, 27], ph: [7.0, 8.3], gh: [10, 25], o2min: 3.5, nh3: 0.04, no2: 0.5, no3: 80,
    herb: 0.4, eats: ['flakes', 'micro', 'wafer', 'frozen'], mouth: 0.15, predator: false, zone: [0.3, 0.25], school: 3, aggr: 0.15, terr: 0,
    noct: 0, speed: 3.4, hide: 0.2, flow: 0.4, suscept: 0.5, hardy: 0.65, graze: 0.05, minL: 120,
    repro: { type: 'livebearer', gestDays: 28, brood: [8, 25], matDays: 150, cooldownDays: 14, fryLen: 0.9, implemented: true },
    look: { hgt: 0.26, belly: 0.5, head: 0.5, back: 0.47, tail: { type: 'fork', len: 0.28, span: 0.26, c: '#d8742a' }, dors: { a: 0.4, b: 0.64, h: 0.22, c: '#d8742a' },
      cols: { top: '#bf8a56', mid: '#e8c9a0', low: '#f3ead6', fin: 'rgba(230,130,50,0.65)' },
      pat: [{ t: 'hstripe', y: 0, w: 0.05, c: '#c93a24', a: 0.15, b: 1 }] },
    desc: 'Vivipare allongé et actif. Le mâle porte une « épée » prolongeant sa nageoire caudale. Les mâles se disputent volontiers : privilégiez une majorité de femelles.',
    tips: ['Un mâle pour deux ou trois femelles.', 'Bac long et couvert : il saute.', 'Population très prolifique.'],
  },
  {
    id: 'betta', jump: 0.35, fr: 'Combattant', latin: 'Betta splendens', water: 'fresh', family: 'Osphronémidés', origin: 'Thaïlande, Cambodge, Vietnam',
    lvl: 2, price: 8, adult: 6, juv: 3, life: 3, growDays: 160, ma: 0.0075,
    temp: [25, 26.5, 28], ph: [6.0, 7.8], gh: [3, 15], o2min: 2.5, nh3: 0.04, no2: 0.5, no3: 60,
    herb: 0.1, eats: ['flakes', 'micro', 'pellets', 'frozen'], mouth: 0.12, predator: false, zone: [0.12, 0.1], school: 1, aggr: 0.34, terr: 30,
    noct: 0, speed: 1.3, hide: 0.3, flow: 0.05, suscept: 0.6, hardy: 0.5, graze: 0, minL: 20,
    repro: { type: 'egg-pair', matDays: 180, eggs: [100, 400], hatchH: 36, guard: true, needCover: 0.15, fryLen: 0.3, implemented: true },
    look: { hgt: 0.34, belly: 0.5, head: 0.4, back: 0.5, tail: { type: 'fan', len: 0.7, span: 0.9, c: '#c9201c' }, dors: { a: 0.4, b: 0.65, h: 0.3, c: '#c9201c' }, anal: { a: 0.5, b: 0.9, h: 0.45, c: '#c9201c' },
      cols: { top: '#b8281f', mid: '#d4382a', low: '#e0584a', fin: 'rgba(210,40,35,0.7)' },
      pat: [] },
    desc: 'Poisson de surface à longues nageoires, qui respire de l’air en plus de ses branchies. Les mâles sont agressifs entre eux : un seul mâle par bac. Il préfère un courant très faible.',
    tips: ['Un seul mâle par bac.', 'Garder l’accès à la surface libre et l’eau chaude.', 'Courant très faible : coupez ou orientez la pompe.', 'Éviter les compagnons à nageoires voilées ou trop actifs (barbus).'],
  },
  {
    id: 'gourami_miel', jump: 0.2, fr: 'Gourami miel', latin: 'Trichogaster chuna', water: 'fresh', family: 'Osphronémidés', origin: 'Nord-est de l’Inde et Bangladesh',
    lvl: 2, price: 6, adult: 5, juv: 2.8, life: 4, growDays: 170, ma: 0.0065, maleScale: 0.8,
    temp: [24, 26, 28], ph: [6.0, 7.5], gh: [4, 15], o2min: 2.5, nh3: 0.035, no2: 0.4, no3: 60,
    herb: 0.2, eats: ['flakes', 'micro', 'frozen'], mouth: 0.1, predator: false, zone: [0.15, 0.1], school: 1, aggr: 0.1, terr: 0,
    noct: 0, speed: 1.3, hide: 0.35, flow: 0.08, suscept: 0.55, hardy: 0.5, graze: 0, minL: 60,
    repro: { type: 'egg-pair', matDays: 240, eggs: [100, 300], hatchH: 36, guard: true, needCover: 0.2, fryLen: 0.3, implemented: true },
    look: { hgt: 0.55, belly: 0.5, head: 0.5, back: 0.5, tail: { type: 'round', len: 0.2, span: 0.3 }, dors: { a: 0.5, b: 0.9, h: 0.2 }, anal: { a: 0.3, b: 0.95, h: 0.25 }, pelv: { a: 0.35, h: 0.8, long: true },
      cols: { top: '#d9a02b', mid: '#ecbb4a', low: '#f4d98a', fin: 'rgba(240,190,70,0.6)' },
      pat: [] },
    desc: 'Petit gourami paisible, au corps jaune orangé chez le mâle (la femelle est argentée). Il respire à la surface et apprécie les plantes flottantes et un courant faible.',
    tips: ['Courant faible et surface dégagée.', 'Compagnons calmes et de taille similaire.', 'Plantes flottantes appréciées.'],
  },
  // ───────────── EAU DE MER ─────────────
  {
    id: 'clown', jump: 0.3, fr: 'Poisson-clown ocellaris', latin: 'Amphiprion ocellaris', water: 'salt', family: 'Pomacentridés', origin: 'Indo-Pacifique (Australie, Indonésie)',
    lvl: 1, price: 24, adult: 8, juv: 3.5, life: 12, growDays: 360, ma: 0.03,
    temp: [24, 26, 28], ph: [8.0, 8.4], sal: [30, 36], o2min: 5, nh3: 0.02, no2: 0.1, no3: 25,
    herb: 0.3, eats: ['flakes', 'micro', 'pellets', 'frozen'], mouth: 0, predator: false, zone: [0.5, 0.3], school: 1, aggr: 0.3, terr: 28,
    noct: 0, speed: 1.4, hide: 0.5, flow: 0.4, suscept: 0.5, hardy: 0.7, graze: 0.05, minL: 150,
    repro: { type: 'egg-pair', matDays: 540, eggs: [200, 500], hatchH: 168, guard: true, needCover: 0.1, fryLen: 0.4, implemented: true },
    look: { hgt: 0.44, belly: 0.45, head: 0.25, back: 0.5, tail: { type: 'round', len: 0.2, span: 0.3 }, dors: { a: 0.2, b: 0.8, h: 0.17 }, anal: { a: 0.62, b: 0.85, h: 0.1 }, pelv: { a: 0.4, h: 0.1 },
      cols: { top: '#e8651c', mid: '#f27d22', low: '#f7a040', fin: 'rgba(245,120,30,0.8)', eye: '#101010' },
      pat: [{ t: 'bars', xs: [0.22, 0.58, 0.95], w: 0.075, c: '#f6f6f2', o: 'edge' }] },
    desc: 'Le célèbre poisson-clown orange à bandes blanches. Robuste, territorial autour de sa cachette. Idéal pour débuter en eau de mer dès que le bac est mûr.',
    tips: ['Salinité 33–35 ‰ et eau très stable.', 'Évitez les variations de salinité (évaporation !).', 'Un couple s’installe sur un territoire précis.'],
  },
  {
    id: 'chromis', jump: 0.6, fr: 'Demoiselle verte', latin: 'Chromis viridis', water: 'salt', family: 'Pomacentridés', origin: 'Indo-Pacifique, récifs de corail',
    lvl: 1, price: 9, adult: 8, juv: 3.5, life: 8, growDays: 300, ma: 0.016,
    temp: [24, 26, 28], ph: [8.0, 8.4], sal: [30, 36], o2min: 5.5, nh3: 0.02, no2: 0.1, no3: 20,
    herb: 0.2, eats: ['flakes', 'micro', 'frozen'], mouth: 0, predator: false, zone: [0.35, 0.25], school: 5, aggr: 0.08, terr: 0,
    noct: 0, speed: 2.6, hide: 0.35, flow: 0.6, suscept: 0.5, hardy: 0.6, graze: 0, minL: 200,
    repro: { type: 'egg-pair', matDays: 500, eggs: [200, 500], hatchH: 96, guard: true, needCover: 0.1, fryLen: 0.4, implemented: true },
    look: { hgt: 0.32, belly: 0.45, head: 0.4, back: 0.5, tail: std(), dors: { a: 0.25, b: 0.65, h: 0.15 }, anal: { a: 0.6, b: 0.78, h: 0.1 },
      cols: { top: '#2f9a78', mid: '#6cd1b2', low: '#bfece0', fin: 'rgba(120,220,190,0.6)', eye: '#111' }, pat: [] },
    desc: 'Banc vert-bleu brillant qui évolue en pleine eau au-dessus des roches. Aime le courant et l’eau très oxygénée.',
    tips: ['5 individus ou plus.', 'Besoin de courant et d’oxygène.'],
  },
  {
    id: 'gramma', jump: 0.4, fr: 'Gramma royal', latin: 'Gramma loreto', water: 'salt', family: 'Grammatidés', origin: 'Caraïbes',
    lvl: 2, price: 22, adult: 8, juv: 4, life: 6, growDays: 360, ma: 0.012,
    temp: [22, 25, 27], ph: [8.0, 8.4], sal: [31, 36], o2min: 5, nh3: 0.02, no2: 0.1, no3: 20,
    herb: 0.1, eats: ['frozen', 'micro', 'flakes'], mouth: 0.12, predator: false, zone: [0.6, 0.3], school: 1, aggr: 0.25, terr: 25,
    noct: 0.3, speed: 1.3, hide: 0.85, flow: 0.4, suscept: 0.4, hardy: 0.65, graze: 0, minL: 150,
    repro: { type: 'egg-pair', matDays: 600, eggs: [100, 300], hatchH: 120, guard: true, needCover: 0.15, fryLen: 0.4, implemented: true },
    look: { hgt: 0.26, belly: 0.4, head: 0.4, back: 0.5, tail: std('round'), dors: { a: 0.25, b: 0.75, h: 0.13 }, anal: { a: 0.6, b: 0.85, h: 0.1 },
      cols: { top: '#6a2fb0', mid: '#8a3fd0', low: '#b878e0', fin: 'rgba(180,90,220,0.65)', eye: '#111' },
      pat: [{ t: 'rear', c: '#f6d41c', a: 0.55, y: -0.5 }] },
    desc: 'Poisson de récif violet et jaune, discret, qui aime nager dans les anfractuosités (parfois à l’envers sous un surplomb).',
    tips: ['Prévoyez roches et grottes.', 'Territorial avec les poissons de forme similaire.'],
  },
  {
    id: 'pseudo', jump: 0.6, fr: 'Pseudochromis fridmani', latin: 'Pseudochromis fridmani', water: 'salt', family: 'Pseudochromidés', origin: 'Mer Rouge',
    lvl: 3, price: 28, adult: 7, juv: 3.5, life: 5, growDays: 300, ma: 0.012,
    temp: [24, 26, 28], ph: [8.1, 8.4], sal: [33, 37], o2min: 5, nh3: 0.02, no2: 0.1, no3: 15,
    herb: 0, eats: ['frozen', 'micro', 'flakes'], mouth: 0.14, predator: false, zone: [0.65, 0.25], school: 1, aggr: 0.35, terr: 22,
    noct: 0.3, speed: 1.4, hide: 0.8, flow: 0.4, suscept: 0.4, hardy: 0.5, graze: 0, minL: 200,
    repro: { type: 'mouth', matDays: 500, eggs: [100, 250], hatchH: 168, guard: true, needCover: 0.15, fryLen: 0.4, implemented: true },
    look: { hgt: 0.2, belly: 0.4, head: 0.5, back: 0.5, tail: std('round'), dors: { a: 0.2, b: 0.8, h: 0.11 }, anal: { a: 0.45, b: 0.85, h: 0.1 },
      cols: { top: '#a8208a', mid: '#cf2fa8', low: '#e85fc4', fin: 'rgba(210,60,170,0.65)', eye: '#111' },
      pat: [{ t: 'hstripe', y: -0.1, w: 0.05, c: '#8d1a74', a: 0.1, b: 0.85 }] },
    desc: 'Petit prédateur magenta du récif. Se cache beaucoup, agressif avec ses semblables. Peut s’en prendre aux très petits poissons ou crevettes.',
    tips: ['Beaucoup de cachettes dans les roches.', 'Eau de mer stable, nitrates bas.'],
  },
  {
    id: 'yellowtang', jump: 0.4, fr: 'Chirurgien jaune', latin: 'Zebrasoma flavescens', water: 'salt', family: 'Acanthuridés', origin: 'Hawaï, Pacifique Ouest',
    lvl: 3, price: 55, adult: 20, juv: 7, life: 25, growDays: 700, ma: 0.045,
    temp: [24, 26, 28], ph: [8.1, 8.4], sal: [33, 36], o2min: 5.5, nh3: 0.015, no2: 0.08, no3: 15,
    herb: 0.9, eats: ['nori', 'wafer', 'flakes', 'pellets'], mouth: 0, predator: false, zone: [0.5, 0.35], school: 1, aggr: 0.4, terr: 40,
    noct: 0, speed: 2.0, hide: 0.3, flow: 0.7, suscept: 0.85, hardy: 0.4, graze: 1.2, minL: 680,
    repro: { type: 'none', matDays: 1000, implemented: false },
    look: { hgt: 0.62, belly: 0.5, head: 0.7, back: 0.5, tail: { type: 'fork', len: 0.16, span: 0.32 }, dors: { a: 0.28, b: 0.88, h: 0.3, sail: true }, anal: { a: 0.45, b: 0.88, h: 0.24 },
      cols: { top: '#f3d81a', mid: '#ffe21f', low: '#ffee70', fin: 'rgba(255,225,40,0.75)', eye: '#201810' }, pat: [] },
    desc: 'Chirurgien jaune éclatant, grand brouteur d’algues. Il nécessite de très grands bacs, beaucoup de courant et une alimentation végétale. Très sensible à la maladie des points blancs.',
    tips: ['Minimum 600 L pour nager librement.', 'Nori / algues séchées quotidiennement.', 'Quarantaine fortement conseillée.'],
  },
  {
    id: 'bluetang', jump: 0.4, fr: 'Chirurgien bleu (Dory)', latin: 'Paracanthurus hepatus', water: 'salt', family: 'Acanthuridés', origin: 'Indo-Pacifique',
    lvl: 4, price: 75, adult: 30, juv: 8, life: 13, growDays: 900, ma: 0.04,
    temp: [24, 26, 28], ph: [8.1, 8.4], sal: [33, 36], o2min: 5.5, nh3: 0.015, no2: 0.08, no3: 15,
    herb: 0.7, eats: ['nori', 'wafer', 'flakes', 'frozen'], mouth: 0, predator: false, zone: [0.45, 0.35], school: 1, aggr: 0.3, terr: 40,
    noct: 0, speed: 2.4, hide: 0.5, flow: 0.7, suscept: 0.85, hardy: 0.35, graze: 0.8, minL: 680,
    repro: { type: 'none', matDays: 1500, implemented: false },
    look: { hgt: 0.58, belly: 0.5, head: 0.6, back: 0.5, tail: { type: 'lyre', len: 0.22, span: 0.4, c: '#f6d41c' }, dors: { a: 0.28, b: 0.9, h: 0.22, sail: true }, anal: { a: 0.45, b: 0.9, h: 0.2 },
      cols: { top: '#1b62d8', mid: '#2f84f0', low: '#4fa4f4', fin: 'rgba(40,120,235,0.8)', eye: '#101420' },
      pat: [{ t: 'patch', x: 0.5, y: -0.08, r: 0.2, c: '#0a0e2a', o: 'palette' }] },
    desc: 'Le « poisson Dory » : bleu royal à palette noire. Grand nageur qui exige beaucoup de place, d’oxygène et de courant. Peut atteindre 30 cm et vivre plus de vingt ans.',
    tips: ['Volume très important (≥ 1000 L idéal).', 'Fragile face aux points blancs : quarantaine.'],
  },
  // ───────────── INVERTÉBRÉS (valeurs indicatives, fiches à vérifier ; modèles 3D provisoires) ─────────────
  {
    id: 'neocaridina', fr: 'Crevette cerise', latin: 'Neocaridina davidi', water: 'fresh', family: 'Atyidés', origin: 'Taïwan (lignées d’élevage)', invert: true,
    lvl: 1, price: 3, adult: 3, juv: 0.8, life: 2, growDays: 120, ma: 0.018,
    temp: [18, 23, 28], ph: [6.5, 8.0], gh: [4, 14], o2min: 4, nh3: 0.02, no2: 0.1, no3: 40,
    herb: 0.7, eats: ['flakes', 'micro', 'wafer', 'nori'], mouth: 0, predator: false, zone: [0.96, 0.04], school: 1, aggr: 0, terr: 0,
    noct: 0.3, speed: 0.5, hide: 0.5, flow: 0.15, suscept: 0, hardy: 0.35, graze: 0.5, minL: 20,
    repro: { type: 'livebearer', gestDays: 21, brood: [8, 28], matDays: 100, cooldownDays: 25, fryLen: 0.3, implemented: true },
    look: { hgt: 0.2, belly: 0.5, head: 0.7, back: 0.55, tail: { type: 'fan', len: 0.25, span: 0.18 }, cols: { top: '#a8231b', mid: '#d2392b', low: '#e8806a', fin: 'rgba(220,90,70,0.6)', eye: '#101010' } },
    desc: 'Petite crevette d’eau douce qui broute les algues et les films de nourriture. Se reproduit facilement dans un bac stable : les femelles portent leurs œufs sous l’abdomen.',
    tips: ['Très sensible aux médicaments, au cuivre et aux écarts de qualité d’eau.', 'Tous les poissons dont la bouche dépasse 1 cm la mangent : cachettes (mousse, plantes) indispensables.', 'Eau stable, cycle de l’azote établi.'],
  },
  {
    id: 'neritina', fr: 'Néritine', latin: 'Neritina natalensis', water: 'fresh', family: 'Neritidés', origin: 'Afrique de l’Est', invert: true, shelled: true,
    lvl: 1, price: 4, adult: 2.5, juv: 1, life: 2, growDays: 300, ma: 0.045,
    temp: [22, 26, 28], ph: [7.2, 8.4], gh: [8, 20], o2min: 3, nh3: 0.05, no2: 0.3, no3: 80,
    herb: 1, eats: ['nori', 'wafer'], mouth: 0, predator: false, zone: [0.9, 0.08], school: 1, aggr: 0, terr: 0,
    noct: 0.4, speed: 0.15, hide: 0.1, flow: 0.1, suscept: 0, hardy: 0.5, graze: 1.1, minL: 40,
    repro: { type: 'none', matDays: 365, implemented: false },
    look: { hgt: 0.6, belly: 0.5, head: 0.2, back: 0.7, flat: true, tail: { type: 'round', len: 0.05, span: 0.1 }, cols: { top: '#3b2f1f', mid: '#7a5a2a', low: '#c9a050', fin: 'rgba(150,120,70,0.5)' } },
    desc: 'Escargot brouteur d’algues très efficace, qui nettoie vitres et décor. Ne se reproduit pas en eau douce, donc il ne prolifère pas.',
    tips: ['Préfère une eau dure : l’eau acide ronge sa coquille.', 'Peut sortir du bac si le niveau est trop haut : couvrir.', 'Sensible aux médicaments.'],
  },
  {
    id: 'lysmata', fr: 'Crevette nettoyeuse', latin: 'Lysmata amboinensis', water: 'salt', family: 'Lysmatidés', origin: 'Indo-Pacifique', invert: true,
    lvl: 2, price: 28, adult: 6, juv: 2, life: 3, growDays: 240, ma: 0.009,
    temp: [24, 26, 27], ph: [8.1, 8.4], sal: [33, 36], o2min: 5, nh3: 0.02, no2: 0.1, no3: 25,
    herb: 0.1, eats: ['frozen', 'pellets', 'flakes'], mouth: 0, predator: false, zone: [0.9, 0.08], school: 1, aggr: 0.05, terr: 0,
    noct: 0.3, speed: 0.5, hide: 0.6, flow: 0.2, suscept: 0, hardy: 0.3, graze: 0, minL: 100,
    repro: { type: 'none', matDays: 400, implemented: false },
    look: { hgt: 0.2, belly: 0.5, head: 0.7, back: 0.55, tail: { type: 'fan', len: 0.25, span: 0.2 }, cols: { top: '#d9d6cc', mid: '#e8dcc8', low: '#f2ece0', fin: 'rgba(240,235,225,0.6)', eye: '#101010' },
      pat: [{ t: 'hstripe', y: 0.0, w: 0.1, c: '#c43a24', a: 0.05, b: 0.95 }] },
    desc: 'Crevette rayée rouge et blanc qui picore les débris et nettoie les poissons de leurs parasites. Craint les médicaments et les variations de salinité.',
    tips: ['Ne supporte ni cuivre ni médicaments, et très mal les écarts de salinité.', 'Les grosses poissons carnivores la mangent.', 'Les larves ne sont pas élevables en bac : pas de reproduction.'],
  },
  {
    id: 'paguristes', fr: 'Bernard-l’ermite écarlate', latin: 'Paguristes cadenati', water: 'salt', family: 'Diogénidés', origin: 'Caraïbes', invert: true, shellSeeker: true,
    lvl: 2, price: 6, adult: 3, juv: 1.2, life: 4, growDays: 270, ma: 0.02,
    temp: [23, 25.5, 27], ph: [8.0, 8.4], sal: [33, 36], o2min: 4, nh3: 0.03, no2: 0.15, no3: 30,
    herb: 0.5, eats: ['flakes', 'pellets', 'frozen', 'nori'], mouth: 0, predator: false, zone: [0.92, 0.06], school: 1, aggr: 0.1, terr: 0,
    noct: 0.55, speed: 0.4, hide: 0.5, flow: 0.15, suscept: 0, hardy: 0.4, graze: 0.7, minL: 80,
    repro: { type: 'none', matDays: 500, implemented: false },
    look: { hgt: 0.5, belly: 0.5, head: 0.4, back: 0.7, flat: true, tail: { type: 'round', len: 0.05, span: 0.1 }, cols: { top: '#b8452c', mid: '#cf5a3a', low: '#e3a089', fin: 'rgba(200,100,70,0.5)', eye: '#101010' } },
    desc: 'Petit bernard-l’ermite de récif qui nettoie les algues filamenteuses et les restes. Il vit dans une coquille vide qu’il change en grandissant.',
    tips: ['Prévoir des coquilles vides de rechange (une par bernard-l’ermite au moins) : à court de coquilles, il peut tuer un escargot pour prendre la sienne.', 'Très sensible au cuivre et aux médicaments.', 'Pas de reproduction en bac.'],
  },
];

export const speciesById = (id: string): SpeciesDef => SPECIES.find((s) => s.id === id)!;
export const adultMass = (s: SpeciesDef) => s.ma * s.adult ** 3;
