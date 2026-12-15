export type WaterType = 'fresh' | 'salt';

/** Constantes d'accélération du temps (hybride). 1 minute réelle = 1 heure de développement biologique. */
export const ACCEL = {
  phys: 8,    // thermique, évaporation, échanges gazeux
  bio: 60,    // bactéries, plantes, algues, croissance, vieillissement, reproduction
  metab: 2,   // digestion / faim / excrétion (alimentation quasi temps réel)
  bact: 1,    // facteur de croissance des nitrifiants (0,3 en temps réel : cycle de 4 à 6 semaines)
};
/** Échelles de temps : « real » = vrai temps aquariophile (1 jour réel = 1 jour d'aquarium). */
export const TIME_SCALES = {
  real: { label: 'Temps réel : 1 jour réel = 1 jour d’aquarium (cycle de l’azote en semaines)', phys: 1, bio: 1, metab: 1, bact: 0.3 },
  // Master Prompt V2 §04 : temps hybride ×6 (1 h réelle = 6 h d'aquarium). La faim et la digestion restent à ×2 pour qu'un nourrissage
  // quotidien suffise ; la nourriture est apportée en temps réel, donc la matière excrétée suit la matière ingérée. Les bactéries
  // gardent le coefficient du temps réel (0,3) : un cycle de 4 à 8 semaines dure alors 5 à 9 jours réels.
  hybrid: { label: 'Hybride ×6 : 1 heure réelle = 6 heures d’aquarium, 1 jour = 6 jours (expérimental : bac peuplé non validé, sans plafond d’absence)', phys: 6, bio: 6, metab: 2, bact: 0.3 },
  fast: { label: 'Accéléré : 1 minute réelle = 1 heure biologique (par défaut)', phys: 8, bio: 60, metab: 2, bact: 1 },
} as const;
export type TimeScaleId = keyof typeof TIME_SCALES;
export function setTimeScale(id: string | undefined) { const t = TIME_SCALES[id as TimeScaleId] ?? TIME_SCALES.fast; ACCEL.phys = t.phys; ACCEL.bio = t.bio; ACCEL.metab = t.metab; ACCEL.bact = t.bact; }

export interface Water {
  temp: number;      // °C
  alk: number;       // dKH (alcalinité carbonatée)
  ca: number;        // mg/L
  mg: number;        // mg/L
  sal: number;       // ‰ (g/kg)
  o2: number;        // mg/L
  co2: number;       // mg/L
  tan: number;       // azote ammoniacal total, mg/L (en N)
  no2: number;       // mg/L (en N)
  no3: number;       // mg/L (en N)
  po4: number;       // mg/L (en PO4)
  tannin: number;    // 0..1+ (acides humiques, teinte)
  chlorine: number;  // mg/L
  ph: number;        // calculé
  L: number;         // volume d'eau réel dans le bac (litres)
}

export interface TankBio {
  aob: number; nob: number;     // capacité bactérienne (mg N/h) oxydeurs d'ammoniac / de nitrites
  algaeG: number;               // algues sur vitres 0..1
  diatom?: number;              // dépôt brun de diatomées sur vitres et sol 0..1 (bacs jeunes) — absent dans les anciennes sauvegardes
  cyano?: number;               // tapis de cyanobactéries (voile visqueux sur le sol) 0..1 ; absent = aucun
  snails?: number;              // passager clandestin d'eau douce : escargots de plantes (physes, planorbes) 0..1 ; introduits seulement par des plantes
  flat?: number;                // passager clandestin marin : vers plats (planaires récifaux) 0..1 ; introduits par une roche vivante ou une bouture
  aiptasia?: number;            // passager clandestin marin : population d'Aiptasia 0..1 (0/absent = aucune) ; introduit seulement par une roche vivante
  ageH?: number;                // heures de biologie écoulées depuis la mise en eau (sert à la « jeunesse » du bac)
  algaeW: number;               // eau verte 0..1
  detW: number; detS: number;   // détritus en suspension / au fond (mg)
  pathogens: number;            // charge pathogène (0..1+)
  pathKind: string;
  med: number; medKind: string; // concentration totale de traitement et substance dominante (dérivées de `meds`)
  meds?: Record<string, number>; // concentration par substance (produit du catalogue)
}

