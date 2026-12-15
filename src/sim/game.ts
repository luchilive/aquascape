import { ACCEL, type Fish, type Game, type PlacedItem, type Tank, type WaterType } from '../core/types';
import { clamp, eur, fmt, gauss, rr, uid } from '../core/util';
import { CONSUMABLES, consById, eqById, FOODS, foodById, TANK_MODELS } from '../data/equipment';
import { isMed, medsOf, syncMeds } from '../data/meds';
import { hardById, PLANTS, plantById, substrateById, SUBSTRATES } from '../data/materials';
import { coralById } from '../data/corals';
import { SPECIES, speciesById } from '../data/species';
import { freshWater, mixInto, TAP, SEA, calcPH, gh as ghOf, nh3ppm, no3ppm, no2ppm, nh4ppm, o2sat } from './chem';
import { readSave, validateGame, writeSave } from '../core/store';
import { checksum } from '../core/transfer';
import { processOrders } from './commerce';
import { processListings, quarantineDone } from './reputation';
import { processService } from './service';
import { ALGAE_N_PER_M2, bacteriaCapacity, feedAbstract, logAct, logTo, stepTank, type Env } from './step';
import { ROCK_SAT_KG_L, derive, floorAt, itemSize, markDirty, newEquipState, newTank, substrateLiters, waterHeight, innerDims, systemVolume } from './tank';
import { makeFish, fishMass } from './fish';

export const SAVE_KEY = 'aquascape.save.v1';
let saveKey = SAVE_KEY;
export const useSaveKey = (k: string) => { saveKey = k; };
export const INCOME_PER_HOUR = 14;     // € de jeu par heure réelle (même hors connexion)
export const MAX_OFFLINE_S = 7 * 86400;
export const LEVELS = [0, 80, 250, 550, 1000, 1700, 2600, 3800];
export const levelOf = (xp: number) => { let l = 1; for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i]) l = i + 1; return l; };
export const level = (g: Game) => levelOf(g.xp);

export const START_DIMS = { l: 160, h: 85, d: 75, glass: 12 };

export function newGame(waterType: WaterType, tankName: string): Game {
  const t = newTank(tankName || 'Mon aquarium', waterType, { ...START_DIMS }, 'start1000');
  const g: Game = {
    v: 1, rev: SAVE_REV, created: Date.now(), lastSeen: Date.now(), money: 3500, xp: 0, tanks: [t], active: t.id,
    inv: { flakes: 100, micro: 50, conditioner: 20, rg_ph: 15, rg_nh: 15, rg_no2: 15, rg_no3: 15, rg_gh: 15, rg_kh: 15, ...(waterType === 'salt' ? { rg_sal: 1, rg_ca: 8, rg_mg: 8, salt: 0 } : {}) },
    ach: [], seen: [], learned: {}, settings: { sound: false, volume: 0.5, pedagogic: false, quality: 'auto', tutorial: true },
    stock: { saltL: 0, saltReady: 0, saltSal: 35 }, log: [], nid: 1, ledger: { spent: 0, earned: 0, power: 0 }, tutorialDone: false,
  };
  logTo(g, 'info', `Bienvenue ! Votre aquarium vide de 1 000 L vous attend. Commencez par choisir un substrat.`, t);
  return g;
}

export const activeTankOpt = (g: Game): Tank | undefined => g.tanks.find((t) => t.id === g.active) ?? g.tanks[0];
export const activeTank = (g: Game): Tank => { const t = activeTankOpt(g); if (!t) throw new Error('Aucun aquarium : la partie commence sans bac, achetez-en un d’abord.'); return t; };

export const CAPITAL_STANDARD = 4000;
/** Nouvelle partie « de zéro » : aucun aquarium, aucun matériel, aucun stock ; seulement un capital (4 000 € par défaut).
 *  Les consommables, le matériel et le premier bac s'achètent ensuite. `unlockAll` : pas de déverrouillage par niveau. */
export function newGameEmpty(o: { capital?: number; unlockAll?: boolean } = {}): Game {
  const cap = Number.isFinite(o.capital) ? Math.min(1_000_000, Math.max(0, Math.round(o.capital as number))) : CAPITAL_STANDARD;
  const g: Game = {
    v: 1, rev: SAVE_REV, created: Date.now(), lastSeen: Date.now(), money: cap, xp: 0, tanks: [], active: '', emptyStart: true, inv: {},
    ach: [], seen: [], learned: {}, settings: { unlockAll: o.unlockAll ?? true, passiveIncome: false, sound: false, volume: 0.5, pedagogic: false, quality: 'auto', tutorial: true },
    stock: { saltL: 0, saltReady: 0, saltSal: 35 }, log: [], nid: 1, ledger: { spent: 0, earned: 0, power: 0 }, tutorialDone: false,
  };
  logTo(g, 'info', `Nouvelle partie : ${cap.toLocaleString('fr-FR')} € de capital, ni aquarium ni matériel. À vous de construire.`);
  return g;
}
export function canAfford(g: Game, p: number) { return g.money >= p; }
export function spend(g: Game, p: number) { g.money -= p; g.ledger.spent += p; }
export function earn(g: Game, p: number) { g.money += p; g.ledger.earned += p; }
export function awardXP(g: Game, n: number, why?: string) {
  const before = level(g); g.xp += n;
  if (why) logTo(g, 'good', `+${n} XP — ${why}`);
  const after = level(g);
  if (after > before) logTo(g, 'good', `Niveau ${after} atteint ! De nouveaux éléments sont disponibles dans la boutique.`);
}
/** Partie libre (`settings.unlockAll`) : tout le catalogue est accessible dès le départ, le joueur n'est bloqué que par son budget. */
export const hasUnlocked = (g: Game, lvl: number) => !!g.settings.unlockAll || level(g) >= lvl;

export type Res = { ok: boolean; msg: string };
const ok = (msg = ''): Res => ({ ok: true, msg });
const no = (msg: string): Res => ({ ok: false, msg });

// ───────── Environnement temporel
/**
 * Canicule (référentiel des incidents §14) : déterminée par l'ANNÉE et la date (hachage), donc identique à chaque lecture et sans double tirage au rattrapage hors ligne.
 * PARAMÈTRES DE CONCEPTION (aucune donnée sourcée) : 35 % des étés en ont une, début entre le jour 165 et 235 de l'année, durée 4 à 9 jours (minDays + 0 à extraDays), +5 °C sur la température de la pièce.
 */
