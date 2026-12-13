import type { EquipState, PlacedItem, Tank, TankDims, WaterType } from '../core/types';
import { clamp, uid } from '../core/util';
import { eqById, type EqDef } from '../data/equipment';
import { hardById, plantById } from '../data/materials';
import { substrateById } from '../data/materials';
import { freshWater } from './chem';
import { computeFlow, type FlowField } from './flow';

export interface EqRef { item: PlacedItem; def: EqDef; st: EquipState }
export interface Derived {
  innerL: number; innerD: number; innerH: number;   // cm intérieurs
  innerLiters: number; disp: number; cap: number; sump: number;
  area: number; wallArea: number;                   // m²
  bioSA: number; filterSA: number; staticSA: number; denitPot: number;
  cover: number; /** part du couvert due aux seules plantes (supports de ponte sous les feuilles) */ plantCover: number; liveRock: number; rockKg: number;
  dissolveKg: number; woodTannin: number; soilL: number;
  eq: EqRef[]; flow: FlowField; floorDf: number; floorDb: number;
  plantItems: PlacedItem[];
}
/** kg de roche vivante par litre d'eau au-delà duquel le gain sature (paramètre de conception, voir `derive`). */
export const ROCK_SAT_KG_L = 0.24;
const cache = new WeakMap<Tank, Derived>();
const dirty = new WeakSet<Tank>();
export const markDirty = (t: Tank) => { dirty.add(t); };

export function newEquipState(def: EqDef): EquipState {
  const s: EquipState = { on: true, wear: 0, hours: 0, broken: null, clog: 0, media: 0, duty: 0 };
  if (def.kind === 'heater') s.setpoint = 25;
  if (def.kind === 'chiller') s.setpoint = 26;
  if (def.kind === 'light') { s.on_h = 8; s.off_h = 20; s.power = 1; }
  if (def.kind === 'co2') { s.power = 0.4; s.on_h = 7.5; s.off_h = 18.5; s.stock = def.cap; }
  if (def.kind === 'ato') s.stock = def.cap! * 0.5;
  if (def.kind === 'feeder') { s.stock = 0; s.food = 'flakes'; s.times = [9, 19]; s.dose = 1; s.lastDrop = -1; }
  if (def.kind === 'pump') s.power = 1;
  return s;
}

export function newTank(name: string, waterType: WaterType, dims: TankDims, model: string, cabinet = true): Tank {
  return {
    id: uid('t'), name, waterType, dims, model, filled: false,
    water: freshWater(0, 20, waterType), substrate: null, items: [], fish: [], food: [],
    bio: { aob: 0, nob: 0, algaeG: 0, algaeW: 0, detW: 0, detS: 0, pathogens: 0, pathKind: 'ich', med: 0, medKind: '' },
    cabinet, quarantine: false, createdAt: Date.now(), log: [], history: [], tests: {},
    stats: { cleanDays: 0, stableDays: 0, maxPop: 0, births: 0, deaths: 0, cycled: false }, gameH: 0, lastWC: 0, settings: { tech: false }, clutches: [],
  };
}

export function substrateFloor(t: Tank): { df: number; db: number } {
  const s = t.substrate; if (!s) return { df: 0, db: 0 };
  return { df: s.depth * (1 - 0.45 * s.slope), db: s.depth * (1 + 0.9 * s.slope) };
}
/** Hauteur du sol (cm) à la profondeur z (0 fond … 1 devant). */
export function floorAt(t: Tank, z: number): number {
  const { df, db } = substrateFloor(t);
  return df + (db - df) * (1 - z);
}
/** Litres de substrat nécessaires pour une épaisseur/pente donnée. */
export function substrateLiters(dims: TankDims, depth: number, slope: number): number {
  const L = dims.l - 2 * dims.glass / 10, D = dims.d - 2 * dims.glass / 10;
  const avg = depth * (1 + 0.225 * slope);
  return (L * D * avg) / 1000;
}
export const innerDims = (d: TankDims) => ({ l: d.l - 2 * d.glass / 10, d: d.d - 2 * d.glass / 10, h: d.h - d.glass / 10 });

export function itemSize(it: PlacedItem): { w: number; h: number; d: number; mass: number } {
  if (it.kind === 'rock' || it.kind === 'wood') {
    const s = hardById(it.def).sizes[it.size] ?? hardById(it.def).sizes[0]; return { w: s.w, h: s.h, d: s.d, mass: s.mass };
  }
  if (it.kind === 'plant') {
    const p = plantById(it.def); const h = p.maxH * clamp(it.bio ?? 0.3, 0.1, 1.25);
    return { w: Math.max(6, h * (p.type === 'carpet' ? 3 : p.type === 'grass' ? 0.5 : 0.7)), h, d: 8, mass: 0 };
  }
  const e = eqById(it.def); return { w: e.w, h: e.h, d: e.d, mass: 0 };
}

