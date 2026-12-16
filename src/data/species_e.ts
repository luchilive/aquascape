// Pack E (16 déc. 2026) : espèces dont les modèles viennent de Codex et dont les plages d'eau (température, pH, dureté) viennent de pages de référence
// (Seriously Fish en priorité, consultées le 16/12/2026 ; voir `SPECIES_META_E` pour les liens et les divergences entre sources).
// La TAILLE de jeu `adult` est la longueur du corps hors queue (celle du modèle) ; la longueur totale sourcée est rappelée dans `desc` quand elle diffère.
// Tout le reste (tolérances azotées, comportement, vitesse, prix, niveau, reproduction non sourcée) : PARAMÈTRES DE CONCEPTION. Aucun coefficient scientifique inventé.
import type { SpeciesDef } from './species';
import type { Evidence, SpeciesMeta } from './knowledge';

const std = (type: 'fork' | 'round' | 'fan' | 'lyre' | 'trunc' = 'fork') => ({ type, len: 0.2, span: 0.22 });

export const SPECIES_E: SpeciesDef[] = [
  // ───────────── E1 · EAU DOUCE ─────────────
  {
    id: 'cat_hyphessobrycon_herbertaxelrodi', persona: 1, jump: 0.2, fr: 'Néon noir', latin: 'Hyphessobrycon herbertaxelrodi', water: 'fresh', family: 'Characidés', origin: 'Bassin du Paraguay (Brésil)',
    lvl: 1, price: 3.5, adult: 3.25, juv: 1.9, life: 4, growDays: 150, ma: 0.0065,
    temp: [20, 24, 28], ph: [5.0, 7.5], gh: [1, 12], o2min: 4, nh3: 0.03, no2: 0.4, no3: 60,
    herb: 0.2, eats: ['flakes', 'micro', 'frozen'], mouth: 0, predator: false, zone: [0.4, 0.2], school: 6, aggr: 0.02, terr: 0,
    noct: 0, speed: 3, hide: 0.3, flow: 0.25, suscept: 0.65, hardy: 0.45, graze: 0, minL: 80,
    repro: { type: 'egg-scatter', matDays: 240, eggs: [60, 130], hatchH: 24, needCover: 0.15, fryLen: 0.25, implemented: true },
    look: { hgt: 0.22, belly: 0.5, head: 0.5, back: 0.47, tail: std(), dors: { a: 0.45, b: 0.62, h: 0.12 }, anal: { a: 0.55, b: 0.8, h: 0.1 },
      cols: { top: '#4a4640', mid: '#8d867a', low: '#d9d4c6', fin: 'rgba(200,190,175,0.5)', eye: '#e08a2a' },
      pat: [{ t: 'hstripe', y: 0.06, w: 0.07, c: '#f1efe4', a: 0.12, b: 0.95 }, { t: 'hstripe', y: -0.06, w: 0.12, c: '#111111', a: 0.12, b: 0.95 }] },
    desc: 'Petit tétra grégaire à la bande claire surmontant une bande noire. Longueur totale ≈ 4 cm (corps de 3,25 cm). Vit en banc, apprécie une eau douce et plutôt acide et un décor planté.',
    tips: ['Au moins 6 individus.', 'Eau douce ; évitez les écarts brusques.', 'Proie facile pour les poissons à grande bouche.'],
  },
  {
    id: 'cat_nannostomus_beckfordi', jump: 0.25, fr: 'Poisson-crayon doré', latin: 'Nannostomus beckfordi', water: 'fresh', family: 'Lebiasinidés', origin: 'Bassin amazonien (Guyane, Brésil, Pérou)',
    lvl: 2, price: 4.5, adult: 6.5, juv: 3.2, life: 5, growDays: 200, ma: 0.0035,
    temp: [21, 24, 27], ph: [5.0, 8.0], gh: [1, 15], o2min: 4, nh3: 0.025, no2: 0.3, no3: 50,
    herb: 0.1, eats: ['flakes', 'micro', 'frozen'], mouth: 0, predator: false, zone: [0.75, 0.2], school: 6, aggr: 0.03, terr: 0,
    noct: 0, speed: 1.8, hide: 0.4, flow: 0.15, suscept: 0.65, hardy: 0.4, graze: 0, minL: 60,
    repro: { type: 'egg-scatter', matDays: 270, eggs: [20, 60], hatchH: 30, needCover: 0.3, fryLen: 0.25, implemented: true },
    look: { hgt: 0.14, belly: 0.5, head: 0.7, back: 0.5, tail: std(), dors: { a: 0.6, b: 0.78, h: 0.1 }, anal: { a: 0.55, b: 0.72, h: 0.08, c: '#cf3a2a' },
      cols: { top: '#8a6a3a', mid: '#c9a45a', low: '#eadfb8', fin: 'rgba(210,90,60,0.55)' },
      pat: [{ t: 'hstripe', y: -0.02, w: 0.08, c: '#2a2418', a: 0.1, b: 0.97 }] },
    desc: 'Poisson allongé, nageant près de la surface, le museau pointu et une bande sombre sur le flanc. Le mâle a davantage de rouge dans les nageoires. Il se tient volontiers en groupe, sous les plantes flottantes.',
    tips: ['Au moins 6 individus, dans un bac couvert.', 'Plantes flottantes et surface calme appréciées.', 'Évitez les compagnons agités qui le privent de nourriture.'],
  },
  {
    id: 'cat_boraras_brigittae', jump: 0.1, fr: 'Rasbora moustique', latin: 'Boraras brigittae', water: 'fresh', family: 'Cyprinidés', origin: 'Bornéo (tourbières)',
    lvl: 3, price: 4.5, adult: 2, juv: 1.1, life: 3, growDays: 130, ma: 0.0075,
    temp: [20, 25, 28], ph: [4.0, 7.0], gh: [1, 10], o2min: 4, nh3: 0.02, no2: 0.25, no3: 30,
    herb: 0.05, eats: ['micro', 'frozen', 'flakes'], mouth: 0, predator: false, zone: [0.4, 0.25], school: 8, aggr: 0.01, terr: 0,
    noct: 0, speed: 1.6, hide: 0.5, flow: 0.1, suscept: 0.7, hardy: 0.3, graze: 0, minL: 40,
    repro: { type: 'egg-scatter', matDays: 180, eggs: [5, 30], hatchH: 42, needCover: 0.35, fryLen: 0.15, implemented: true },
    look: { hgt: 0.24, belly: 0.5, head: 0.5, back: 0.5, tail: std(), dors: { a: 0.55, b: 0.72, h: 0.12, c: '#d94a2a' }, anal: { a: 0.55, b: 0.78, h: 0.1, c: '#d94a2a' },
      cols: { top: '#c9482a', mid: '#e06a3a', low: '#f2d6bc', fin: 'rgba(220,80,45,0.55)' },
      pat: [{ t: 'hstripe', y: 0, w: 0.1, c: '#2a1a14', a: 0.2, b: 0.9 }] },
    desc: 'Minuscule rasbora rouge orangé à la bande sombre, des tourbières acides de Bornéo. Très petit et timide : il se tient en banc dans une eau douce et acide, sous des plantes denses. La taille adulte (≈ 2 cm) reste à confirmer : les sources divergent entre 2 et 3,5 cm.',
    tips: ['Au moins 8 individus, dans un bac calme.', 'Eau très douce et acide ; bois et feuilles appréciés.', 'Trop petit pour partager avec des poissons actifs ou voraces.'],
  },
  {
    id: 'cat_celestichthys_margaritatus', jump: 0.2, fr: 'Danio perlé galaxie', latin: 'Danio margaritatus', water: 'fresh', family: 'Cyprinidés', origin: 'Shan (Myanmar)',
    lvl: 2, price: 6, adult: 2.2, juv: 1.2, life: 3, growDays: 140, ma: 0.008,
    temp: [20, 23, 26], ph: [6.5, 7.5], gh: [5, 15], o2min: 4, nh3: 0.02, no2: 0.25, no3: 40,
    herb: 0.05, eats: ['micro', 'flakes', 'frozen'], mouth: 0, predator: false, zone: [0.45, 0.25], school: 6, aggr: 0.02, terr: 0,
    noct: 0, speed: 1.5, hide: 0.45, flow: 0.12, suscept: 0.6, hardy: 0.4, graze: 0, minL: 45,
    repro: { type: 'egg-scatter', matDays: 180, eggs: [10, 30], hatchH: 72, needCover: 0.3, fryLen: 0.12, implemented: true },
    look: { hgt: 0.26, belly: 0.5, head: 0.5, back: 0.5, tail: std(), dors: { a: 0.6, b: 0.78, h: 0.12, c: '#d94a2a' }, anal: { a: 0.55, b: 0.8, h: 0.1, c: '#d94a2a' },
      cols: { top: '#2f4a6a', mid: '#4a6a8a', low: '#d8532f', fin: 'rgba(220,80,45,0.55)' },
      pat: [{ t: 'spots', c: '#f1e9c8', n: 10, r: 0.025, y: -0.05, a: 0.1, b: 0.92 }] },
    desc: 'Minuscule danio sombre piqueté de perles claires, aux nageoires rouges chez le mâle. Timide et grégaire, il demande un bac calme et planté. Le mâle a un coussinet noir sur la mâchoire inférieure ; la femelle une tache noire à la base de l’anale.',
    tips: ['Au moins 6 individus ; davantage les rassure.', 'Bac calme et bien planté, sans compagnons agités.', 'Le mâle se colore en parade.'],
  },
  {
    id: 'cat_crossocheilus_oblongus', jump: 0.3, fr: 'Mangeur d’algues siamois', latin: 'Crossocheilus oblongus', water: 'fresh', family: 'Cyprinidés', origin: 'Asie du Sud-Est (Thaïlande, Malaisie, Indonésie)',
    lvl: 2, price: 7, adult: 16, juv: 4.5, life: 10, growDays: 420, ma: 0.0075,
    temp: [22, 25, 28], ph: [6.0, 8.0], gh: [5, 20], o2min: 4.5, nh3: 0.03, no2: 0.3, no3: 40,
    herb: 0.7, eats: ['wafer', 'nori', 'flakes'], mouth: 0.05, predator: false, zone: [0.2, 0.25], school: 3, aggr: 0.05, terr: 0,
    noct: 0, speed: 2.4, hide: 0.3, flow: 0.55, suscept: 0.45, hardy: 0.6, graze: 0.8, minL: 100,
    repro: { type: 'none', matDays: 540, implemented: false },
    look: { hgt: 0.2, belly: 0.5, head: 0.6, back: 0.5, tail: std(), dors: { a: 0.4, b: 0.62, h: 0.2 }, flat: true,
      cols: { top: '#7a6a4a', mid: '#b3a37e', low: '#e8e2cc', fin: 'rgba(210,200,170,0.45)' },
      pat: [{ t: 'hstripe', y: 0.0, w: 0.07, c: '#1d1a14', a: 0.1, b: 1 }] },
    desc: 'Brouteur d’algues allongé à la bande sombre qui traverse l’œil jusqu’à la caudale. Actif, il aime un courant soutenu et broute le biofilm. Le nom commercial est appliqué à plusieurs espèces voisines : l’identité exacte du poisson de commerce est à confirmer.',
    tips: ['Courant soutenu et bac long.', 'Complétez avec des légumes si les algues manquent.', 'Peut devenir territorial avec ses semblables en bac exigu.'],
  },
  {
    id: 'cat_chromobotia_macracanthus', jump: 0.3, fr: 'Loche clown', latin: 'Chromobotia macracanthus', water: 'fresh', family: 'Cobitidés', origin: 'Sumatra et Bornéo (Indonésie)',
    lvl: 3, price: 12, adult: 23.8, juv: 5, life: 20, growDays: 1200, ma: 0.016,
    temp: [24, 27, 30], ph: [5.0, 7.0], gh: [1, 12], o2min: 4.5, nh3: 0.03, no2: 0.3, no3: 40,
    herb: 0.25, eats: ['pellets', 'wafer', 'frozen', 'flakes'], mouth: 0.06, predator: false, zone: [0.15, 0.2], school: 6, aggr: 0.05, terr: 0,
    noct: 0.3, speed: 2.2, hide: 0.5, flow: 0.4, suscept: 0.65, hardy: 0.5, graze: 0.1, minL: 180,
    repro: { type: 'none', matDays: 2500, implemented: false },
    look: { hgt: 0.22, belly: 0.5, head: 0.6, back: 0.5, tail: std(), dors: { a: 0.45, b: 0.65, h: 0.2, c: '#d9391f' }, anal: { a: 0.6, b: 0.8, h: 0.1, c: '#d9391f' }, flat: true,
      cols: { top: '#e8a02f', mid: '#f0b13e', low: '#f7d06b', fin: 'rgba(220,70,40,0.7)' },
      pat: [{ t: 'bars', c: '#14110d', xs: [0.22, 0.52, 0.8], w: 0.1 }] },
    desc: 'Loche orange à trois bandes noires, sociable et vivante, qui se tient en groupe et peut atteindre 30 cm (≈ 23,8 cm de corps hors queue). Nécessite un très grand bac et vit plus de vingt ans.',
    tips: ['Au moins 6 individus.', 'Bac très grand et long ; ne l’achetez pas pour un petit volume.', 'Cachettes et couvercle bien ajusté : elle peut sauter.'],
  },
  {
    id: 'cat_trichopodus_leerii', jump: 0.2, fr: 'Gourami perlé', latin: 'Trichopodus leerii', water: 'fresh', family: 'Osphronémidés', origin: 'Thaïlande, Malaisie, Sumatra, Bornéo',
    lvl: 2, price: 9, adult: 9.85, juv: 4.5, life: 6, growDays: 300, ma: 0.0075,
    temp: [24, 27, 30], ph: [5.5, 8.0], gh: [2, 30], o2min: 2.5, nh3: 0.035, no2: 0.4, no3: 60,
    herb: 0.2, eats: ['flakes', 'micro', 'frozen', 'pellets'], mouth: 0.1, predator: false, zone: [0.3, 0.2], school: 1, aggr: 0.08, terr: 0,
    noct: 0, speed: 1.3, hide: 0.35, flow: 0.08, suscept: 0.5, hardy: 0.55, graze: 0, minL: 90,
    repro: { type: 'egg-pair', matDays: 300, eggs: [200, 800], hatchH: 36, guard: true, needCover: 0.25, fryLen: 0.3, implemented: true },
    look: { hgt: 0.5, belly: 0.5, head: 0.5, back: 0.5, tail: { type: 'round', len: 0.22, span: 0.3 }, dors: { a: 0.62, b: 0.92, h: 0.2 }, anal: { a: 0.28, b: 0.95, h: 0.22 }, pelv: { a: 0.35, h: 0.9, long: true, c: '#e08a2a' },
      cols: { top: '#8a7860', mid: '#b9a88a', low: '#dccbb0', fin: 'rgba(200,180,150,0.5)' },
      pat: [{ t: 'spots', c: '#f4efe0', n: 14, r: 0.016, y: 0, a: 0.15, b: 0.9 }, { t: 'hstripe', y: 0.02, w: 0.04, c: '#3a2a1a', a: 0.1, b: 0.97 }] },
    desc: 'Gourami paisible au corps piqueté de perles, aux longs filaments pelviens. Le mâle est plus coloré, avec la gorge orange à maturité, la dorsale plus pointue et l’anale plus longue. Longueur totale ≈ 12 cm. Il respire à la surface.',
    tips: ['Surface dégagée et courant faible.', 'Plantes flottantes appréciées.', 'Compagnons calmes ; les mâles peuvent se disputer.'],
  },
  {
    id: 'cat_melanotaenia_boesemani', jump: 0.35, fr: 'Poisson-arc-en-ciel de Boeseman', latin: 'Melanotaenia boesemani', water: 'fresh', family: 'Mélanotaeniidés', origin: 'Lacs Ayamaru, Nouvelle-Guinée occidentale',
    lvl: 3, price: 10, adult: 7, juv: 3.2, life: 7, growDays: 400, ma: 0.0145, maleScale: 1.29,
    temp: [24, 27, 30], ph: [7.0, 8.0], gh: [10, 20], o2min: 4.5, nh3: 0.03, no2: 0.3, no3: 40,
    herb: 0.2, eats: ['flakes', 'micro', 'frozen', 'pellets'], mouth: 0.05, predator: false, zone: [0.45, 0.3], school: 6, aggr: 0.05, terr: 0,
    noct: 0, speed: 3, hide: 0.25, flow: 0.55, suscept: 0.55, hardy: 0.5, graze: 0, minL: 120,
    repro: { type: 'egg-scatter', matDays: 300, eggs: [30, 100], hatchH: 168, needCover: 0.3, fryLen: 0.5, implemented: true },
    look: { hgt: 0.3, belly: 0.5, head: 0.5, back: 0.48, tail: std(), dors: { a: 0.45, b: 0.62, h: 0.22 }, anal: { a: 0.55, b: 0.88, h: 0.15 },
      cols: { top: '#4a5f8a', mid: '#6a82b0', low: '#e89a2f', fin: 'rgba(120,140,190,0.55)' },
      pat: [{ t: 'patch', c: '#e89a2f', x: 0.72, w: 0.3, a: 0.3, b: 1 }] },
    desc: 'Poisson-arc-en-ciel actif au corps bicolore, bleu-gris à l’avant et orange à l’arrière chez le mâle. Il aime l’eau dure et alcaline, un grand bac long et un banc. La plage de température est celle de la fiche la plus citée : d’autres guides donnent des valeurs plus basses.',
    tips: ['Banc d’au moins 6 individus, dans un bac long (120 cm).', 'Eau dure et alcaline ; il supporte mal l’eau douce acide.', 'Couvercle : il saute.'],
  },
  {
    id: 'cat_xenotoca_eiseni', jump: 0.3, fr: 'Goodéide à queue rouge', latin: 'Xenotoca eiseni', water: 'fresh', family: 'Goodéidés', origin: 'Río Ameca (Mexique)',
    lvl: 3, price: 9, adult: 5.9, juv: 2.4, life: 5, growDays: 250, ma: 0.0155, maleScale: 0.86,
    temp: [15, 23, 30], ph: [6.0, 8.0], gh: [10, 20], o2min: 4, nh3: 0.03, no2: 0.3, no3: 50,
    herb: 0.35, eats: ['flakes', 'micro', 'frozen', 'wafer'], mouth: 0.05, predator: false, zone: [0.35, 0.3], school: 4, aggr: 0.1, terr: 0,
    noct: 0, speed: 2.2, hide: 0.3, flow: 0.4, suscept: 0.5, hardy: 0.55, graze: 0.2, minL: 60,
    repro: { type: 'livebearer', gestDays: 49, brood: [5, 50], matDays: 140, cooldownDays: 14, fryLen: 1.3, implemented: true },
    look: { hgt: 0.28, belly: 0.4, head: 0.5, back: 0.5, tail: { type: 'round', len: 0.26, span: 0.28, c: '#d8402a' }, dors: { a: 0.6, b: 0.8, h: 0.18 }, anal: { a: 0.5, b: 0.75, h: 0.14 },
      cols: { top: '#7a6a3a', mid: '#b5a050', low: '#e6dcb0', fin: 'rgba(215,70,40,0.6)' },
      pat: [{ t: 'rear', c: '#d8402a', a: 0.65, y: 0 }] },
    desc: 'Vivipare mexicain à queue rouge orangé, plus vif chez le mâle qui porte une bosse derrière la tête et une encoche à l’anale. Les petits naissent grands. Longueur totale : mâle ≈ 6 cm, femelle ≈ 7 cm. La fiche la plus citée donne 15 à 30 °C ; d’autres guides restent entre 15 et 25 °C.',
    tips: ['Eau dure ; il tolère une grande plage de température.', 'La femelle doit être fécondée à chaque portée.', 'Les mâles se poursuivent : gardez plus de femelles.'],
  },
  {
    id: 'cat_carinotetraodon_travancoricus', jump: 0.1, fr: 'Tétrodon nain de Malabar', latin: 'Carinotetraodon travancoricus', water: 'fresh', family: 'Tétraodontidés', origin: 'Kerala (Inde du Sud-Ouest)',
    lvl: 3, price: 8, adult: 2.68, juv: 1.3, life: 4, growDays: 200, ma: 0.04,
    temp: [22, 25, 28], ph: [6.8, 8.0], gh: [5, 25], o2min: 4, nh3: 0.02, no2: 0.2, no3: 30,
    herb: 0.05, eats: ['frozen', 'micro'], mouth: 0.05, predator: false, zone: [0.3, 0.3], school: 1, aggr: 0.4, terr: 0,
    noct: 0, speed: 1.2, hide: 0.4, flow: 0.15, suscept: 0.65, hardy: 0.4, graze: 0, minL: 40,
    repro: { type: 'none', matDays: 300, implemented: false },
    look: { hgt: 0.5, belly: 0.5, head: 0.3, back: 0.5, tail: { type: 'round', len: 0.2, span: 0.2 },
      cols: { top: '#8a8a2a', mid: '#c9c23a', low: '#f1ecb8', fin: 'rgba(230,220,120,0.5)' },
      pat: [{ t: 'spots', c: '#3a3a10', n: 8, r: 0.03, y: 0.1, a: 0.1, b: 0.8 }] },
    desc: 'Le plus petit tétrodon d’eau douce, jaune moucheté de sombre, aux yeux mobiles. Il se nourrit de proies vivantes ou surgelées, de coquillages et de petits escargots, et mord les nageoires : mieux vaut un bac d’espèce, très propre et stable. Longueur totale ≈ 3,5 cm (corps de 2,7 cm).',
    tips: ['Eau propre et stable : il est très sensible à sa dégradation.', 'Aliments à coquille de temps en temps, pour user ses dents.', 'Pas de poissons à longues nageoires.'],
  },
  {
    id: 'cat_heros_severus', jump: 0.2, fr: 'Cichlidé sévère', latin: 'Heros severus', water: 'fresh', family: 'Cichlidés', origin: 'Bassin amazonien (Guyane, Brésil, Colombie)',
    lvl: 3, price: 22, adult: 20, juv: 6, life: 10, growDays: 650, ma: 0.02,
    temp: [24, 27, 29], ph: [5.5, 7.5], gh: [4, 12], o2min: 4, nh3: 0.03, no2: 0.3, no3: 50,
    herb: 0.4, eats: ['pellets', 'flakes', 'frozen', 'nori'], mouth: 0.25, predator: false, zone: [0.35, 0.3], school: 1, aggr: 0.25, terr: 40,
    noct: 0, speed: 2, hide: 0.3, flow: 0.25, suscept: 0.5, hardy: 0.6, graze: 0.05, minL: 120,
    repro: { type: 'egg-pair', matDays: 540, eggs: [200, 1000], hatchH: 72, guard: true, needCover: 0.2, fryLen: 0.5, implemented: true },
    look: { hgt: 0.62, belly: 0.5, head: 0.5, back: 0.5, tail: { type: 'round', len: 0.2, span: 0.3 }, dors: { a: 0.35, b: 0.95, h: 0.25 }, anal: { a: 0.45, b: 0.95, h: 0.22 }, pelv: { a: 0.4, h: 0.4 },
      cols: { top: '#6a6a3a', mid: '#a0a050', low: '#d8d0a0', fin: 'rgba(170,150,70,0.55)' },
      pat: [{ t: 'bars', c: '#2a2a14', xs: [0.3, 0.45, 0.6, 0.75], w: 0.04 }] },
    desc: 'Grand cichlidé aplati latéralement, vert olive à bandes sombres, calme pour sa taille mais territorial à la ponte. Omnivore, plutôt végétarien ; il mange les petits poissons qu’il avale. Le nom commercial est partagé avec Heros efasciatus.',
    tips: ['Grand bac long (120 cm ou plus).', 'Eau tendre et légèrement acide pour la reproduction.', 'Évitez les très petits poissons.'],
  },
  {
    id: 'cat_aulonocara_baenschi', jump: 0.2, fr: 'Aulonocara de Benga', latin: 'Aulonocara baenschi', water: 'fresh', family: 'Cichlidés', origin: 'Lac Malawi',
    lvl: 3, price: 14, adult: 9, juv: 3.5, life: 8, growDays: 420, ma: 0.0185, maleScale: 1.33,
    temp: [25, 27, 29], ph: [7.5, 9.0], gh: [10, 25], o2min: 4.5, nh3: 0.03, no2: 0.3, no3: 40,
    herb: 0.15, eats: ['pellets', 'flakes', 'frozen'], mouth: 0.18, predator: false, zone: [0.3, 0.3], school: 1, aggr: 0.3, terr: 40,
    noct: 0, speed: 2, hide: 0.4, flow: 0.4, suscept: 0.5, hardy: 0.55, graze: 0, minL: 120,
    repro: { type: 'mouth', carrier: 'f', matDays: 360, eggs: [10, 40], hatchH: 672, guard: true, needCover: 0.2, fryLen: 0.9, implemented: true },
    look: { hgt: 0.3, belly: 0.5, head: 0.5, back: 0.48, tail: std('trunc'), dors: { a: 0.35, b: 0.93, h: 0.2, c: '#2c6fd6' }, anal: { a: 0.55, b: 0.88, h: 0.15 }, pelv: { a: 0.4, h: 0.3 },
      cols: { top: '#2f6bc8', mid: '#e9c33a', low: '#f6e58a', fin: 'rgba(50,110,210,0.55)' },
      pat: [] },
    desc: 'Cichlidé du lac Malawi : le mâle, jaune et bleu, est bien plus grand et coloré que la femelle, grise et argentée. La femelle incube les œufs en bouche (≈ 4 semaines selon les sources). Il demande une eau dure et alcaline stable. Taille : mâle ≈ 12 cm, femelle ≈ 9 cm.',
    tips: ['Eau dure et alcaline ; pH 7,5 et plus.', 'Un mâle pour plusieurs femelles ; cachettes et roches.', 'Évitez les poissons très agressifs.'],
  },
];