export const HEATWAVE = { yearP: 0.35, startMin: 165, startSpan: 70, minDays: 4, extraDays: 5, add: 5 } as const;
const hash01 = (n: number) => { let x = (n * 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; };
export function heatwaveAt(ms: number): number {
  const d = new Date(ms); const y = d.getFullYear();
  if (hash01(y * 7 + 1) >= HEATWAVE.yearP) return 0;
  const start = HEATWAVE.startMin + Math.floor(hash01(y * 7 + 2) * HEATWAVE.startSpan), len = HEATWAVE.minDays + Math.floor(hash01(y * 7 + 3) * (HEATWAVE.extraDays + 1));
  const doy = Math.floor((ms - new Date(y, 0, 1).getTime()) / 86400000) + 1;
  return doy >= start && doy < start + len ? HEATWAVE.add : 0;
}
/**
 * Vague de froid (référentiel des incidents §14) : même principe que la canicule (hachage de l'ANNÉE, donc sans double tirage au rattrapage hors ligne).
 * PARAMÈTRES DE CONCEPTION (aucune donnée sourcée) : 25 % des hivers en ont une, début entre le jour 10 et le jour 70 de l'année, durée 3 à 7 jours, −5 °C sur la température de la pièce.
 */
export const COLDWAVE = { yearP: 0.25, startMin: 10, startSpan: 60, minDays: 3, extraDays: 4, sub: 5 } as const;
export function coldwaveAt(ms: number): number {
  const d = new Date(ms); const y = d.getFullYear();
  if (hash01(y * 7 + 4) >= COLDWAVE.yearP) return 0;
  const start = COLDWAVE.startMin + Math.floor(hash01(y * 7 + 5) * COLDWAVE.startSpan), len = COLDWAVE.minDays + Math.floor(hash01(y * 7 + 6) * (COLDWAVE.extraDays + 1));
  const doy = Math.floor((ms - new Date(y, 0, 1).getTime()) / 86400000) + 1;
  return doy >= start && doy < start + len ? COLDWAVE.sub : 0;
}
export function envAt(ms: number, online: boolean): Env {
  const d = new Date(ms);
  const hour = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
  const doy = (d.getMonth() * 30.4 + d.getDate());
  const season = 2.2 * Math.sin(2 * Math.PI * (doy - 110) / 365);
  const room = 20.5 + season + 1.6 * Math.sin(2 * Math.PI * (hour - 15) / 24);
  const heat = heatwaveAt(ms), cold = coldwaveAt(ms);
  return { now: ms, hour, room: room + heat - cold, online, heat, cold };
}

export interface Report { seconds: number; income: number; power: number; events: { lvl: string; msg: string }[]; deaths: number }
/** Fait avancer la simulation de `seconds` réelles à partir de `fromMs`. */
export function simulate(g: Game, seconds: number, fromMs: number, online: boolean): Report {
  // Master Prompt V2 §04 : plus de plafond d'absence. Seule l'ancienne échelle « accélérée » (×60) le conserve : sans lui,
  // un mois d'absence y vaudrait 5 ans d'aquarium. Le coût d'un rattrapage est mesuré (~0,03 ms par pas de 240 s, 1 an ≈ 4 s).
  const el = ACCEL.bio > 10 ? Math.min(seconds, MAX_OFFLINE_S) : seconds;
  const logStart = g.log.length; const p0 = g.ledger.power; const d0 = g.tanks.reduce((s, t) => s + t.stats.deaths, 0);
  if (el <= 0) return { seconds: 0, income: 0, power: 0, events: [], deaths: 0 };
  const base = el > 86400 ? 240 : el > 7200 ? 120 : 60;
  const step = online ? 1 : Math.min(600, Math.max(base, Math.ceil(el / 400_000))); // au plus ~400 000 pas, même après des années
  let done = 0;
  while (done < el) {
    const dt = Math.min(step, el - done);
    const env = envAt(fromMs + (done + dt) * 1000, online);
    for (const t of g.tanks) stepTank(g, t, dt, env);
    done += dt;
  }
  // Revenu passif : seulement pour les anciennes parties (sans le réglage) ; les parties de zéro ne gagnent que ce qu'elles gagnent réellement (ventes, etc.)
  processOrders(g, fromMs + el * 1000); processListings(g, fromMs + el * 1000); processService(g, fromMs + el * 1000);
  const inc = g.tanks.length && g.settings.passiveIncome !== false ? el / 3600 * INCOME_PER_HOUR : 0; earn(g, inc);
  const evs = g.log.slice(Math.max(0, logStart - 0)).map((e) => ({ lvl: e.lvl, msg: e.msg }));
  return { seconds: el, income: inc, power: g.ledger.power - p0, events: evs, deaths: g.tanks.reduce((s, t) => s + t.stats.deaths, 0) - d0 };
}

// ───────── Sauvegarde
let erased = false;
/** Efface à 100 % la partie courante (sauvegarde, copies de secours, copie d'avant import, copie corrompue, métadonnées) et coupe toute écriture ultérieure :
 *  sinon l'enregistrement automatique à la fermeture de la page recréerait la partie qu'on vient d'effacer. */
export function eraseSave(): number {
  erased = true; let n = 0;
  const keys: string[] = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k) keys.push(k); }
  for (const k of keys) if (k === saveKey || k.startsWith(saveKey + '.')) { localStorage.removeItem(k); n++; }
  return n;
}
// Une autre fenêtre du même jeu vient d'effacer la partie : on cesse d'écrire (sinon l'enregistrement automatique la recréerait) et on recharge.
if (typeof addEventListener === 'function' && typeof window !== 'undefined') addEventListener('storage', (e) => {
  if (e.key === saveKey && e.newValue === null && !erased) { erased = true; try { location.reload(); } catch { /* hors navigateur */ } }
});
export function save(g: Game): boolean {
  if (erased) return false;
  try { g.lastSeen = Date.now(); return writeSave(saveKey, JSON.stringify(g)) === 'ok'; } catch { return false; }
}
export function load(): Game | null {
  try {
    const raw = readSave(saveKey); if (!raw) return null;
    const g = JSON.parse(raw) as Game;
    if (validateGame(g)) { keepCorrupt(raw); return null; }
    return migrate(g);
  } catch { try { keepCorrupt(localStorage.getItem(saveKey)); } catch { /* rien à garder */ } return null; }
}
/** Une sauvegarde illisible n'est jamais écrasée sans trace : copie conservée sous « .corrupt ». */
function keepCorrupt(raw: string | null) { if (raw) localStorage.setItem(saveKey + '.corrupt', raw); }
export function migrate(g: Game): Game {
  g.settings = Object.assign({ sound: false, volume: 0.5, pedagogic: false, quality: 'auto', tutorial: true }, g.settings ?? {}) as Game['settings'];
  g.stock = g.stock ?? { saltL: 0, saltReady: 0, saltSal: 35 };
  g.ledger = g.ledger ?? { spent: 0, earned: 0, power: 0 };
  g.orders = g.orders ?? []; g.depot = g.depot ?? []; g.tickets = g.tickets ?? []; g.learned = g.learned ?? {}; g.seen = g.seen ?? []; g.ach = g.ach ?? []; g.log = g.log ?? [];
  for (const t of g.tanks) { t.food = t.food ?? []; t.history = t.history ?? []; t.tests = t.tests ?? {}; t.settings = t.settings ?? { tech: false }; t.clutches = t.clutches ?? []; t.notes = t.notes ?? []; markDirty(t); }
  if ((g.rev ?? 1) < 2) {   // discus : 17 → 14 cm de corps (sources 14,0 et 13,7 cm SL) ; même animal, même masse (ma recalé)
    for (const t of g.tanks) for (const f of t.fish) if (f.sp === 'discus') { f.len *= 14 / 17; f.lenMax *= 14 / 17; }
    g.rev = 2;
  }
  if ((g.rev ?? 1) < 3) {   // v3 : concentrations par substance (médicaments) et mode assisté ; une ancienne concentration unique devient une entrée de `meds`
    for (const t of g.tanks) if (t.bio) { t.bio.meds = medsOf(t.bio); syncMeds(t.bio); }
    g.rev = 3;
  }
  g.v = 1; return g;
}
export const currentSaveKey = () => saveKey;
export function exportSave(g: Game): string { return JSON.stringify(g); }

/** Révision actuelle du format de partie. À incrémenter avec une étape de `migrate` à chaque changement de format. */
export const SAVE_REV = 3;
/** Fichier d'export : enveloppe identifiable, révision, date et somme de contrôle (détecte un fichier tronqué ou modifié à la main). */
export function exportFile(g: Game, now = Date.now()): string {
  const game = JSON.stringify(g);
  return JSON.stringify({ app: 'aquascape', format: 1, rev: g.rev ?? 1, exportedAt: new Date(now).toISOString(), checksum: checksum(game), game: JSON.parse(game) });
}
export type ImportResult = { ok: true; game: Game; fromRev: number; migrated: boolean } | { ok: false; error: string };
/** Lit un fichier d'export (enveloppe) ou une ancienne partie brute ; refuse tout ce qui n'est pas sûr, sans jamais modifier la partie en cours. */
export function importFile(raw: string): ImportResult {
  let o: unknown; try { o = JSON.parse(raw); } catch { return { ok: false, error: 'Ce fichier n’est pas un JSON lisible (fichier tronqué ou autre format).' }; }
  if (!o || typeof o !== 'object') return { ok: false, error: 'Contenu inattendu.' };
  const env = o as { app?: string; format?: number; checksum?: string; game?: unknown };
  let game: unknown = o;
  if (env.app !== undefined || env.game !== undefined) {
    if (env.app !== 'aquascape') return { ok: false, error: 'Ce fichier ne vient pas d’AquaScape.' };
    if (env.format !== 1) return { ok: false, error: 'Format de fichier inconnu (version plus récente d’AquaScape ?).' };
    if (checksum(JSON.stringify(env.game)) !== env.checksum) return { ok: false, error: 'La somme de contrôle ne correspond pas : fichier modifié ou corrompu.' };
    game = env.game;
  }
  const fromRev = (game as { rev?: number }).rev ?? 1;
  if (fromRev > SAVE_REV) return { ok: false, error: `Cette sauvegarde vient d’une version plus récente d’AquaScape (format ${fromRev}, celui-ci gère jusqu’à ${SAVE_REV}).` };
  const bad = validateGame(game); if (bad) return { ok: false, error: `Sauvegarde invalide : ${bad}.` };
  return { ok: true, game: migrate(game as Game), fromRev, migrated: fromRev < SAVE_REV };
}
export function importSave(raw: string): Game | null {
  try { const g = JSON.parse(raw) as Game; if (validateGame(g)) return null; return migrate(g); } catch { return null; }
}

// ───────── Aquariums
export function tankVolumes(t: Tank) { const D = derive(t); return { gross: t.dims.l * t.dims.h * t.dims.d / 1000, inner: D.innerLiters, net: D.cap, sump: D.sump }; }

export function customTankStats(l: number, h: number, d: number) {
  // épaisseur de verre : règle empirique selon la pression hydrostatique (simulation, pas une certification)
  const glass = Math.max(4, Math.ceil(Math.max(0.06 * h * Math.sqrt(Math.max(l, 40) / 100) * 10 / 1, 4 + h / 14 + l / 70) / 1));
  const gross = l * h * d / 1000;
  const inn = innerDims({ l, h, d, glass });
  const net = inn.l * (inn.h - 3.5) * inn.d / 1000;
  const glassVol = ((l * h * d) - (inn.l * inn.h * inn.d)) / 1000; // L de verre
  const glassKg = glassVol * 2.5;
  const weight = net + glassKg + 12 + 0;
  const price = 60 + gross * 2.2 + (glass * glass) * 0.02 * (l + d) + glassKg * 1.5 + 50;
  const stand = Math.round(price * 0.35);
  return { glass, gross, net, weight: weight + net * 0 + 0, glassKg, price: Math.round(price), stand, support: weight > 600 ? 'meuble renforcé / dalle' : weight > 250 ? 'meuble renforcé' : 'meuble standard' };
}