export interface EquipState {
  on: boolean;
  wear: number;                 // 0..1
  hours: number;
  broken: null | 'dead' | 'stuck';
  clog: number;                 // 0..1 (filtres)
  setpoint?: number;            // chauffage/refroidisseur
  power?: number;               // 0..1 réglage
  on_h?: number; off_h?: number;// photopériode (heure réelle)
  ramp?: number; tone?: number; // rampe haut de gamme : durée d'aube/crépuscule (h) et décalage de teinte (-1 chaud … +1 froid)
  stock?: number;               // consommable embarqué (CO2 g, eau L, nourriture g)
  lowAlert?: 0 | 1 | 2;         // osmolateur : alertes déjà données (1 = presque vide, 2 = vide) ; remis à 0 après remplissage
  food?: string; times?: number[]; dose?: number; lastDrop?: number;
  duty?: number;                // rapport cyclique instantané 0..1
  media?: number;               // âge des médias (0..1)
  boughtH?: number;             // heures de bac à l'installation (point de départ de la garantie) ; absent = ancienne partie, garantie inconnue
  ref?: string;                 // référence de l'appareil (facture, SAV)
  sav?: string;                 // identifiant du dossier SAV en cours : l'appareil est chez le fournisseur
}

export interface PlacedItem {
  uid: string;
  kind: 'rock' | 'wood' | 'plant' | 'equip';
  def: string;
  size: number;                 // index de taille
  x: number; y: number; z: number; // cm depuis la paroi gauche, hauteur (cm) ; z 0 (fond) .. 1 (devant)
  rot: number; flip: boolean; seed: number;
  bio?: number;                 // plante : biomasse relative
  hue?: number;
  eq?: EquipState;
  since?: number;               // date (ms) de pose ou du dernier déplacement : un décor récent attire les poissons curieux
}

export type FishState = 'cruise' | 'school' | 'forage' | 'rest' | 'flee' | 'hunt' | 'defend' | 'spawn' | 'dead';
export interface Fish {
  id: number; sp: string; sex: 'm' | 'f';
  ageH: number; len: number;
  gut: number; reserve: number; health: number; stress: number;
  disease: null | { id: string; sev: number };
  traits: { bold: number; soc: number; act: number; app: number; aggr: number };
  hue: number;
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  state: FishState; stateT: number; target: number;
  home: { x: number; y: number; z: number };
  preg?: { t: number; n: number };
  cause?: string;
  shell?: 'turbinated' | 'conical';   // bernard-l'ermite : forme de la coquille portée (affichage 3D) ; absent = tirée au sort à la première occasion
  shellSwaps?: number;               // nombre d'échanges de coquille réalisés (le rendu 3D rejoue le clip à chaque incrément)
  shellLen?: number;                 // longueur au dernier échange (cm) : sert à détecter qu'il a grandi
  quarantineH?: number;
  pers?: boolean;                    // personnalité déjà étirée (espèces à `persona`) : sert à migrer les anciennes parties une seule fois
  cur?: string;                      // décor récent vers lequel ce poisson s'est déjà dirigé (comportement, non sauvegardé utilement)
  name?: string;
  robe?: string;                      // souche de couleur (src/data/robes.ts) ; absent = robe de base
  win?: boolean; harass?: number; carrier?: boolean; cd?: number; deadH?: number; mate?: number; lenMax: number; fed?: number; bred?: boolean; dmgBy?: Record<string, number>;
}

export interface Food { id: number; kind: string; x: number; y: number; z: number; vy: number; mass: number; age: number; landed: boolean; }

export interface TankDims { l: number; h: number; d: number; glass: number; }
export interface SubstrateState { def: string; depth: number; slope: number; liters: number; age: number; }