const SF = (url: string, field: string, value: string, note?: string): Evidence => ({ source: 'Seriously Fish', url, accessed: '2026-12-16', field, value, confidence: 'medium', note });
const OTHER = (source: string, url: string, field: string, value: string, note?: string): Evidence => ({ source, url, accessed: '2026-12-16', field, value, confidence: 'low', note });
const DESIGN = 'Valeurs de tolérance (ammoniaque, nitrites, nitrates), comportement, vitesse, prix, niveau, reproduction non sourcée : paramètres de conception, aucune source consultée.';

export const SPECIES_META_E: SpeciesMeta[] = [
  { id: 'cat_hyphessobrycon_herbertaxelrodi', taxon: 'Hyphessobrycon herbertaxelrodi', synonyms: [], status: 'provisional', evidence: [
    SF('https://www.seriouslyfish.com/species/hyphessobrycon-herbertaxelrodi', 'température, pH, dureté', '20–28 °C ; pH 5,0–7,5 ; 1–12 dGH', 'Dureté : de 3 à 25 dGH selon d’autres sites.'),
    OTHER('TFH Magazine', 'https://www.tfhmagazine.com/articles/freshwater/hyphessobrycon-herbertaxelrodi', 'taille', '≈ 4 cm TL', DESIGN)] },
  { id: 'cat_nannostomus_beckfordi', taxon: 'Nannostomus beckfordi', synonyms: [], status: 'provisional', evidence: [
    SF('https://seriouslyfish.com/species/nannostomus-beckfordi', 'température, pH, dureté', '21–27 °C ; pH 5,0–8,0 ; 1–15 dGH'),
    OTHER('FishBase', 'https://www.fishbase.org/summary/Nannostomus-beckfordi', 'taille', '6,5 cm SL', DESIGN)] },
  { id: 'cat_boraras_brigittae', taxon: 'Boraras brigittae', synonyms: [], status: 'provisional', evidence: [
    SF('https://seriouslyfish.com/species/boraras-brigittae', 'température, pH, dureté, taille', '20–28 °C ; pH 4,0–7,0 ; 1–10 dGH ; 20 mm SL', 'Taille : 3,5 cm selon Fishkeeper ; divergence non tranchée.'),
    OTHER('Practical Fishkeeping', 'https://www.practicalfishkeeping.co.uk/features/chilli-rasbora-care-guide-boraras-brigittae/', 'dureté', '< 8 °dH', DESIGN)] },
  { id: 'cat_celestichthys_margaritatus', taxon: 'Danio margaritatus', synonyms: ['Celestichthys margaritatus'], status: 'provisional', evidence: [
    SF('https://www.seriouslyfish.com/species/celestichthys-margaritatus', 'température, pH, dureté, bac', '20–26 °C ; pH 6,5–7,5 ; 5–15 dGH ; base 45 × 30 cm'),
    OTHER('FishBase', 'https://www.fishbase.org/summary/63298', 'taille', '2,1 cm SL', DESIGN)] },
  { id: 'cat_crossocheilus_oblongus', taxon: 'Crossocheilus oblongus', synonyms: [], status: 'provisional', evidence: [
    OTHER('Aquarium Co-Op, Fishkeeper et autres guides', 'https://www.aquariumcoop.com/blogs/aquarium/siamese-algae-eater-care-guide', 'température, pH, dureté', '≈ 24–26 °C (20–28 selon guides) ; pH 6,0–8,0 ; 5–20 dGH', 'Seriously Fish n’est pas apparu dans la recherche. Le nom est souvent mal appliqué (FishBase).'),
    OTHER('FishBase', 'https://fishbase.se/summary/12063', 'taille', '16 cm SL', DESIGN)] },
  { id: 'cat_chromobotia_macracanthus', taxon: 'Chromobotia macracanthus', synonyms: [], status: 'provisional', evidence: [
    SF('https://seriouslyfish.com/species/chromobotia-macracanthus', 'température, pH, dureté, bac', '24–30 °C ; pH 5,0–7,0 ; 1–12 dGH ; base 180 × 60 cm', 'Taille maximale : 30,5 cm TL (FishBase) à 40 cm SL (Seriously Fish) ; 30 cm retenu.'),
    OTHER('FishBase', 'https://fishbase.se/summary/10897', 'taille', '30,5 cm TL', DESIGN)] },
  { id: 'cat_trichopodus_leerii', taxon: 'Trichopodus leerii', synonyms: ['Trichogaster leerii'], status: 'provisional', evidence: [
    SF('https://www.seriouslyfish.com/species/trichopodus-leerii', 'température, pH, dureté', '24–30 °C ; pH 5,5–8,0 ; 2–30 dGH ; base 90 × 30 cm'),
    OTHER('FishBase', 'https://www.fishbase.se/summary/4674', 'taille', '12 cm TL', DESIGN)] },
  { id: 'cat_melanotaenia_boesemani', taxon: 'Melanotaenia boesemani', synonyms: [], status: 'provisional', evidence: [
    SF('https://www.seriouslyfish.com/species/melanotaenia-boesemani', 'température, pH, dureté, bac', '27–30 °C ; pH 7,0–8,0 ; 10–20 °dH ; base 120 × 30 cm', 'D’autres guides donnent 21–26 °C : plage élargie à 24–30 °C, divergence non tranchée.'),
    OTHER('Georgia Aquarium', 'https://georgiaaquarium.org/?p=1580', 'taille', 'mâle 9 cm, femelle 7 cm', DESIGN)] },
  { id: 'cat_xenotoca_eiseni', taxon: 'Xenotoca eiseni', synonyms: [], status: 'provisional', evidence: [
    SF('https://www.seriouslyfish.com/species/xenotoca-eiseni', 'température, pH, dureté, gestation, portée', '15–30 °C ; pH 6,0–8,0 ; 10–20 dH ; gestation 7–8 semaines ; 5–50 jeunes ; base 60 × 30 cm', 'Université d’Exeter : gestation ≈ 6 semaines, jusqu’à 27 jeunes ; autres guides : 15–25 °C.'),
    OTHER('FishBase', 'https://www.fishbase.org/summary/11953', 'taille', 'mâle 6 cm, femelle 7 cm TL', DESIGN)] },
  { id: 'cat_carinotetraodon_travancoricus', taxon: 'Carinotetraodon travancoricus', synonyms: [], status: 'provisional', evidence: [
    SF('https://www.seriouslyfish.com/species/carinotetraodon-travancoricus', 'température, pH, dureté', '22–28 °C ; pH 6,8–8,0 ; 5–25 dGH', 'D’autres guides : pH 6,5–7,5 ou 7,5–8,3 ; 4–10 dH.'),
    OTHER('FishBase', 'https://www.fishbase.org/summary/25293', 'taille', '3,5 cm TL', DESIGN)] },
  { id: 'cat_heros_severus', taxon: 'Heros severus', synonyms: ['Heros efasciatus'], status: 'provisional', evidence: [
    OTHER('Guides d’aquariophilie (aquariadise, Aqua-fish, Fishtankadvisor)', 'https://seriouslyfish.com/species/heros-efasciatus', 'température, pH, dureté', '24–29 °C ; pH 5,5–7,5 ; 4–12 dH', 'Valeurs recoupées entre sites ; la page Seriously Fish n’a pas été lue en détail.'),
    OTHER('FishBase', 'https://fishbase.se/summary/3617', 'taille', '20 cm SL', DESIGN)] },
  { id: 'cat_aulonocara_baenschi', taxon: 'Aulonocara baenschi', synonyms: [], status: 'provisional', evidence: [
    SF('https://seriouslyfish.com/species/aulonocara-baenschi', 'température, pH, dureté, bac, taille', '25–29 °C ; pH 7,5–9,0 ; 10–25 dGH ; base 120 × 45 cm ; mâle 12 cm, femelle 9 cm SL', 'Incubation ≈ 4 semaines (une source) ; taille de portée non trouvée.'),
    OTHER('FishBase', 'https://fishbase.net.br/summary/2179', 'taille', '13 cm TL', DESIGN)] },
];