export function buyTank(g: Game, o: { model?: string; custom?: { l: number; h: number; d: number }; name: string; waterType: WaterType; quarantine?: boolean }): Res {
  let dims, price, model, cabinet = true;
  if (o.custom) {
    const s = customTankStats(o.custom.l, o.custom.h, o.custom.d);
    dims = { l: o.custom.l, h: o.custom.h, d: o.custom.d, glass: s.glass }; price = s.price + s.stand; model = 'custom';
  } else {
    const m = TANK_MODELS.find((x) => x.id === o.model)!; if (!hasUnlocked(g, m.lvl)) return no(`Débloqué au niveau ${m.lvl}.`);
    dims = { l: m.l, h: m.h, d: m.d, glass: m.glass }; price = m.price; model = m.id; cabinet = m.cabinet;
  }
  if (g.tanks.length >= 6) return no('Maximum de 6 aquariums dans cette version.');
  if (!canAfford(g, price)) return no(`Il manque ${eur(price - g.money)}.`);
  spend(g, price);
  const t = newTank(o.name || 'Nouvel aquarium', o.waterType, dims, model!, cabinet);
  t.quarantine = !!o.quarantine;
  g.tanks.push(t); g.active = t.id;
  logTo(g, 'info', `Nouvel aquarium « ${t.name} » livré (${fmt(tankVolumes(t).gross, 0)} L bruts).`, t);
  return ok(`« ${t.name} » livré pour ${eur(price)}.`);
}

// ───────── Installation du sol et des éléments
function installSubstrate0(g: Game, t: Tank, defId: string, depth: number, slope: number): Res {
  if (t.filled) return no('Videz l’aquarium avant de changer le substrat.');
  const sd = substrateById(defId); if (!hasUnlocked(g, sd.lvl)) return no(`Débloqué au niveau ${sd.lvl}.`);
  if (sd.water !== 'both' && sd.water !== t.waterType) return no(`Ce substrat convient à l’eau ${sd.water === 'salt' ? 'de mer' : 'douce'}.`);
  const liters = substrateLiters(t.dims, depth, slope);
  const stock = g.inv['sub:' + defId] ?? 0; const fromStock = Math.min(stock, liters);   // substrat déjà livré (commandé sur Internet) : utilisé en premier, sans second paiement
  const cost = (liters - fromStock) * sd.price;
  const refund = t.substrate ? t.substrate.liters * substrateById(t.substrate.def).price * 0.4 : 0;
  if (g.money + refund < cost) return no(`Il manque ${eur(cost - g.money - refund)}.`);
  if (refund) earn(g, refund);
  if (cost > 0) spend(g, cost);
  if (fromStock > 0) g.inv['sub:' + defId] = Math.max(0, stock - fromStock);
  t.substrate = { def: defId, depth, slope, liters, age: 0 };
  // replacer les éléments posés au sol
  for (const it of t.items) if (it.kind === 'rock' || it.kind === 'wood' || it.kind === 'plant') it.y = floorAt(t, it.z);
  markDirty(t);
  seen(g, 'sub:' + defId);
  return ok(`${fmt(liters, 0)} L de ${sd.fr.toLowerCase()} installés${fromStock > 0 ? ` (dont ${fmt(fromStock, 0)} L de votre stock livré${cost > 0 ? `, ${eur(cost)} pour le complément` : ', rien à payer'})` : ` (${eur(cost)})`}.`);
}
export function seen(g: Game, key: string) { if (!g.seen.includes(key)) g.seen.push(key); }