export interface Clutch { id: number; sp: string; x: number; y: number; z: number; n: number; t: number; t0?: number; by: number; guard: boolean;
  /** Support de ponte (rasbora : face inférieure d'une feuille ; pseudochromis : abri). */
  site?: 'leaf' | 'cave' | 'open';
  /** Œufs incubés en bouche : ils suivent le porteur (`by`), ne sont ni mangés ni moisis, et sont perdus si le porteur meurt ou s'affaiblit. */
  carried?: boolean }
export interface Tank {
  id: string; name: string; waterType: WaterType; dims: TankDims;
  model: string;               // 'start1000' | 'std60' | 'custom' …
  filled: boolean;
  water: Water;
  substrate: SubstrateState | null;
  items: PlacedItem[];
  fish: Fish[];
  food: Food[];
  bio: TankBio;
  cabinet: boolean;
  quarantine: boolean;
  createdAt: number;
  log: { t: number; h: number }[];
  history: HistPoint[];
  tests: Record<string, { v: number; t: number; label?: string }>;
  stats: { cleanDays: number; stableDays: number; maxPop: number; births: number; deaths: number; cycled: boolean };
  gameH: number;               // heures de jeu écoulées pour ce bac
  lastWC: number;
  settings: { tech: boolean };
  clutches?: Clutch[];
  /** Journal annoté : notes du joueur (les événements du moteur restent dans Game.log). */
  notes?: JournalNote[];
  /** Coupure de courant en cours : heures RÉELLES restantes (tout le matériel s'arrête). */
  outage?: number;
  /** Fuite de joint en cours : fraction du volume perdue par heure de bac (PARAMÈTRE DE CONCEPTION). Absent = étanche. */
  leak?: number;
  coldwave?: boolean;           // vague de froid en cours (messages de début et de fin)
  heatwave?: boolean;           // canicule en cours (sert aux messages de début et de fin)
  /** Coraux (eau de mer). Absent = aucun : les anciennes sauvegardes restent valides. */
  corals?: Coral[];
  /** Coquilles vides de rechange posées dans le bac (bernard-l'ermite). */
  shells?: number;
}
/** Corail posé sur une roche d'un bac d'eau de mer. `size` 0..1.15 = taille relative à la colonie adulte ; `health` = tissu vivant (1 sain, 0 squelette nu) ; `bleach` 0..1 ; `stress` = dernière contrainte combinée 0..1. */
export interface Coral { uid: string; def: string; rock: string; x: number; y: number; z: number; size: number; health: number; bleach: number; stress: number; open: number; ageH: number; seed: number; dead?: boolean; fallen?: boolean }
export interface HistPoint { t: number; temp: number; ph: number; tan: number; no2: number; no3: number; o2: number; po4: number; kh: number; sal: number }