export function derive(t: Tank): Derived {
  let D = cache.get(t);
  if (D && !dirty.has(t)) return D;
  dirty.delete(t);
  const inn = innerDims(t.dims);
  const innerLiters = inn.l * inn.d * inn.h / 1000;
  let disp = 0, bioSA = 0, cover = 0, plantCover = 0, liveRock = 0, rockKg = 0, dissolveKg = 0, woodTannin = 0, soilL = 0, denitPot = 0, denitLive = 0;
  let filterSA = 0, sump = 0;
  const eq: EqRef[] = [];
  const plantItems: PlacedItem[] = [];
  let substrateL = 0;
  if (t.substrate) {
    const sd = substrateById(t.substrate.def);
    substrateL = t.substrate.liters;
    disp += substrateL * 0.62;
    const active = Math.min(1, 3.5 / Math.max(t.substrate.depth, 0.1)) * substrateL;
    bioSA += active * sd.sa;
    if (sd.buffer > 0) soilL = substrateL;
    denitPot += Math.max(0, t.substrate.depth - 4) * (inn.l * inn.d / 10000) * 0.25;
  }
  for (const it of t.items) {
    if (it.kind === 'rock' || it.kind === 'wood') {
      const h = hardById(it.def); const s = h.sizes[it.size] ?? h.sizes[0];
      disp += s.mass / h.density; bioSA += s.mass * h.sa; rockKg += s.mass;
      cover += h.cover * (s.w * s.h) / (inn.l * inn.h) * 0.8;
      if (h.live) { liveRock += s.mass * h.live; denitLive += s.mass * 0.12 * h.live; }
      if (h.dissolve > 0) dissolveKg += s.mass * h.dissolve;
      if (h.tannin > 0) woodTannin += s.mass * h.tannin * (it.bio ?? 1);
    } else if (it.kind === 'plant') {
      plantItems.push(it);
      const p = plantById(it.def); { const c = 0.12 * (it.bio ?? 0.3) * (p.type === 'stem' || p.type === 'grass' ? 1.4 : 0.8); cover += c; plantCover += c; }
    } else if (it.kind === 'equip') {
      const def = eqById(it.def); const st = it.eq!;
      eq.push({ item: it, def, st });
      if (def.kind === 'filter') { filterSA += (def.media?.L ?? 0) * (def.media?.sa ?? 0); sump += def.sump ?? 0; }
      if (def.place === 'wall' || def.place === 'floor') disp += (def.w * def.h * def.d) / 4000;
    }
  }
  // Rendements décroissants de la roche vivante : au-delà de ≈ 0,24 kg par litre d'eau (haut de la règle empirique des aquariophiles, 2 lb/gal), chaque kilo de plus aide de moins
  // (l'eau ne traverse plus l'intérieur des pierres, zones mortes). PARAMÈTRE DE CONCEPTION : la forme exponentielle saturante et le seuil sont de nous ; aucune donnée sourcée ne donne la courbe.
  { const Lw = Math.max(10, innerLiters - disp), Ksat = ROCK_SAT_KG_L * Lw; const f = liveRock > 0 ? (Ksat * (1 - Math.exp(-liveRock / Ksat))) / liveRock : 1; liveRock *= f; denitPot += denitLive * f; }
  const wallArea = (2 * (inn.l + inn.d) * inn.h / 10000) + inn.l * inn.d / 10000;
  const glassSA = wallArea * 0.12;
  const area = inn.l * inn.d / 10000;
  const { df, db } = substrateFloor(t);
  D = {
    innerL: inn.l, innerD: inn.d, innerH: inn.h, innerLiters, disp,
    cap: Math.max(1, (inn.h - 3.5) * inn.l * inn.d / 1000 - disp), sump,
    area, wallArea, bioSA: bioSA + glassSA, filterSA, staticSA: bioSA + glassSA, denitPot,
    cover: clamp(cover, 0, 1.2), plantCover: clamp(plantCover, 0, 1.2), liveRock, rockKg, dissolveKg, woodTannin, soilL, eq,
    flow: undefined as unknown as FlowField, floorDf: df, floorDb: db, plantItems,
  };
  cache.set(t, D);
  D.flow = computeFlow(t, D);
  return D;
}

/** Hauteur de la surface de l'eau en cm au-dessus du fond. */
export function waterHeight(t: Tank): number {
  const D = derive(t);
  return clamp(((t.water.L * 1000 + D.disp * 1000) / (D.innerL * D.innerD)), 0, D.innerH - 1.5);
}
export const waterLevelFrac = (t: Tank) => waterHeight(t) / derive(t).innerH;

export function systemVolume(t: Tank): number { return t.water.L + derive(t).sump; }
export function grossLiters(d: TankDims): number { return d.l * d.h * d.d / 1000; }