/** Probabilité qu'une roche vivante apporte des Aiptasia et taille initiale de la population (paramètres de conception). */
export const AIPTASIA_INTRO_P = 0.15, AIPTASIA_SEED = 0.02;
/** Escargots de plantes (eau douce) : probabilité par plante achetée, taille initiale. PARAMÈTRES DE CONCEPTION (aucune donnée sourcée). */
export const SNAIL_INTRO_P = 0.12, SNAIL_SEED = 0.02;
/** Vers plats (mer) : probabilité par roche vivante / par bouture, taille initiale. PARAMÈTRES DE CONCEPTION (aucune donnée sourcée). */
export const FLAT_INTRO_P_ROCK = 0.08, FLAT_INTRO_P_CORAL = 0.1, FLAT_SEED = 0.02;
/** kg de roche par litre d'eau nette si le bac de mer dépasse nettement la règle empirique (1,25 × le seuil de saturation = 0,3 kg/L), sinon 0. Avertissement seulement : rien n'est bloqué. */
export function rockOverload(t: Tank): number {
  if (t.waterType !== 'salt') return 0; const D = derive(t); const kgL = D.rockKg / Math.max(10, D.innerLiters - D.disp); return kgL > ROCK_SAT_KG_L * 1.25 ? kgL : 0;
}
function addHardscape0(g: Game, t: Tank, defId: string, size: number, prepaid = false): Res {
  const h = hardById(defId); if (!hasUnlocked(g, h.lvl)) return no(`Débloqué au niveau ${h.lvl}.`);
  if (h.water !== 'both' && h.water !== t.waterType) return no(`Cet élément convient à l’eau ${h.water === 'salt' ? 'de mer' : 'douce'}.`);
  const s = h.sizes[size]; if (!s) return no('Taille inconnue.'); if (!prepaid && !canAfford(g, s.price)) return no(`Il manque ${eur(s.price - g.money)}.`);
  const D = derive(t);
  const z = rr(0.25, 0.8);
  const x = clamp(rr(D.innerL * 0.2, D.innerL * 0.8), s.w / 2, D.innerL - s.w / 2);
  const it: PlacedItem = { uid: uid('i'), kind: h.kind, def: defId, size, x, y: floorAt(t, z), z, rot: 0, flip: Math.random() < 0.5, seed: Math.floor(Math.random() * 1e6), bio: h.kind === 'wood' ? 1 : undefined, since: Date.now() };
  if (!prepaid) spend(g, s.price); t.items.push(it); markDirty(t); seen(g, 'hard:' + defId);
  // Passager clandestin (référentiel des incidents §11) : seule une roche VIVANTE peut en apporter, jamais une roche sèche, et jamais à coup sûr.
  // AIPTASIA_INTRO_P = probabilité par roche vivante posée : PARAMÈTRE DE CONCEPTION (aucune donnée sourcée).
  if (t.waterType === 'salt' && h.live > 0 && !(t.bio.aiptasia && t.bio.aiptasia > 0) && Math.random() < AIPTASIA_INTRO_P) t.bio.aiptasia = AIPTASIA_SEED;
  if (t.waterType === 'salt' && h.live > 0 && !(t.bio.flat && t.bio.flat > 0) && Math.random() < FLAT_INTRO_P_ROCK) t.bio.flat = FLAT_SEED;
  if (t.filled && h.kind === 'wood' && t.waterType === 'fresh') logTo(g, 'info', 'Une racine fraîchement immergée va libérer des tanins : l’eau va jaunir et le pH baisser légèrement.', t);
  const over = rockOverload(t);
  if (over) logTo(g, 'info', `Beaucoup de roche dans ${t.name} : ${over.toFixed(2)} kg par litre. Au-delà de ≈ 0,3 kg/L, chaque pierre de plus filtre de moins et crée des zones mortes où les débris s’accumulent.`, t);
  return ok(`${h.fr} (${s.label.toLowerCase()}) ajouté — placez-le en mode Aménager.${over ? ` ⚠ Beaucoup de roche (${over.toFixed(2)} kg/L) : au-delà de ≈ 0,3 kg/L, chaque pierre de plus apporte peu.` : ''}`);
}
function addPlant0(g: Game, t: Tank, defId: string, prepaid = false): Res {
  const p = plantById(defId); if (!hasUnlocked(g, p.lvl)) return no(`Débloquée au niveau ${p.lvl}.`);
  if (p.water !== t.waterType) return no(`Cette plante vit en eau ${p.water === 'salt' ? 'de mer' : 'douce'}.`);
  if (!t.substrate && p.type !== 'epiphyte' && p.type !== 'alga-ball' && p.type !== 'floating') return no('Il faut d’abord installer un substrat pour y planter.');
  if (!prepaid && !canAfford(g, p.price)) return no(`Il manque ${eur(p.price - g.money)}.`);
  const D = derive(t);
  const z = rr(0.1, 0.9);
  const x = rr(D.innerL * 0.08, D.innerL * 0.92);
  if (!prepaid) spend(g, p.price);
  t.items.push({ uid: uid('p'), kind: 'plant', def: defId, size: 0, x, y: floorAt(t, z), z, rot: 0, flip: Math.random() < 0.5, seed: Math.floor(Math.random() * 1e6), bio: p.startH / p.maxH, hue: Math.random(), since: Date.now() });
  // Passager clandestin d'eau douce : des œufs d'escargots peuvent arriver avec une plante (référentiel §11). Jamais à coup sûr ; SNAIL_INTRO_P = paramètre de conception.
  if (t.waterType === 'fresh' && !(t.bio.snails && t.bio.snails > 0) && Math.random() < SNAIL_INTRO_P) t.bio.snails = SNAIL_SEED;
  markDirty(t); seen(g, 'plant:' + defId);
  return ok(`${p.fr} plantée.`);
}
function addCoral0(g: Game, t: Tank, defId: string, prepaid = false, rockUid?: string): Res {
  const c = coralById(defId); if (!c) return no('Corail inconnu.');
  if (!hasUnlocked(g, c.lvl)) return no(`Débloqué au niveau ${c.lvl}.`);
  if (t.waterType !== 'salt') return no('Les coraux vivent en eau de mer.');
  const rocks = t.items.filter((i) => i.kind === 'rock'); if (!rocks.length) return no('Il faut d’abord poser une roche pour y fixer la bouture.');
  const rock = (rockUid && rocks.find((r) => r.uid === rockUid)) || rocks[Math.floor(Math.random() * rocks.length)];
  if (!prepaid && !canAfford(g, c.price)) return no(`Il manque ${eur(c.price - g.money)}.`);
  const sz = itemSize(rock); const placed = (t.corals ?? []).filter((x) => x.rock === rock.uid).length;
  if (placed >= 4) return no('Cette roche porte déjà 4 boutures : choisissez-en une autre.');
  if (!prepaid) spend(g, c.price);
  (t.corals = t.corals ?? []).push({ uid: uid('c'), def: defId, rock: rock.uid, x: rock.x + rr(-0.3, 0.3) * sz.w, y: rock.y + sz.h * 0.9, z: rock.z, size: c.startCm / c.adultCm, health: 1, bleach: 0, stress: 0, open: 0.5, ageH: 0, seed: Math.floor(Math.random() * 1e6) });
  // Passager clandestin marin : une bouture peut porter des vers plats (référentiel §11). Paramètre de conception.
  if (!(t.bio.flat && t.bio.flat > 0) && Math.random() < FLAT_INTRO_P_CORAL) t.bio.flat = FLAT_SEED;
  seen(g, 'coral:' + defId);
  return ok(`${c.fr} fixé${c.fr.endsWith('e') ? 'e' : ''} sur la roche.`);
}
/** Retire un corail du bac (aucun remboursement : une bouture déjà fixée ne se revend pas). */
export function removeCoral(g: Game, t: Tank, uidv: string): Res {
  const i = (t.corals ?? []).findIndex((c) => c.uid === uidv); if (i < 0) return no('Corail introuvable.');
  const c = t.corals![i]; t.corals!.splice(i, 1); t.bio.detS += Math.max(5, c.size * coralById(c.def).adultCm * 50);
  return ok('Corail retiré.');
}
function addEquipment0(g: Game, t: Tank, id: string, prepaid = false): Res {
  const d = eqById(id); if (!hasUnlocked(g, d.lvl)) return no(`Débloqué au niveau ${d.lvl}.`);
  if (d.water !== 'both' && d.water !== t.waterType) return no(`Cet équipement est prévu pour l’eau ${d.water === 'salt' ? 'de mer' : 'douce'}.`);
  if (!prepaid && !canAfford(g, d.price)) return no(`Il manque ${eur(d.price - g.money)}.`);
  if ((['probe_ph', 'probe_o2', 'probe_sal', 'ro', 'skimmer', 'co2', 'feeder'].includes(d.id) && t.items.some((i) => i.kind === 'equip' && i.def === d.id)) || (d.kind === 'ato' && t.items.some((i) => i.kind === 'equip' && eqById(i.def).kind === 'ato'))) return no('Vous en avez déjà un dans cet aquarium.');
  const D = derive(t);
  const count = t.items.filter((i) => i.kind === 'equip' && eqById(i.def).kind === d.kind).length;
  const nPlace = t.items.filter((i) => i.kind === 'equip' && eqById(i.def).place === d.place).length;   // appareils au même endroit : on les espace (sonde, CO₂, pompe ne se superposent plus)
  let x = D.innerL * (0.18 + 0.64 * ((nPlace * 0.37 + 0.1) % 1)), y = D.innerH * 0.5, rot = 0;
  if (d.place === 'top') { x = D.innerL * (0.25 + 0.5 * (count % 2)); y = D.innerH + 4; }
  else if (d.place === 'cabinet') { x = D.innerL * (0.12 + 0.18 * count); y = D.innerH - 8; rot = 180; }
  else if (d.place === 'wall') { y = d.kind === 'heater' ? floorAt(t, 0) + 28 : D.innerH * 0.55; x = d.kind === 'heater' ? D.innerL * 0.06 + count * 12 : D.innerL * (0.1 + 0.8 * (count % 2)); rot = d.kind === 'pump' ? (count % 2 ? 180 : 0) : 90; }
  else if (d.place === 'rim') { x = D.innerL * (0.85 - 0.12 * count); y = D.innerH; }
  else if (d.place === 'floor') { x = D.innerL * Math.max(0.1, 0.9 - 0.22 * t.items.filter((i) => i.kind === 'equip' && eqById(i.def).kind === 'air').length * (d.kind === 'air' ? 1 : 0)); y = floorAt(t, 0.9); }
  const it: PlacedItem = { uid: uid('e'), kind: 'equip', def: id, size: 0, x, y, z: d.place === 'floor' ? 0.9 : 0.05, rot, flip: false, seed: Math.floor(Math.random() * 1e6), eq: newEquipState(d), since: Date.now() };
  if (d.kind === 'filter') it.rot = 0;
  if (d.kind === 'feeder') { it.z = 0.5; }
  it.eq!.boughtH = t.gameH; it.eq!.ref = `${d.id.toUpperCase()}-${it.seed.toString(36).toUpperCase().padStart(4, '0').slice(-4)}`;
  if (!prepaid) spend(g, d.price); t.items.push(it); markDirty(t); seen(g, 'eq:' + id);
  if (d.kind === 'heater' && !t.filled) logTo(g, 'info', 'Un chauffage ne doit être branché que dans l’eau : il restera inactif tant que le bac est à sec.', t);
  return ok(`${d.fr} installé.`);
}
export function moveItem(t: Tank, uidv: string, x: number, y: number, z: number) {
  const it = t.items.find((i) => i.uid === uidv); if (!it) return;
  const D = derive(t); const x0 = it.x, y0 = it.y, z0 = it.z;
  const sz = itemSize(it);
  it.x = clamp(x, it.kind === 'equip' ? 0 : sz.w / 2, D.innerL - (it.kind === 'equip' ? 0 : sz.w / 2));
  it.z = clamp(z, 0, 1);
  if (it.kind === 'rock' || it.kind === 'wood' || it.kind === 'plant') it.y = floorAt(t, it.z);
  else if (it.kind === 'equip') {
    const d = eqById(it.def);
    if (d.place === 'wall') it.y = clamp(y, floorAt(t, 0) + 4, D.innerH - 4);
    else if (d.place === 'floor') it.y = floorAt(t, it.z);
    else if (d.place === 'top') { it.y = D.innerH + 4; }
    else if (d.place === 'rim') it.y = D.innerH;
    else if (d.place === 'cabinet') it.y = D.innerH - 8;
  }
  it.since = Date.now();
  // les coraux fixés à une roche déplacée la suivent
  if (it.kind === 'rock') for (const c of t.corals ?? []) if (c.rock === it.uid) { c.x += it.x - x0; c.y += it.y - y0; c.z = Math.min(1, Math.max(0, c.z + it.z - z0)); }
  markDirty(t);
}
export function rotateItem(t: Tank, uidv: string, delta: number) {
  const it = t.items.find((i) => i.uid === uidv); if (!it) return;
  if (it.kind === 'equip') it.rot = (it.rot + delta + 360) % 360; else it.flip = !it.flip;
  markDirty(t);
}
function removeItem0(g: Game, t: Tank, uidv: string): Res {
  const i = t.items.findIndex((x) => x.uid === uidv); if (i < 0) return no('Introuvable.');
  const it = t.items[i];
  const before = bacteriaCapacity(t);
  let refund = 0;
  if (it.kind === 'rock' || it.kind === 'wood') refund = hardById(it.def).sizes[it.size].price * 0.5;
  else if (it.kind === 'equip') { const d = eqById(it.def); refund = d.price * 0.4 * (1 - (it.eq?.wear ?? 0)); }
  else if (it.kind === 'plant') { const p = plantById(it.def); refund = p.price * 0.2 * (it.bio ?? 0.3) / (p.startH / p.maxH); }
  if (it.kind === 'equip' && it.eq && (eqById(it.def).kind === 'feeder') && (it.eq.stock ?? 0) > 0) g.inv[it.eq.food ?? 'flakes'] = (g.inv[it.eq.food ?? 'flakes'] ?? 0) + (it.eq.stock ?? 0);
  t.items.splice(i, 1); markDirty(t);
  if (it.kind === 'rock' && t.corals?.length) { const lost = t.corals.filter((c) => c.rock === it.uid); t.corals = t.corals.filter((c) => c.rock !== it.uid); for (const c of lost) t.bio.detS += Math.max(5, c.size * coralById(c.def).adultCm * 50); }
  const after = bacteriaCapacity(t);
  if (before > 0 && after < before) { t.bio.aob *= after / before; t.bio.nob *= after / before; }
  earn(g, refund);
  if (it.kind === 'plant') { t.bio.detS += (it.bio ?? 0.3) * plantById(it.def).maxH * 150 * 0.5; }
  return ok(refund > 0.5 ? `Retiré — repris pour ${eur(refund)}.` : 'Retiré.');
}
export function toggleEquip(t: Tank, uidv: string) { const it = t.items.find((i) => i.uid === uidv); if (it?.eq) { it.eq.on = !it.eq.on; markDirty(t); } }
export function repairEquip(g: Game, t: Tank, uidv: string): Res {
  const it = t.items.find((i) => i.uid === uidv); if (!it?.eq) return no('Introuvable.');
  const d = eqById(it.def); const cost = d.price * 0.35;
  if (it.eq.sav) return no('Cet appareil est chez le SAV : il reviendra à la date indiquée.');
  if (!it.eq.broken) return no('Rien à réparer.');
  if (!canAfford(g, cost)) return no(`Il manque ${eur(cost - g.money)}.`);
  spend(g, cost); it.eq.broken = null; it.eq.hours = 0; it.eq.wear = Math.min(it.eq.wear, 0.4); markDirty(t);
  return ok(`${d.fr} remplacé / réparé (${eur(cost)}).`);
}
export function serviceEquip(g: Game, t: Tank, uidv: string): Res {
  const it = t.items.find((i) => i.uid === uidv); if (!it?.eq) return no('Introuvable.');
  const d = eqById(it.def); const cost = d.price * 0.04;
  if (!canAfford(g, cost)) return no(`Il manque ${eur(cost - g.money)}.`);
  spend(g, cost); it.eq.wear = Math.max(0, it.eq.wear - 0.6); it.eq.hours *= 0.7;
  if (d.kind === 'filter' || d.kind === 'skimmer') { const k = it.eq.clog; it.eq.clog = Math.min(it.eq.clog, 0.04); if (d.kind === 'filter' && k > 0.1) { t.bio.aob *= 0.92; t.bio.nob *= 0.92; } }
  markDirty(t); awardXP(g, 2); g.learned.service = (g.learned.service ?? 0) + 1;
  return ok(`${d.fr} entretenu (${eur(cost)}).`);
}