/** Note du joueur dans le journal d'un bac. `ctx` = ce que le joueur pouvait observer à ce moment (jamais une valeur interne non mesurée). */
export interface JournalNote { id: string; t: number; text: string; tag: 'observation' | 'action' | 'question' | 'idee'; edited?: boolean; ctx?: { fish: number; wcH: number | null; filled: boolean; tests: Record<string, { v: number; ageH: number }> } }
/** `act` : l'entrée est une action du joueur (clé de regroupement) ; `n` : nombre de répétitions regroupées. */
/** Commande passée sur le catalogue commun : payée à la commande, livrée plus tard (temps réel), traitée même hors ligne. */
/** Annonce d'occasion (LeBonFish). `seller/rating/sales/claim` sont ce que voit le joueur ; le reste est l'état RÉEL, caché jusqu'à l'usage. */
export interface UsedInfo { seller: string; rating: number; sales: number; claim: string; wear?: number; hours?: number; defect?: 'dead' | 'stuck'; carrier?: boolean; lenFrac?: number }
/** Annonce de vente du joueur sur LeBonFish. Le poisson reste dans son bac jusqu'à la vente. */
export interface Listing { id: string; tank: string; fishId: number; sp: string; len: number; price: number; honest: boolean; placed: number; resolveAt: number; status: 'active' | 'vendue' | 'expiree' | 'annulee'; rating?: number; note?: string }
/** Avis laissés par les acheteurs au joueur-vendeur. La note affichée est la moyenne des 20 derniers. */
export interface RepEntry { t: number; stars: number; sp: string; note: string }
export interface OrderLine { offerId: string; kind: 'fish' | 'food' | 'consumable' | 'equip' | 'plant' | 'hard' | 'part' | 'substrate' | 'coral'; defId: string; name: string; qty: number; unit: number; size?: number; used?: UsedInfo }
/** Colis reçus, pas encore installés (matériel, plantes, décor) : payés à la commande, installés par le joueur dans le bac de son choix. */
export interface DepotItem { kind: 'equip' | 'plant' | 'hard' | 'part' | 'coral'; defId: string; size?: number; name: string; qty: number; used?: UsedInfo }
export interface Order { id: string; supplier: string; tank?: string; acclimate?: boolean; lines: OrderLine[]; goods: number; shipping: number; express: boolean; placed: number; shipAt: number; eta: number; status: 'commandee' | 'expediee' | 'livree' | 'annulee' | 'retournee'; note?: string }
/** Dossier SAV : retour d'un appareil en panne au fournisseur (gratuit sous garantie), avec délai réel. */
export interface Ticket { id: string; tank: string; uid: string; defId: string; name: string; warranty: boolean; cost: number; placed: number; eta: number; status: 'en_cours' | 'termine' | 'annule'; note?: string }
/** Missions périodiques : un jeu de repères par période (jour, semaine, mois). `base` = compteurs au début de la période ; `done` = missions déjà récompensées. */
export interface QuetePeriode { key: string; base: Record<string, number>; done: string[] }
/** Série de jours où toutes les missions quotidiennes ont été terminées. `day` = clé du dernier jour crédité ; `jokers` = jours de repos pardonnés. */
export interface Serie { n: number; best: number; jokers: number; day: string }
export interface Quetes { d?: QuetePeriode; w?: QuetePeriode; m?: QuetePeriode; lancement?: boolean; lancementPaid?: string[]; serie?: Serie }
export interface LogEntry { t: number; lvl: 'info' | 'warn' | 'bad' | 'good'; msg: string; tank?: string; act?: string; n?: number }

export interface Game {
  v: number;
  /** Révision des données de référence : 2 = discus ramené à 14 cm (une sauvegarde sans ce champ est en révision 1). */
  rev?: number;
  created: number; lastSeen: number;
  /** Commandes du catalogue commun (voir sim/commerce.ts) et ventes du jour par offre (stocks). */
  orders?: Order[]; listings?: Listing[]; rep?: RepEntry[]; depot?: DepotItem[]; tickets?: Ticket[]; quetes?: Quetes; market?: { day: number; sold: Record<string, number> };
  money: number; xp: number;
  tanks: Tank[]; active: string;
  /** Partie commencée sans aquarium (n'a jamais acheté de bac). Seule une telle partie peut être sauvegardée sans bac. */
  emptyStart?: boolean;
  inv: Record<string, number>;   // consommables
  ach: string[];                 // succès
  seen: string[];                // fiches découvertes
  learned: Record<string, number>;
  /** Biais persistant de chaque appareil de test (tirage unique par partie) : erreur systématique, pas de bruit à chaque lecture. */
  calib?: Record<string, number>;
  settings: { unlockAll?: boolean; passiveIncome?: boolean; assist?: boolean; sound: boolean; volume: number; pedagogic: boolean; quality: 'auto' | 'high' | 'low'; tutorial: boolean; wallAuto?: boolean; wallClock?: boolean; wallFps?: number; wallProfile?: string; timeScale?: string; wallAdapt?: boolean };
  stock: { saltL: number; saltReady: number; saltSal: number };  // eau de mer préparée
  log: LogEntry[];
  nid: number;
  ledger: { spent: number; earned: number; power: number };
  tutorialDone: boolean;
}