// ───────── Mise en eau
export function prepareSaltwater(g: Game, liters: number, sal: number): Res {
  const kg = liters * sal * 0.00095;
  if ((g.inv.salt ?? 0) < kg) return no(`Il faut ${fmt(kg, 1)} kg de sel marin (vous en avez ${fmt(g.inv.salt ?? 0, 1)}).`);
  const cost = liters / 1000 * 4;
  if (!canAfford(g, cost)) return no(`Il manque ${eur(cost)} d’eau.`);
  g.inv.salt -= kg; spend(g, cost);
  const cur = g.stock.saltL;
  g.stock.saltSal = cur > 0 ? (g.stock.saltSal * cur + sal * liters) / (cur + liters) : sal;
  g.stock.saltL = cur + liters;
  g.stock.saltReady = Date.now() + 25_000 + liters * 70;
  return ok(`${liters} L en cours de mélange (aération et brassage) — prêts dans ${Math.ceil((g.stock.saltReady - Date.now()) / 1000)} s.`);
}
export const saltReady = (g: Game) => g.stock.saltL > 0 && Date.now() >= g.stock.saltReady;

function fillTank0(g: Game, t: Tank, o: { conditioner: boolean; temp: number; roPct: number }): Res {
  if (t.filled) return no('Déjà rempli.');
  const D = derive(t);
  const L = D.cap * 0.97;
  if (t.waterType === 'salt') {
    if (g.stock.saltL < L) return no(`Il faut ${fmt(L, 0)} L d’eau de mer préparée (vous en avez ${fmt(g.stock.saltL, 0)} L). Préparez-en dans Entretien.`);
    if (!saltReady(g)) return no('L’eau de mer est encore en cours de mélange.');
    g.stock.saltL -= L;
    t.water = freshWater(L, Math.min(o.temp, 30), 'salt'); t.water.sal = g.stock.saltSal; t.water.temp = o.temp;
  } else {
    const hasRO = D.eq.some((e) => e.def.kind === 'ro');
    const ro = hasRO ? o.roPct / 100 : 0;
    const cost = L / 1000 * 4; if (!canAfford(g, cost)) return no(`Il manque ${eur(cost)} d’eau.`);
    const doses = Math.ceil(L / 100);
    if (o.conditioner && (g.inv.conditioner ?? 0) < doses) return no(`Il faut ${doses} doses de conditionneur (vous en avez ${g.inv.conditioner ?? 0}).`);
    spend(g, cost); if (o.conditioner) g.inv.conditioner -= doses;
    const w = freshWater(L, o.temp, 'fresh');
    w.alk = TAP.alk * (1 - ro) + 0.2 * ro; w.ca = TAP.ca * (1 - ro); w.mg = TAP.mg * (1 - ro); w.no3 = TAP.no3 * (1 - ro); w.po4 = TAP.po4 * (1 - ro);
    w.chlorine = o.conditioner ? 0 : TAP.chlorine; w.sal = 0.3 * (1 - ro);
    w.co2 = 4; w.ph = calcPH(w); t.water = w;
  }
  t.filled = true; t.bio.aob = bacteriaCapacity(t) * 0.0015; t.bio.nob = bacteriaCapacity(t) * 0.0015;
  if (t.substrate && substrateById(t.substrate.def).id === 'aquasoil') logTo(g, 'info', 'Le sol nutritif libère de l’ammonium les premiers jours : surveillez NH₃/NH₄⁺ et attendez avant d’introduire des poissons.', t);
  markDirty(t);
  if (!g.ach.includes('first_fill')) { g.ach.push('first_fill'); awardXP(g, 25, 'Premier remplissage'); }
  return ok(`Aquarium rempli de ${fmt(L, 0)} L.`);
}
function drainTank0(g: Game, t: Tank): Res {
  const n = t.fish.filter((f) => f.state !== 'dead').length;
  t.filled = false; t.water.L = 0; t.food = [];
  for (const f of t.fish) { if (f.state !== 'dead') { f.state = 'dead'; f.cause = 'hors de l’eau'; f.health = -999; } }
  t.fish = []; t.bio.detW = 0; t.bio.aob *= 0.2; t.bio.nob *= 0.2; t.bio.algaeW = 0; markDirty(t);
  return ok(n ? `Aquarium vidé — ${n} poisson(s) n’ont pas survécu.` : 'Aquarium vidé.');
}

// ───────── Entretien
export interface WCOpts { pct: number; conditioner: boolean; temp: number; roPct: number }
function waterChange0(g: Game, t: Tank, o: WCOpts): Res {
  if (!t.filled) return no('L’aquarium est vide.');
  const D = derive(t); const w = t.water;
  const out = w.L * o.pct / 100;
  let doseNeed = Math.ceil(out / 100);
  if (t.waterType === 'salt') {
    if (g.stock.saltL < out) return no(`Eau de mer préparée insuffisante : ${fmt(g.stock.saltL, 0)} L disponibles pour ${fmt(out, 0)} L. Préparez-en dans Entretien.`);
    if (!saltReady(g)) return no('L’eau de mer est encore en cours de mélange.');
  } else {
    const cost = out / 1000 * 4; if (!canAfford(g, cost)) return no(`Il manque ${eur(cost)} d’eau.`);
    if (o.conditioner && (g.inv.conditioner ?? 0) < doseNeed) return no(`Il faut ${doseNeed} doses de conditionneur (stock : ${g.inv.conditioner ?? 0}).`);
  }
  const hasRO = D.eq.some((e) => e.def.kind === 'ro');
  // retrait
  const keep = 1 - o.pct / 100; w.L -= out;
  t.bio.detW *= keep; t.bio.detS *= 1 - Math.min(0.5, o.pct / 100 * 0.5); w.tannin *= 1; { const m = medsOf(t.bio); for (const k in m) m[k] *= keep; t.bio.meds = m; syncMeds(t.bio); }
  // apport
  if (t.waterType === 'salt') {
    g.stock.saltL -= out;
    mixInto(w, { L: out, temp: o.temp, alk: SEA.alk, ca: SEA.ca, mg: SEA.mg, sal: g.stock.saltSal, o2: o2sat(o.temp, 35), co2: 0.7, tan: 0, no2: 0, no3: 0.1, po4: 0.01, tannin: 0, chlorine: 0 });
  } else {
    const ro = hasRO ? o.roPct / 100 : 0;
    spend(g, out / 1000 * 4); if (o.conditioner) { g.inv.conditioner -= doseNeed; }
    mixInto(w, { L: out, temp: o.temp, alk: TAP.alk * (1 - ro) + 0.2 * ro, ca: TAP.ca * (1 - ro), mg: TAP.mg * (1 - ro), sal: 0.3 * (1 - ro), o2: o2sat(o.temp, 0), co2: 3.5, tan: 0, no2: 0, no3: TAP.no3 * (1 - ro), po4: TAP.po4 * (1 - ro), tannin: 0, chlorine: o.conditioner ? 0 : TAP.chlorine });
  }
  w.ph = calcPH(w); t.lastWC = Date.now();
  g.learned.wc = (g.learned.wc ?? 0) + 1; awardXP(g, 2);
  if (!o.conditioner && t.waterType === 'fresh') logTo(g, 'warn', 'Eau du robinet non conditionnée : le chlore menace bactéries et poissons.', t);
  void gauss; void markDirty;
  return ok(`${fmt(out, 0)} L renouvelés (${o.pct} %).`);
}
function topUp0(g: Game, t: Tank): Res {
  if (!t.filled) return no('L’aquarium est vide.');
  const D = derive(t); const w = t.water;
  const add = D.cap * 0.985 - w.L; if (add < 0.5) return no('Le niveau est déjà au maximum.');
  const hasRO = D.eq.some((e) => e.def.kind === 'ro');
  const cost = add / 1000 * 4; if (!canAfford(g, cost)) return no('Fonds insuffisants.');
  spend(g, cost);
  const f = (w.L + D.sump) / (w.L + D.sump + add);
  w.L += add; for (const k of ['sal', 'alk', 'ca', 'mg', 'no3', 'po4', 'tannin', 'no2', 'tan'] as const) w[k] *= f;
  if (!hasRO && t.waterType === 'fresh') { w.alk += TAP.alk * (1 - f); w.ca += TAP.ca * (1 - f); w.mg += TAP.mg * (1 - f); w.no3 += TAP.no3 * (1 - f); w.po4 += TAP.po4 * (1 - f); }
  w.ph = calcPH(w); markDirty(t);
  return ok(`${fmt(add, 1)} L d’eau ${hasRO || t.waterType === 'salt' ? 'osmosée' : 'du robinet'} ajoutés.`);
}
export function refillAto(g: Game, t: Tank): Res {
  const e = t.items.find((i) => i.kind === 'equip' && eqById(i.def).kind === 'ato'); if (!e?.eq) return no('Pas d’osmolateur.');
  const need = 20 - (e.eq.stock ?? 0); if (need < 1) return no('Réserve déjà pleine.');
  const cost = need / 1000 * 8; spend(g, cost); e.eq.stock = 20; return ok(`Réserve remplie (${fmt(need, 0)} L d’eau osmosée).`);
}
export function siphon(g: Game, t: Tank): Res {
  if (!t.filled) return no('L’aquarium est vide.');
  const b = t.bio; const rem = b.detS * 0.88; b.detS -= rem;
  b.flat = (b.flat ?? 0) * 0.7;   // le siphon emporte aussi une part des vers plats (paramètre de conception : −30 %)
  b.cyano = (b.cyano ?? 0) * 0.3;   // le siphon emporte 70 % du tapis (matière retirée du bac, comme le détritus siphonné)
  const r = waterChange(g, t, { pct: 5, conditioner: (g.inv.conditioner ?? 0) >= 10, temp: t.water.temp, roPct: 0 });
  g.learned.siphon = (g.learned.siphon ?? 0) + 1; awardXP(g, 3);
  return ok(`Fond siphonné : ${fmt(rem / 1000, 1)} g de détritus retirés.${r.ok ? ' ' + r.msg : ''}`);
}
export function cleanGlass(g: Game, t: Tank): Res {
  const a = t.bio.algaeG; const left = Math.min(a, 0.03); t.bio.algaeG = left;
  const dt0 = t.bio.diatom ?? 0, dtLeft = Math.min(dt0, 0.03); t.bio.diatom = dtLeft;
  const D = derive(t); t.bio.detW += ((a - left) + 0.25 * (dt0 - dtLeft)) * ALGAE_N_PER_M2 * (D.wallArea + D.area) / 0.07; // N retiré du film → détritus (7 % N) ; stock des diatomées = 25 % de celui des algues vertes
  if (a > 0.05 || dt0 > 0.05) g.learned.glass = (g.learned.glass ?? 0) + 1;
  awardXP(g, 1);
  return ok(a > 0.05 || dt0 > 0.05 ? 'Vitres nettoyées — les algues détachées retombent en suspension.' : 'Vitres déjà propres.');
}
export function removeDead(g: Game, t: Tank): Res {
  const dead = t.fish.filter((f) => f.state === 'dead');
  if (!dead.length) return no('Aucune dépouille.');
  t.fish = t.fish.filter((f) => f.state !== 'dead'); return ok(`${dead.length} dépouille(s) retirée(s).`);
}
/** Part des boutures taillées qui reste dans le bac sous forme de débris de feuilles (le reste est revendu, donc retiré). Était 30 % ; 10 % depuis le 13 déc. 2026. PARAMÈTRE DE CONCEPTION, non sourcé. */
const TRIM_RESIDUE = 0.1;
function trimPlants0(g: Game, t: Tank): Res {
  let earned = 0, n = 0;
  for (const it of t.items) if (it.kind === 'plant' && (it.bio ?? 0) > 0.7) {
    const p = plantById(it.def); const cut = (it.bio ?? 0) - 0.5; it.bio = 0.5; n++;
    const v = p.price * 0.6 * cut / 0.4; earned += v; t.bio.detS += cut * p.maxH * 150 * TRIM_RESIDUE;
  }
  if (!n) return no('Aucune plante assez développée (taille > 70 % requise).');
  earn(g, earned); markDirty(t); awardXP(g, 3);
  return ok(`${n} plante(s) taillée(s) — boutures revendues ${eur(earned)}.`);
}
function dose0(g: Game, t: Tank, id: string, n: number): Res {
  if (!t.filled) return no('L’aquarium est vide.');
  const c = consById(id); if ((g.inv[id] ?? 0) < n) return no(`Stock insuffisant (${g.inv[id] ?? 0}).`);
  const D = derive(t); const w = t.water; const V = systemVolume(t); const per100 = V / 100;
  g.inv[id] -= n;
  switch (id) {
    case 'shells': t.shells = (t.shells ?? 0) + n; break;
    case 'conditioner': w.chlorine = Math.max(0, w.chlorine - n * 0.5 / per100 * 5); break;
    case 'khup': w.alk += n * 1.0 / per100; break;
    case 'ghup': w.ca += n * 7 / per100; w.mg += n * 1.6 / per100; break;
    case 'phdown': w.alk = Math.max(0, w.alk - n * 0.5 / per100); break;
    case 'caup': w.ca += n * 20 / per100; break;
    case 'fert': w.no3 += n * 0.15 / per100; w.po4 += n * 0.05 / per100; break;
    case 'nh4': w.tan += n * 250 / V; break;
    case 'bact': { const K = bacteriaCapacity(t); t.bio.aob = Math.min(K, t.bio.aob + K * 0.28 * n * (250 / V + 0.4)); t.bio.nob = Math.min(K, t.bio.nob + K * 0.22 * n * (250 / V + 0.4)); break; }
    case 'med_ich': case 'med_bact': { const m = (t.bio.meds = medsOf(t.bio)); m[id] = Math.min(1.6, (m[id] ?? 0) + n * 0.5 * 250 / V); syncMeds(t.bio); break; }
    default: return no('Produit non applicable.');
  }
  w.ph = calcPH(w); void D; void c;
  // Avertissement (information, rien n'est bloqué) : un traitement dans un bac qui abrite des invertébrés vivants (crevettes, escargots, bernards-l'ermite…).
  const invs = isMed(id) ? t.fish.filter((f) => f.state !== 'dead' && speciesById(f.sp).invert).length : 0;
  const warn = invs ? ` Attention : ${invs} invertébré${invs > 1 ? 's' : ''} vivant${invs > 1 ? 's' : ''} dans ce bac. Les traitements peuvent leur être dangereux (l’antiparasitaire très, l’antibactérien moins, à dose plus forte aussi) : préférez un bac de soin.` : '';
  return ok(`${n} dose${n > 1 ? 's' : ''} de ${c.fr.toLowerCase()} ajoutée${n > 1 ? 's' : ''}.${warn}`);
}

// ───────── Tests
export const PARAMS: Record<string, { fr: string; unit: string; reagent: string; dec: number; water?: WaterType }> = {
  ph: { fr: 'pH', unit: '', reagent: 'rg_ph', dec: 1 },
  nh: { fr: 'Ammoniac / ammonium (total)', unit: 'mg/L', reagent: 'rg_nh', dec: 2 },
  no2: { fr: 'Nitrites NO₂⁻', unit: 'mg/L', reagent: 'rg_no2', dec: 2 },
  no3: { fr: 'Nitrates NO₃⁻', unit: 'mg/L', reagent: 'rg_no3', dec: 0 },
  gh: { fr: 'GH (dureté totale)', unit: '°dGH', reagent: 'rg_gh', dec: 0, water: 'fresh' },
  kh: { fr: 'KH (alcalinité)', unit: '°dKH', reagent: 'rg_kh', dec: 1 },
  po4: { fr: 'Phosphates PO₄³⁻', unit: 'mg/L', reagent: 'rg_po4', dec: 2 },
  ca: { fr: 'Calcium', unit: 'mg/L', reagent: 'rg_ca', dec: 0, water: 'salt' },
  mg: { fr: 'Magnésium', unit: 'mg/L', reagent: 'rg_mg', dec: 0, water: 'salt' },
  sal: { fr: 'Salinité', unit: '‰', reagent: 'rg_sal', dec: 1, water: 'salt' },
  o2: { fr: 'Oxygène dissous', unit: 'mg/L', reagent: 'rg_o2', dec: 1 },
};
const quant = (v: number, steps: number[]) => steps.reduce((b, s) => (Math.abs(s - v) < Math.abs(b - v) ? s : b), steps[0]);
export function trueValue(t: Tank, p: string): number {
  const w = t.water;
  switch (p) {
    case 'ph': return w.ph; case 'nh': return nh4ppm(w.tan, w.temp, w.ph) + nh3ppm(w.tan, w.temp, w.ph);
    case 'no2': return no2ppm(w.no2); case 'no3': return no3ppm(w.no3);
    case 'gh': return ghOf(w); case 'kh': return w.alk; case 'po4': return w.po4; case 'ca': return w.ca; case 'mg': return w.mg; case 'sal': return w.sal; case 'o2': return w.o2;
  }
  return 0;
}
/** Écart-type du biais systématique de chaque kit (relatif, sauf pH/salinité en absolu). */
const KIT_SIGMA: Record<string, number> = { ph: 0.04, nh: 0.06, no2: 0.06, no3: 0.06, gh: 0.03, kh: 0.03, po4: 0.08, ca: 0.03, mg: 0.04, sal: 0.25, o2: 0.04 };
/** Biais de l'appareil : tiré une seule fois, puis stable pour toute la partie. */
export function kitBias(g: Pick<Game, 'calib'>, p: string): number {
  g.calib = g.calib ?? {};
  if (g.calib[p] === undefined) g.calib[p] = clamp(gauss(), -2, 2) * (KIT_SIGMA[p] ?? 0);
  return g.calib[p];
}
/** Lecture d'un appareil : valeur vraie × biais persistant, puis résolution propre à l'appareil. Déterministe pour un même état. */
export function readKit(p: string, v: number, bias = 0): number {
  const n = 1 + bias;
  switch (p) {
    case 'ph': return clamp(Math.round((v + bias) * 10) / 10, 4, 9);
    case 'nh': return quant(Math.max(0, v * n), [0, 0.05, 0.1, 0.25, 0.5, 1, 2, 4, 8]);
    case 'no2': return quant(Math.max(0, v * n), [0, 0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10]);
    case 'no3': return quant(Math.max(0, v * n), [0, 2, 5, 10, 20, 40, 60, 80, 120, 160, 250]);
    case 'gh': return Math.max(0, Math.round(v * n));
    case 'kh': return Math.max(0, Math.round(v * n * 2) / 2);
    case 'po4': return quant(Math.max(0, v * n), [0, 0.02, 0.05, 0.1, 0.25, 0.5, 1, 2, 5]);
    case 'ca': return Math.round(v * n / 10) * 10;
    case 'mg': return Math.round(v * n / 25) * 25;
    case 'sal': return Math.round((v + bias) * 10) / 10;
    case 'o2': return Math.max(0, Math.round(v * n * 2) / 2);
  }
  return v;
}
export function testWater(g: Game, t: Tank, p: string): Res & { v?: number } {
  if (!t.filled) return no('L’aquarium est vide.');
  const info = PARAMS[p]; const need = info.reagent;
  const unlimited = need === 'rg_sal' || (g.inv.rg_sal ?? 0) > 0 && p === 'sal';
  if (p === 'sal') { if ((g.inv.rg_sal ?? 0) < 1) return no('Il faut un réfractomètre (boutique › Consommables).'); }
  else if ((g.inv[need] ?? 0) < 1) return no(`Plus de réactif : ${consById(need).fr}.`);
  if (!unlimited && p !== 'sal') g.inv[need] -= 1;
  const v = readKit(p, trueValue(t, p), kitBias(g, p));
  t.tests[p] = { v, t: Date.now() };
  g.learned['test_' + p] = (g.learned['test_' + p] ?? 0) + 1; g.learned.tests = (g.learned.tests ?? 0) + 1;
  if (g.learned.tests <= 12 || g.learned.tests % 5 === 0) awardXP(g, 1);
  logAct(g, `Test ${info.fr} : ${v.toFixed(info.dec ?? 1)} ${info.unit ?? ''}`.trim() + '.', t);
  return { ok: true, msg: '', v };
}

// ───────── Poissons
export function acclimTemp(): number { return 24; }
/** Part de la charge d'agent qu'apporte encore un porteur sain ayant fini sa quarantaine (paramètre de conception). */
export const QUARANTINE_RESIDUAL = 0.3;
function buyFish0(g: Game, t: Tank, spId: string, n: number, acclimate: boolean, prepaid = false, used?: { carrier?: boolean; lenFrac?: number; carrierMul?: number; robe?: string }): Res {
  const s = speciesById(spId);
  if (!hasUnlocked(g, s.lvl)) return no(`Débloqué au niveau ${s.lvl}.`);
  if (s.water !== t.waterType) return no(`${s.fr} vit en eau ${s.water === 'salt' ? 'de mer' : 'douce'} — ${t.name} est en eau ${t.waterType === 'salt' ? 'de mer' : 'douce'}. (Le jeu ne l’interdit pas… mais les poissons ne survivraient pas : mettez un autre bac en eau adaptée.)`);
  if (!t.filled) return no('L’aquarium n’est pas encore rempli d’eau.');
  const price = s.price * n;
  if (!prepaid) { if (!canAfford(g, price)) return no(`Il manque ${eur(price - g.money)}.`); spend(g, price); }
  const w = t.water;
  const shock = Math.abs(w.temp - 24) * 4 + Math.abs(w.ph - 7.4) * 18 + Math.abs(w.sal - (s.water === 'salt' ? 35 : 0.3)) * 1.5;
  // Contamination à l'achat : PARAMÈTRE DE CONCEPTION (aucune prévalence réelle connue, référentiel des incidents §17 : ND). 22 % par poisson si l'espèce est très sensible (> 0,7), sinon 9 %,
  // selon le vendeur (multiplicateur `carrierMul` des fournisseurs en ligne, commerce.ts, aussi paramètre de conception) mais pas l'état du bac. Écart connu (docs/ANALYSE_REFERENTIEL_INCIDENTS.md §4) : ni la provenance ni la quarantaine du bac ne modifient cette probabilité.
  const carrierP = s.suscept > 0.7 ? 0.22 : 0.09;
  for (let i = 0; i < n; i++) {
    const f = makeFish(g, t, spId, { ...(used?.robe ? { robe: used.robe } : {}), carrier: used?.carrier ?? Math.random() < carrierP * (used?.carrierMul ?? 1), ...(used?.lenFrac ? { len: s.adult * used.lenFrac } : {}) });
    f.stress = 28 + shock * (acclimate ? 0.22 : 1);
    f.y = s.invert ? floorAt(t, f.z) + 1.5 : waterHeight(t) - 4; f.state = 'cruise';   // les invertébrés sont posés au fond
    if (s.invert) f.home.y = f.y;
    t.fish.push(f);
  }
  seen(g, 'sp:' + spId);
  if (!g.ach.includes('first_fish')) { g.ach.push('first_fish'); awardXP(g, 30, 'Premiers poissons'); }
  const risk = !t.stats.cycled ? ' Le cycle de l’azote n’est pas établi : surveillez l’ammoniac.' : '';
  return ok(`${n} × ${s.fr} introduit${n > 1 ? 's' : ''}${prepaid ? ' (commande livrée)' : ` (${eur(price)})`}.${acclimate ? '' : ' Sans acclimatation, le choc est plus fort.'}${risk}`);
}
function sellFish0(g: Game, t: Tank, id: number): Res {
  const f = t.fish.find((x) => x.id === id); if (!f) return no('Introuvable.');
  if (!f.bred) return no('Seuls les poissons nés dans votre bac peuvent être revendus.');
  const s = speciesById(f.sp); const v = Math.max(1, s.price * 0.5 * Math.pow(f.len / s.adult, 1.2));
  t.fish = t.fish.filter((x) => x.id !== id); earn(g, v); return ok(`${s.fr} revendu ${eur(v)}.`);
}
export function moveFish(g: Game, from: Tank, to: Tank, ids: number[]): Res {
  if (!to.filled) return no('Le bac de destination est vide.');
  const fs = from.fish.filter((f) => ids.includes(f.id) && f.state !== 'dead');
  const wrong = fs.filter((f) => speciesById(f.sp).water !== to.waterType);
  if (wrong.length) return no('Certains poissons ne vivent pas dans ce type d’eau.');
  for (const f of fs) {
    from.fish = from.fish.filter((x) => x.id !== f.id);
    const sh = Math.abs(from.water.temp - to.water.temp) * 3 + Math.abs(from.water.ph - to.water.ph) * 14 + Math.abs(from.water.sal - to.water.sal) * 2;
    f.stress = Math.max(f.stress, 25 + sh);
    // Transfert d'un malade ou d'un porteur : +0,25 d'agent dans l'eau d'arrivée. Un malade visible apporte toujours la pleine charge.
    // Un porteur resté 21 jours de bac en quarantaine SANS jamais tomber malade n'apporte que 30 % de cette charge (risque résiduel, jamais nul).
    // Ces 0,25 et 30 % sont des PARAMÈTRES DE CONCEPTION (aucune donnée sourcée, référentiel des incidents §17 : ND).
    if (f.disease || f.carrier) to.bio.pathogens = Math.min(1, to.bio.pathogens + 0.25 * (!f.disease && quarantineDone(f) ? QUARANTINE_RESIDUAL : 1));
    f.x = rr(10, derive(to).innerL - 10); f.y = waterHeight(to) - 4; f.z = Math.random();
    to.fish.push(f);
  }
  return ok(`${fs.length} poisson(s) transféré(s) vers ${to.name}.`);
}

// ───────── Nourrir
export function feedParticles(g: Game, t: Tank, foodId: string, x: number, n: number): number {
  const fd = foodById(foodId);
  const have = g.inv[foodId] ?? 0; if (have <= 0 || !t.filled) return 0;
  const wh = waterHeight(t);
  const cap = Math.min(n, Math.floor(have * 1000 / fd.mass));
  for (let i = 0; i < cap; i++) {
    if (t.food.length > 260) break;
    t.food.push({ id: Math.floor(Math.random() * 1e9), kind: foodId, x: x + rr(-4, 4), y: wh - 0.4, z: Math.random(), vy: -rr(fd.sink * 0.8, fd.sink * 1.2) , mass: fd.mass, age: 0, landed: false });
    g.inv[foodId] -= fd.mass / 1000;
  }
  if (cap > 0) { g.learned.feed = (g.learned.feed ?? 0) + 1; logAct(g, `Nourrissage : ${fd.fr.toLowerCase()}.`, t); }
  return cap;
}
export { feedAbstract };

// ───────── Journal automatique : chaque action RÉUSSIE du joueur est inscrite au journal du bac (même texte que le message affiché au joueur).
type Act<A extends unknown[]> = (g: Game, t: Tank, ...a: A) => Res;
const acted = <A extends unknown[]>(f: Act<A>, say?: (r: Res, ...a: A) => string): Act<A> => (g, t, ...a) => { const r = f(g, t, ...a); if (r.ok) { const m = say ? say(r, ...a) : r.msg; if (m) logAct(g, m.replace(/\s+/g, ' ').trim(), t); } return r; };
export const installSubstrate = acted(installSubstrate0);
export const addHardscape = acted(addHardscape0, (r) => r.msg.split(' — ')[0] + '.');
export const addPlant = acted(addPlant0);
export const addCoral = acted(addCoral0);
export const addEquipment = acted(addEquipment0, (r: Res, id: string, _p?: boolean) => r.msg || `Matériel installé : ${eqById(id).fr}.`);
export const removeItem = acted(removeItem0, (r) => `Élément retiré du bac. ${r.msg}`);
export const fillTank = acted(fillTank0, (r) => r.msg || 'Aquarium rempli.');
export const drainTank = acted(drainTank0);
export const waterChange = acted(waterChange0);
export const topUp = acted(topUp0);
export const trimPlants: Act<[]> = (g, t) => { const r = acted(trimPlants0)(g, t); if (r.ok) g.learned.trim = (g.learned.trim ?? 0) + 1; return r; };
export const dose = acted(dose0);
export const buyFish = acted(buyFish0);
export const sellFish = acted(sellFish0);

// ───────── Succès
const ACH: { id: string; fr: string; xp: number; cash: number; test: (g: Game) => boolean }[] = [
  { id: 'cycled', fr: 'Premier cycle de l’azote établi', xp: 120, cash: 120, test: (g) => g.tanks.some((t) => t.stats.cycled) },
  { id: 'test10', fr: 'Dix tests d’eau réalisés', xp: 30, cash: 20, test: (g) => (g.learned.tests ?? 0) >= 10 },
  { id: 'wc3', fr: 'Trois changements d’eau', xp: 25, cash: 20, test: (g) => (g.learned.wc ?? 0) >= 3 },
  { id: 'birth', fr: 'Première reproduction réussie', xp: 70, cash: 40, test: (g) => g.tanks.some((t) => t.stats.births > 0) },
  { id: 'plants6', fr: 'Six plantes en pleine croissance', xp: 40, cash: 30, test: (g) => g.tanks.some((t) => t.items.filter((i) => i.kind === 'plant' && (i.bio ?? 0) > 0.5).length >= 6) },
  { id: 'adult', fr: 'Un poisson atteint sa taille adulte', xp: 60, cash: 40, test: (g) => g.tanks.some((t) => t.fish.some((f) => f.state !== 'dead' && f.len >= f.lenMax * 0.95 && f.ageH > 400)) },
  { id: 'fish15', fr: '15 poissons en bonne santé', xp: 60, cash: 50, test: (g) => g.tanks.some((t) => t.fish.filter((f) => f.state !== 'dead' && f.health > 85).length >= 15) },
  { id: 'big', fr: 'Un poisson de plus de 20 cm', xp: 90, cash: 80, test: (g) => g.tanks.some((t) => t.fish.some((f) => f.state !== 'dead' && f.len >= 20)) },
  { id: 'weeklife', fr: 'Une semaine de jeu sans perte (bac peuplé)', xp: 80, cash: 60, test: (g) => g.tanks.some((t) => t.fish.length > 3 && t.stats.cleanDays >= 7) },
  { id: 'twotanks', fr: 'Deux aquariums en fonctionnement', xp: 50, cash: 0, test: (g) => g.tanks.filter((t) => t.filled).length >= 2 },
];
export const ACHIEVEMENTS = ACH;
let lastDeaths = new WeakMap<Tank, number>();
export function checkProgress(g: Game) {
  for (const a of ACH) if (!g.ach.includes(a.id) && a.test(g)) {
    g.ach.push(a.id); awardXP(g, a.xp); if (a.cash) earn(g, a.cash);
    logTo(g, 'good', `Succès : ${a.fr}${a.cash ? ` (+${eur(a.cash)})` : ''}`);
  }
  for (const t of g.tanks) {
    const prev = lastDeaths.get(t) ?? t.stats.deaths;
    if (t.stats.deaths > prev) t.stats.cleanDays = 0; else t.stats.cleanDays += 0;
    lastDeaths.set(t, t.stats.deaths);
  }
  void SPECIES; void PLANTS; void CONSUMABLES; void SUBSTRATES; void ACCEL; void fishMass; void (null as unknown as Fish);
}
export function tickCleanDays(g: Game, seconds: number) {
  for (const t of g.tanks) if (t.fish.length > 3) t.stats.cleanDays += seconds * ACCEL.bio / 3600 / 24; // en jours de jeu
}
export function resetCleanDays(t: Tank) { t.stats.cleanDays = 0; }

// ───────── Achats de consommables et de nourriture
export function buyStock(g: Game, id: string): Res {
  const f = FOODS.find((x) => x.id === id); const c = CONSUMABLES.find((x) => x.id === id);
  const price = f ? f.price : c ? c.price : 0; const qty = f ? f.pkg : c ? c.qty : 0;
  if (!price) return no('Produit inconnu.');
  if (c && !hasUnlocked(g, c.lvl)) return no(`Débloqué au niveau ${c.lvl}.`);
  if (!canAfford(g, price)) return no(`Il manque ${eur(price - g.money)}.`);
  spend(g, price); g.inv[id] = (g.inv[id] ?? 0) + qty;
  return ok(`${f ? f.fr : c!.fr} acheté (${eur(price)}).`);
}

/** Réparation d'une fuite de joint : consomme une cartouche de silicone ; le niveau est ramené sous le joint, puis remonté (coût de l'eau neuve non compté ici : utiliser « Compléter le niveau »). */
export function repairLeak(g: Game, t: Tank): Res {
  if (!t.leak) return no('Aucune fuite à réparer.');
  if ((g.inv.silicone ?? 0) < 1) return no('Il faut une cartouche de silicone aquarium (boutique, rayon eau).');
  g.inv.silicone -= 1; t.leak = undefined; awardXP(g, 3);
  logTo(g, 'good', `Joint de ${t.name} repris au silicone : plus de fuite.`, t, Date.now());
  return ok('Joint repris. Complétez le niveau d’eau.');
}
/** Retrait manuel des escargots visibles (à la main, piège à salade) : retire 70 % ; ils reviennent tant que la nourriture et les déchets abondent. */
export function removeSnails(g: Game, t: Tank): Res {
  const s = t.bio.snails ?? 0; if (s <= 0.005) return no('Aucun escargot indésirable visible.');
  t.bio.snails = s * 0.3; awardXP(g, 1);
  return ok('Escargots retirés à la main. Il en reste dans le décor ; tant que les déchets et la nourriture non mangée abondent, ils se multiplient.');
}
/** Retrait manuel des vers plats : retire 60 % (rinçage des supports, aspiration à la pipette) ; le siphon en emporte aussi une part. */
export function removeFlatworms(g: Game, t: Tank): Res {
  const f = t.bio.flat ?? 0; if (f <= 0.005) return no('Aucun ver plat visible.');
  t.bio.flat = f * 0.4; awardXP(g, 2);
  return ok('Vers plats aspirés à la pipette. Il en reste de cachés ; l’eau riche en déchets les laisse revenir.');
}
/** Retrait manuel des Aiptasia visibles (seringue, injection, grattage) : retire 70 % de la population, qui peut revenir si les nutriments restent élevés. */
export function removeAiptasia(g: Game, t: Tank): Res {
  const a = t.bio.aiptasia ?? 0; if (a <= 0.005) return no('Aucune anémone indésirable visible.');
  t.bio.aiptasia = a * 0.3; awardXP(g, 2);
  return ok('Petites anémones indésirables retirées une à une. Il en reste peut-être de cachées dans la roche ; tant que l’eau reste riche en nutriments, elles peuvent revenir.');
}
