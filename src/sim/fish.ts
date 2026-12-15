import { persoTrait } from './persona';
import type { Clutch, Fish, Game, Tank } from '../core/types';
import { clamp, gauss, outside, rr, pick } from '../core/util';
import { speciesById, type SpeciesDef } from '../data/species';
import { MEDS, MED_EFFECT_MIN } from '../data/meds';
import { derive, floorAt, waterHeight } from './tank';
import { eqById } from '../data/equipment';
import { q10, nh3ppm } from './chem';

export const GUT_PER_G = 10;       // mg d'aliment sec par g de poisson
export const MAINT = 0.0005;       // fraction de la masse en aliment sec / heure
export const FAST = 0.4;
/** Broutage d'algues et de biofilm (C16) : un brouteur (herb ≥ 0,5 et graze > 0) se nourrit en partie de ce qu'il broute, sans dépendre des granulés que les autres poissons mangent avant lui.
 *  PARAMÈTRES DE CONCEPTION (aucune valeur mesurée) : apport maximal = 30 % de l'entretien (MAINT) quand les algues couvrent ≥ 10 % du bac ; le biofilm de base (vitres, décor) vaut 25 % de ce maximum. Un brouteur ne vit donc pas d'algues seules : elles allongent sa survie et complètent la ration.
 *  Ce n'est pas une hausse de résistance : sans algues, sans biofilm exploitable ni nourriture, le brouteur meurt de faim comme avant. */
export const GRAZE_FEED = 0.3 * MAINT, GRAZE_BIOFILM = 0.25, GRAZE_ALGAE_FULL = 0.1;           // métabolisme à jeun
export const RESERVE_CAP = 0.08;

export const fishMass = (f: Fish, s: SpeciesDef = speciesById(f.sp)) => s.ma * f.len ** 3;
export const gutCap = (f: Fish, s: SpeciesDef = speciesById(f.sp)) => fishMass(f, s) * GUT_PER_G;
export const fullness = (f: Fish, s?: SpeciesDef) => f.gut / Math.max(0.01, gutCap(f, s));

export interface ChemSnap {
  T: number; ph: number; gh: number; sal: number; o2: number; co2: number; nh3: number; no2N: number; no3ppm: number; chlorine: number;
  dT: number; dpH: number; dSal: number; V: number; loadG: number; med: number; medKind: string; meds: Record<string, number>; cover: number; lit: number; litNoon: number;
}

export function makeFish(g: Game, t: Tank, spId: string, o: { len?: number; ageH?: number; at?: { x: number; y: number; z: number }; carrier?: boolean; robe?: string } = {}): Fish {
  const s = speciesById(spId);
  const D = derive(t);
  const sex: 'm' | 'f' = Math.random() < 0.5 ? 'm' : 'f';
  const sexF = s.id === 'guppy' ? (sex === 'm' ? 0.72 : 1.12) : s.maleScale ? (sex === 'm' ? s.maleScale : 1) : 1 + (sex === 'f' ? 0.03 : -0.02);
  const lenMax = s.adult * sexF * (1 + 0.05 * gauss());
  const len = o.len ?? s.juv * (0.9 + Math.random() * 0.2);
  const wh = waterHeight(t);
  const at = o.at ?? {
    x: rr(D.innerL * 0.2, D.innerL * 0.8),
    y: clamp(wh * (1 - (s.zone[0] + rr(-0.1, 0.1))), floorAt(t, 0.5) + 4, Math.max(8, wh - 5)),
    z: Math.random(),
  };
  const P = s.persona ?? 0;
  const bold = P ? persoTrait(0.3) : 1 + 0.18 * gauss();
  const f: Fish = {
    id: g.nid++, sp: spId, sex, ageH: o.ageH ?? ageFromLen(s, len), len, gut: 0, reserve: 0.75, health: 100, stress: 8,
    disease: null,
    traits: { bold, soc: P ? persoTrait(0.3) : 1 + 0.18 * gauss(), act: 1 + 0.15 * gauss(), app: P ? persoTrait(0.3) : 1 + 0.15 * gauss(), aggr: 1 + 0.2 * gauss() }, pers: P ? true : undefined,
    hue: Math.random(), ...(o.robe ? { robe: o.robe } : {}), x: at.x, y: at.y, z: at.z, vx: rr(-3, 3), vy: 0, vz: rr(-1, 1), state: 'cruise', stateT: rr(1, 5), target: 0,
    home: { x: at.x, y: at.y, z: at.z }, lenMax, harass: 0, carrier: !!o.carrier, cd: 0,
  };
  f.gut = gutCap(f, s) * 0.5;
  return f;
}
function ageFromLen(s: SpeciesDef, len: number): number {
  const frac = clamp((len - 0.5) / s.adult, 0, 1);
  return s.growDays * 24 * frac * 0.9 + 200;
}
export const isAdult = (f: Fish, s: SpeciesDef) => f.len >= f.lenMax * 0.78;

/** Stress hors plage. `minHalf` fixe une largeur d'échelle minimale (pH : une plage étroite de 0,4 unité ne doit pas rendre 0,15 unité d'écart aussi grave que 75 % de la demi-plage). Continue à la borne (7 → 7). */
export function rangeStress(v: number, lo: number, hi: number, minHalf = 0.01): number {
  const mid = (lo + hi) / 2, half = Math.max((hi - lo) / 2, minHalf);
  const o = v < lo ? (lo - v) / half : v > hi ? (v - hi) / half : 0;
  if (o > 0) return 7 + 43 * Math.min(o, 2.5);
  const x = (v - mid) / Math.max((hi - lo) / 2, 0.01);
  return 7 * x * x;
}

export interface LifeResult { tanN: number; po4: number; detW: number; o2: number; co2: number; deaths: Fish[]; births: Fish[]; spawns: { sp: string; n: number }[]; lost: { sp: string; n: number; why: string }[]; hunts: { pred: Fish; prey: Fish; win: boolean }[]; harass: { by: Fish; to: Fish }[]; shellSwaps: Fish[] }

/** Velours (Oodinium d'eau douce, Amyloodinium marin) : part des infections par agent externe qui sont du velours, plus rapide et plus précoce en dégâts (branchies) que les points blancs.
 *  PARAMÈTRES DE CONCEPTION : aucune prévalence ni cinétique réelle consultée. Le même traitement antiparasitaire est supposé agir sur les deux (simplification). */
export const VELVET_SHARE = 0.3, VELVET_SPEED = 1.3, VELVET_HURT_AT = 0.3;

/** Vie des poissons sur un pas : métabolisme, croissance, stress, santé, maladies, prédation, reproduction. */
export function stepFishLife(g: Game, t: Tank, dtReal: number, hm: number, hb: number, hp: number, C: ChemSnap, online: boolean): LifeResult {
  const D = derive(t);
  const R: LifeResult = { tanN: 0, po4: 0, detW: 0, o2: 0, co2: 0, deaths: [], births: [], spawns: [], lost: [], hunts: [], harass: [], shellSwaps: [] };
  const alive = t.fish.filter((f) => f.state !== 'dead');
  const counts: Record<string, number> = {};
  for (const f of alive) counts[f.sp] = (counts[f.sp] ?? 0) + 1;
  const maxPredMouth = alive.reduce((m, f) => { const s = speciesById(f.sp); return s.predator ? Math.max(m, f.len * s.mouth) : m; }, 0);
  const nAlive = alive.length;

  for (const f of t.fish) {
    const s = speciesById(f.sp);
    if (f.state === 'dead') {
      // décomposition de la dépouille
      f.deadH = (f.deadH ?? 0) + hb;
      const mg = fishMass(f, s) * 1000 * 0.25;
      const frac = Math.min(1, hb / 40);
      R.detW += 0; t.bio.detS += mg * frac * 0.6; R.tanN += mg * frac * 0.07 * 0.4; R.po4 += mg * frac * 0.012 * 3.07;
      R.o2 += mg * frac * 0.9 * 0.5; R.co2 += mg * frac * 0.8;
      f.len = Math.max(0.2, f.len);
      (f as Fish & { rot?: number }).rot = ((f as Fish & { rot?: number }).rot ?? 0) + 0;
      if (f.deadH > 40) f.health = -999; // marqué pour suppression
      continue;
    }
    const mass = fishMass(f, s);
    const cap = gutCap(f, s);
    const qT = q10(C.T, s.temp[1], 2);
    // — broutage : apport propre aux brouteurs
    if (s.graze > 0 && s.herb >= 0.5) {
      const avail = Math.max(GRAZE_BIOFILM, clamp(t.bio.algaeG / GRAZE_ALGAE_FULL, 0, 1));
      f.gut = Math.min(cap * 1.3, f.gut + GRAZE_FEED * avail * Math.min(1, s.graze) * mass * 1000 * hm);
    }
    // — digestion et énergie
    const dig = f.gut * (1 - Math.exp(-0.18 * qT * hm));
    f.gut -= dig;
    const maint = MAINT * mass * 1000 * hm * (f.gut > 0.05 * cap ? 1 : FAST) * qT;
    f.reserve += (dig * 0.85 - maint) / Math.max(1, mass * 1000 * RESERVE_CAP);
    const surplus = Math.max(0, f.reserve - 1.0);
    f.reserve = clamp(f.reserve, -0.2, 1.0);
    if (s.photo) { const lt = clamp((C.litNoon - 0.25) / 0.35, 0, 1); f.reserve = Math.max(f.reserve, Math.min(0.9, 0.2 + 0.8 * s.photo * lt) * (1 - 0.001)); if (lt < 1) f.reserve -= (1 - lt) * 0.0008 * hm * s.photo; }   // photosymbiose (paramètre de conception) : avec assez de lumière à midi, la réserve est tenue par la lumière ; sinon elle s'épuise
    R.tanN += dig * 0.05 + mass * 0.000012 * hm * qT;
    R.detW += dig * 0.22;
    R.po4 += dig * 0.012 * 3.07 / 1;
    const resp = 0.2 * Math.pow(mass, 0.8) * qT * hp * (1 + 0.3 * (dig > 0 ? 1 : 0));
    R.o2 += resp; R.co2 += resp * 1.24;
    // — croissance (von Bertalanffy modulée par la nutrition)
    const k = 3 / (s.growDays * 24);
    const feed = clamp(f.reserve + surplus, 0, 1.3);
    const tOk = clamp(1 - outside(C.T, s.temp[0], s.temp[2]) * 0.6, 0.1, 1);
    f.len += Math.max(0, (f.lenMax - f.len) * k * hb * feed * tOk * (f.health / 100) * (feed > 0.35 ? 1 : 0.1));
    f.ageH += hb;
    if (t.quarantine) f.quarantineH = (f.quarantineH ?? 0) + hb;   // heures de bac passées en quarantaine (garde son total si le poisson est ensuite transféré)
    // — stress cible
    let sT = 0, dmg = 0, cause = '';
    // Cause de mort = la source qui a infligé le plus de dégâts ce pas (et non la dernière ou la première posée).
    const by: Record<string, number> = {}; const hurt = (d: number, c: string) => { dmg += d; by[c] = (by[c] ?? 0) + d; };
    const tr = 1 - 0.12 * (f.traits.bold - 1);
    const sBy: Record<string, number> = {};
    const addS = (v: number, why = 'autres facteurs') => { sT += v; sBy[why] = (sBy[why] ?? 0) + v; };
    addS(rangeStress(C.T, s.temp[0], s.temp[2]), 'température');
    addS(rangeStress(C.ph, s.ph[0], s.ph[1], 0.5), 'pH');
    if (s.water === 'fresh') { addS(rangeStress(C.gh, s.gh![0], s.gh![1]) * 0.8, 'dureté'); if (C.sal > 3) addS(Math.min(60, C.sal * 3), 'salinité'); }
    else addS(rangeStress(C.sal, s.sal![0], s.sal![1]) * 1.2, 'salinité');
    if (C.o2 < s.o2min) { addS(30 * (1 - C.o2 / s.o2min), 'oxygène'); if (C.o2 < s.o2min * 0.5) { const d = (1 - C.o2 / (s.o2min * 0.5)) * 6; hurt(d, 'asphyxie'); } }
    const rN = C.nh3 / s.nh3; if (rN > 0.3) { addS(20 * Math.min(3, rN), 'ammoniac'); if (rN > 1) { const d = Math.min(8, (rN - 1) * 2.5); hurt(d, 'intoxication à l’ammoniac'); } }
    const rI = C.no2N / s.no2; if (rI > 0.3) { addS(18 * Math.min(3, rI), 'nitrites'); if (rI > 1) { const d = Math.min(6, (rI - 1) * 1.8); hurt(d, 'intoxication aux nitrites'); } }
    const rV = C.no3ppm / s.no3; if (rV > 0.5) addS(18 * Math.min(2.5, rV - 0.5), 'nitrates');
    if (s.water === 'fresh' && C.co2 > 30) { addS((C.co2 - 30) * 1.3, 'CO₂'); if (C.co2 > 75) { hurt((C.co2 - 75) * 0.25, 'excès de CO₂'); } }
    if (C.chlorine > 0.02) { hurt(C.chlorine * 30, 'chlore'); addS(30 * C.chlorine); }
    if (C.med > 0.3 && s.hardy < 0.45) { addS(8 * C.med); }
    const load = C.loadG / Math.max(1, C.V);
    if (load > 1.0) addS(Math.min(35, (load - 1.0) * 28), 'surpopulation');
    if (s.photo && C.litNoon < 0.5) addS(Math.min(40, (0.5 - C.litNoon) * 80 * s.photo), 'manque de lumière');
    if (C.V < s.minL) addS(Math.min(25, 22 * (1 - C.V / s.minL)), 'volume insuffisant');
    const nCon = counts[f.sp] ?? 1;
    if (s.school > 1 && nCon < s.school) addS(15 * (1 - nCon / s.school) * tr, 'banc trop petit');
    if (D.cover < s.hide * 0.5) addS((s.hide * 0.5 - D.cover) * 26, 'manque de cachettes');
    if (maxPredMouth >= f.len && !(s.predator && s.mouth * f.len > 0 && f.len >= maxPredMouth / Math.max(0.01, s.mouth))) addS(16 * (1 - 0.6 * clamp(D.cover, 0, 1)) * tr);
    if (f.reserve < 0.3) addS(22 * (0.3 - f.reserve) / 0.3, 'faim');
    addS(18 * Math.max(0, Math.abs(C.dT) - 0.7) + 30 * Math.max(0, Math.abs(C.dpH) - 0.14) + 5 * Math.max(0, Math.abs(C.dSal) - 0.5));
    addS(f.harass ?? 0, 'harcèlement');
    if (s.noct > 0.7 && C.lit > 0.8 && D.cover < 0.25) addS(8);
    if (f.disease) addS(14 * f.disease.sev, 'maladie');
    sT = Math.min(100, sT * (0.9 + 0.2 * tr));
    f.stress += (sT - f.stress) * (1 - Math.exp(-hm * 0.35));
    f.harass = (f.harass ?? 0) * Math.exp(-hm * 0.6);
    // — santé
    if (f.reserve < 0.12) { hurt((0.12 - f.reserve) * 8, 'famine'); }
    if (f.stress > 65) { hurt((f.stress - 65) * 0.045, `stress chronique (${Object.entries(sBy).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'indéterminé'})`); }
    // — maladies
    // ⚠ TOUS les coefficients de ce bloc sont des PARAMÈTRES DE CONCEPTION (gameplay), aucun n'est une donnée scientifique ni une fréquence réelle (référentiel des incidents, §17 et §19 : ND).
    //   Exposition : l'agent n'existe que dans l'eau (t.bio.pathogens), apporté par un porteur ou un malade ; jamais de génération spontanée de l'agent parasitaire.
    //   Contagion : 0,03 + 0,55 × stress/100 (poids du stress), ×4 si le poisson est porteur, × sensibilité de l'espèce ; gravité initiale 0,08.
    //   Pourriture des nageoires (syndrome multifactoriel) : seulement si stress > 55 ET (nitrates > 55 mg/L OU détritus de sol par litre > 4, unité du moteur), probabilité 0,015 par heure de biologie × sensibilité ; gravité initiale 0,1.
    //   Évolution : +0,05 à +0,10 par heure de biologie selon le stress (×0,8 si bactérienne) ; guérison naturelle −0,012 si stress < 22 et gravité < 0,35 ; dégâts au-delà de 0,4.
    const path = t.bio.pathogens;
    if (!f.disease) {
      if (s.invert) { /* les invertébrés n'attrapent pas les maladies de poissons */ } else {
      const kindSalt = s.water === 'salt';
      const p = 1 - Math.exp(-hm * s.suscept * path * (0.03 + 0.55 * f.stress / 100) * (f.carrier ? 4 : 1));
      if (Math.random() < p) f.disease = { id: Math.random() < VELVET_SHARE ? 'velvet' : kindSalt ? 'cryptocaryon' : 'ich', sev: 0.08 };
      else if (f.stress > 55 && (C.no3ppm > 55 || t.bio.detS / Math.max(1, C.V) > 4) && Math.random() < 0.015 * hm * s.suscept) f.disease = { id: 'finrot', sev: 0.1 };
      }
    } else {
      const d = f.disease; const bact = d.id === 'finrot'; const velvet = d.id === 'velvet';
      const cm = C.meds[bact ? 'med_bact' : 'med_ich'] ?? 0; const matched = cm > MED_EFFECT_MIN;
      d.sev += (0.05 + 0.05 * f.stress / 100) * hm * (bact ? 0.8 : velvet ? VELVET_SPEED : 1);
      if (matched) d.sev -= 0.35 * cm * (MEDS[bact ? 'med_bact' : 'med_ich'].efficacite) * hm;
      if (f.stress < 22 && d.sev < 0.35) d.sev -= 0.012 * hm;
      d.sev = clamp(d.sev, 0, 1);
      if (d.sev <= 0) { f.disease = null; f.carrier = false; }
      else {
        if (d.sev > (velvet ? VELVET_HURT_AT : 0.4)) { hurt((d.sev - (velvet ? VELVET_HURT_AT - 0.1 : 0.3)) * 2.6, bact ? 'infection bactérienne' : velvet ? 'atteinte des branchies (velours)' : 'points blancs'); }
        if (!bact) t.bio.pathogens = clamp(t.bio.pathogens + 0.02 * d.sev * hm, 0, 1);
      }
    }
    // un porteur sain relâche un peu d'agent dans l'eau (0,004 par heure de biologie, paramètre de conception) ; un malade en relâche 0,02 × gravité (ci-dessus)
    if (f.carrier && !f.disease) t.bio.pathogens = clamp(t.bio.pathogens + 0.004 * hm, 0, 1);
    // — soin / sénescence
    const lifeH = s.life * 8760 * (s.invert ? 0.8 + 0.4 * ((f.id * 0.7548776662) % 1) : 1);   // invertébrés : durée de vie variable d'un individu à l'autre (±20 %), pour que les colonies ne s'éteignent pas par vagues
    const old = f.ageH / lifeH;
    if (Math.random() < 1 - Math.exp(-hb * Math.exp(12 * (old - 1)) / (0.06 * lifeH))) { hurt(200, 'vieillesse'); }
    if (s.invert) for (const k in C.meds) { const tox = MEDS[k]?.toxInvertebres ?? 1; if (C.meds[k] > 0.03 && tox > 0) hurt(400 * C.meds[k] * tox, `traitement (${MEDS[k]?.fr.toLowerCase() ?? k})`); }
    // Cumul des dégâts par source sur la vie du poisson : la cause affichée est la source qui a le plus contribué à sa mort.
    if (dmg > 0) { const acc = f.dmgBy ?? (f.dmgBy = {}); for (const k in by) acc[k] = (acc[k] ?? 0) + by[k] * hm; }
    cause = Object.entries(f.dmgBy ?? by).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
    f.health -= dmg * hm;
    if (dmg < 0.02 && f.stress < 38 && f.reserve > 0.35 && !f.disease) f.health = Math.min(100, f.health + 0.4 * hm * (1 + (1 - f.health / 100)));
    if (f.health <= 0) { f.state = 'dead'; f.cause = cause || 'cause inconnue'; f.deadH = 0; R.deaths.push(f); continue; }
    // — reproduction (vivipares)
    const rp = s.repro;
    if ((rp.type === 'livebearer' || rp.type === 'egg-carry') && rp.implemented) {
      if (f.cd) f.cd = Math.max(0, f.cd - hb);
      const matF = s.invert ? 0.85 + 0.3 * ((f.id * 0.6180339887) % 1) : 1;   // maturité étalée d'un individu à l'autre (invertébrés)
      const mature = f.ageH > rp.matDays * 24 * matF && isAdult(f, s);
      if (mature && f.sex === 'f') {
        if (f.preg) {
          f.preg.t -= hb * (f.health > 50 ? 1 : 0.5);
          if (f.preg.t <= 0 && nAlive < 400) {
            // invertébrés : seule une partie des larves survit, et la colonie est bornée par la surface de biofilm (≈ 1 individu / 12 L, 60 max)
            const room = s.invert ? Math.max(0, Math.min(60, Math.round(t.water.L / 12)) - (counts[f.sp] ?? 0)) : Infinity;
            const nBorn = s.invert ? Math.min(room, Math.round(f.preg.n * 0.4)) : f.preg.n;
            for (let i = 0; i < nBorn; i++) {
              const fry = makeFish(g, t, f.sp, { robe: f.robe, len: rp.fryLen ?? 0.7, ageH: 0, at: { x: f.x + rr(-3, 3), y: f.y + rr(-2, 2), z: clamp(f.z + rr(-0.1, 0.1), 0, 1) } });
              fry.reserve = 0.8; fry.gut = gutCap(fry, s) * 0.3; R.births.push(fry);
            }
            f.preg = undefined; f.cd = (rp.cooldownDays ?? 8) * 24 * (s.invert ? rr(0.7, 1.5) : 1);
          }
        } else if (!f.cd && f.reserve > 0.5 && f.health > 55 && f.stress < 60) {
          const hasMale = alive.some((m) => m.sp === f.sp && m.sex === 'm' && m.ageH > rp.matDays * 24 * 0.8 && m.health > 40);
          if (hasMale && Math.random() < 1 - Math.exp(-hb * (s.invert ? 0.005 : 0.012))) {
            const [a, b] = rp.brood!; f.preg = { t: rp.gestDays! * 24 * (s.invert ? rr(0.8, 1.25) : 1), n: Math.round(rr(a, b) * clamp(f.len / f.lenMax, 0.5, 1.1)) };
          }
        }
      }
    }
  }

  // — ponte (espèces à œufs) : un couple mature, en bonne santé, dans une eau adaptée, pond sur un support
  t.clutches = t.clutches ?? [];
  // limite de charge : un bac déjà dense (> 0,2 g de poisson par litre) ne voit pas de nouvelles pontes
  const loadGL = alive.reduce((m, q) => m + fishMass(q), 0) / Math.max(10, C.V);
  for (const f of alive) {
    const s = speciesById(f.sp), rp = s.repro;
    if (loadGL > 0.2) break;
    if (!rp.implemented || !rp.eggs || f.sex !== 'f' || f.state === 'dead') continue;
    if (f.cd) f.cd = Math.max(0, f.cd - hb);
    const mature = f.ageH > rp.matDays * 24 && isAdult(f, s);
    if (!mature || f.cd || f.reserve < 0.55 || f.health < 60 || f.stress > 45) continue;
    if ((rp.site === 'leaf' ? D.plantCover : D.cover) < (rp.needCover ?? 0)) continue;   // œufs collés sous les feuilles : il faut des plantes, pas seulement des roches
    if (C.T < s.temp[0] + 1 || C.T > s.temp[2] - 1 || C.ph < s.ph[0] || C.ph > s.ph[1] || (s.sal && (C.sal < s.sal[0] || C.sal > s.sal[1]))) continue;
    if (C.no2N > 0.05 || C.nh3 > 0.01) continue;
    const male = alive.find((m) => m.sp === f.sp && m.sex === 'm' && m.id !== f.id && m.ageH > rp.matDays * 24 * 0.8 && m.health > 50 && m.stress < 60);
    if (!male) continue;
    // porteur (incubation buccale) et gardien : selon l'espèce, la femelle ou le mâle
    const carrier = rp.type === 'mouth' ? (rp.carrier === 'm' ? male : f) : null;
    if (carrier && t.clutches.some((c) => c.carried && c.by === carrier.id)) continue;   // un porteur n'incube qu'une ponte à la fois
    const guardian = rp.guardSex === 'm' ? male : f;
    if (rp.guard && !carrier && alive.filter((q) => q.sp === f.sp).length > 2 && s.terr > 0 && t.clutches.some((c) => c.sp === f.sp && c.guard)) continue;
    // fréquence volontairement basse : en bac communautaire, la plupart des espèces pondent rarement
    if (Math.random() < 1 - Math.exp(-hb * 0.0009 * (1 + (f.reserve - 0.55)))) {
      const [a, b] = rp.eggs; const n = Math.round(rr(a, b) * clamp(f.len / f.lenMax, 0.6, 1.1));
      t.clutches.push({ id: g.nid++, sp: f.sp, x: f.x, y: Math.min(f.y, floorAt(t, f.z) + 12), z: f.z, n, t: rp.hatchH ?? 48, t0: rp.hatchH ?? 48, by: (carrier ?? guardian).id, guard: !!rp.guard && !carrier, site: rp.site, carried: !!carrier });
      f.cd = (rp.cooldownDays ?? 14) * 24; f.reserve = Math.max(0.2, f.reserve - 0.25);
      R.spawns.push({ sp: f.sp, n });
    }
  }
  // — œufs : prédation, moisissure (eau dégradée), éclosion ; la garde parentale protège la ponte
  // Survie des alevins jusqu'à l'éclosion simulée : très faible en bac communautaire (≈ 4 %), meilleure avec garde (≈ 15 %) ; au plus 20 alevins affichés par ponte
  const HATCH_CAP = 20;
  for (const c of t.clutches) {
    const s = speciesById(c.sp), rp = s.repro;
    const parent = alive.find((q) => q.id === c.by && q.health > 30);
    if (c.carried) {   // incubation buccale : les œufs suivent le porteur ; sans porteur en état de les garder, ils sont perdus
      if (!parent) { c.n = 0; c.t = -1; R.lost.push({ sp: c.sp, n: 0, why: 'porteur mort ou affaibli' }); continue; }
      c.x = parent.x; c.y = parent.y; c.z = parent.z;
    }
    const guarded = c.guard && !!parent && parent.stress < 70;
    const eaters = alive.filter((q) => q.len >= 1.5 && !(guarded && q.id === c.by)).length;
    const eatRate = 0.0045 * eaters / (1 + 4 * clamp(D.cover, 0, 1)) * (guarded ? 0.08 : 1);
    let loss = c.carried ? 0 : 1 - Math.exp(-eatRate * hb);
    // moisissure : l'eau chargée en nitrites/ammoniac tue les œufs, la garde les nettoie en partie
    if (!c.carried && (C.no2N > 0.2 || C.nh3 > 0.02)) loss = Math.max(loss, 1 - Math.exp(-hb * 0.03 * (guarded ? 0.4 : 1)));
    const dead = Math.min(c.n, Math.round(c.n * loss + (Math.random() < (c.n * loss) % 1 ? 1 : 0)));
    c.n -= dead; c.t -= hb * (C.T < s.temp[0] ? 0.7 : 1);
    if (c.n <= 0) { c.t = -1; R.lost.push({ sp: c.sp, n: 0, why: guarded ? 'moisissure' : 'mangés' }); continue; }
    if (c.t <= 0) {
      // capacité d'accueil de l'espèce : plus le bac est peuplé de cette espèce (rapporté à son volume minimum et à la taille du banc), moins les alevins survivent
      const cap = Math.max(4, Math.floor(C.V / s.minL * Math.max(s.school, 2)));
      const room = clamp(1 - (counts[c.sp] ?? 0) / cap, 0, 1);
      const k = Math.min(HATCH_CAP, Math.round(c.n * (c.carried ? 0.4 : c.guard ? 0.15 : 0.04) * room), Math.max(0, cap - (counts[c.sp] ?? 0)), Math.max(0, 400 - nAlive));   // jamais au-delà de la capacité d'accueil
      for (let i = 0; i < k; i++) {
        const fry = makeFish(g, t, c.sp, { robe: t.fish.find((x) => x.id === c.by)?.robe, len: rp.fryLen ?? 0.4, ageH: 0, at: { x: c.x + rr(-3, 3), y: c.y + rr(0, 4), z: clamp(c.z + rr(-0.05, 0.05), 0, 1) } });
        fry.reserve = 0.8; fry.gut = gutCap(fry, s) * 0.3; R.births.push(fry);
      }
      R.lost.push({ sp: c.sp, n: c.n - k, why: 'écl' });
    }
  }
  t.clutches = t.clutches.filter((c) => c.t > 0 && c.n > 0);

  // — prédation (hasard fondé sur la faim, la taille de la bouche, les abris et la dilution du banc)
  const dayLit = C.lit;
  for (const p of alive) {
    if (p.health <= 0 || p.state === 'dead') continue;
    const sp = speciesById(p.sp);
    if (sp.mouth <= 0) continue;
    const hunger = clamp(1 - fullness(p, sp) * 1.25, 0, 1);
    if (hunger < 0.12) continue;
    const reach = p.len * sp.mouth;
    const prey = alive.filter((q) => q !== p && q.state !== 'dead' && q.health > 0 && q.len <= reach && q.len < p.len * 0.85 && !(q.sp === p.sp && sp.herb > 0.5));
    if (!prey.length) continue;
    const base = sp.predator ? 0.011 : 0.0009;
    const nocturnalBoost = 1 + (sp.noct - 0.2) * 0.6 * (1 - dayLit);
    const rate = base * hunger * nocturnalBoost * p.traits.aggr / (1 + 0.8 * D.cover);
    let events = 0, budget = dtReal * rate;
    const maxEv = online ? 1 : 8;
    while (budget > 0 && events < maxEv && prey.length) {
      const pr = Math.min(1, budget); budget -= 1;
      if (Math.random() > pr) break;
      const q = pick(prey);
      const nSame = counts[q.sp] ?? 1;
      const sq = speciesById(q.sp);
      const win = Math.random() < clamp(0.62 - 0.3 * D.cover - 0.025 * Math.min(nSame - 1, 14) - 0.1 * (sq.speed / 3) + (dayLit < 0.15 && sq.noct < 0.5 ? 0.15 : 0), 0.04, 0.9);
      if (online) {
        if (p.state !== 'hunt') { p.state = 'hunt'; p.target = q.id; p.stateT = 2.6; p.win = win; R.hunts.push({ pred: p, prey: q, win }); }
      } else if (win) {
        q.health = 0; q.state = 'dead'; q.cause = `dévoré (${sp.fr})`; q.deadH = 999; R.deaths.push(q);
        p.gut = Math.min(gutCap(p, sp) * 1.5, p.gut + fishMass(q) * 1000 * 0.22);
        const i = prey.indexOf(q); if (i >= 0) prey.splice(i, 1);
        if (!prey.length) break;
      }
      events++;
    }
  }
  // — coquilles : sans coquille de rechange, un bernard-l'ermite peut tuer un gastéropode pour la sienne (comportement connu ; fréquence = paramètre de conception)
  const hermits = alive.filter((f) => f.state !== 'dead' && f.health > 0 && speciesById(f.sp).shellSeeker);
  if (hermits.length) {
    const spare = Math.max(0, t.shells ?? 0), lack = 1 - Math.min(1, spare / hermits.length);
    if (lack > 0) {
      const snails = alive.filter((q) => q.state !== 'dead' && q.health > 0 && speciesById(q.sp).shelled);
      if (snails.length && Math.random() < 1 - Math.exp(-hb * 0.004 * lack * hermits.length)) { const q = pick(snails); q.health = 0; q.state = 'dead'; q.cause = 'tué pour sa coquille (bernard-l’ermite)'; q.deadH = 999; R.deaths.push(q); }
    }
  }
  // — échange de coquille : un bernard-l'ermite change de coquille quand il a grandi ou, parfois, pour en essayer une autre — seulement s'il y a une coquille vide de rechange
  //   dans le bac (`t.shells`). L'ancienne coquille est laissée sur place et reste disponible : le stock ne diminue pas. PARAMÈTRES DE CONCEPTION (aucune donnée sourcée) :
  //   croissance de 8 % depuis le dernier échange → échange ; sinon 0,004 par heure de biologie (intervalle moyen 250 h de biologie ≈ 42 h réelles en mode hybride) tant qu'il y a une coquille de rechange.
  for (const h of hermits) {
    h.shell = h.shell ?? (Math.random() < 0.5 ? 'turbinated' : 'conical'); h.shellLen = h.shellLen ?? h.len;
    if ((t.shells ?? 0) < 1 || h.state === 'dead') continue;
    const grown = h.len >= h.shellLen * 1.08;
    if (grown || Math.random() < 1 - Math.exp(-hb * 0.004)) { h.shell = h.shell === 'turbinated' ? 'conical' : 'turbinated'; h.shellLen = h.len; h.shellSwaps = (h.shellSwaps ?? 0) + 1; R.shellSwaps.push(h); }
  }
  // — territorialité / agressivité
  for (const a of alive) {
    const sa = speciesById(a.sp);
    if (sa.aggr < 0.1 || a.state === 'dead') continue;
    const others = alive.filter((q) => q !== a && q.len < a.len * 1.6 && (sa.terr > 0 ? q.sp === a.sp || sa.aggr > 0.35 : sa.aggr > 0.3));
    if (!others.length) continue;
    const dens = Math.min(2.5, (sa.terr > 0 ? (sa.terr * sa.terr * 3.14) / (D.innerL * D.innerD) : 0.4) * 12 / Math.max(1, 3 + D.cover * 4));
    const rate = sa.aggr * 0.0016 * dens * a.traits.aggr;
    if (Math.random() < 1 - Math.exp(-rate * dtReal)) {
      const q = pick(others);
      const sq = speciesById(q.sp);
      q.harass = (q.harass ?? 0) + 10 * sa.aggr * (1 - 0.5 * D.cover) * (sq.hardy < 0.5 ? 1.3 : 1);
      q.health -= 0.4 * sa.aggr * hm * 3;
      if (online && a.state !== 'hunt' && a.state !== 'flee') { a.state = 'defend'; a.target = q.id; a.stateT = 2.0; }
      R.harass.push({ by: a, to: q });
    }
  }
  void nh3ppm;
  return R;
}

// ───────── Sauts hors du bac
/** Une propension 1 saute en moyenne une fois par an d'heures biologiques, sans couvercle (PARAMÈTRE DE CONCEPTION, non validé : aucune fréquence réelle n'a été trouvée). */
export const JUMP_PER_BIO_HOUR = 1 / (24 * 365);
/** Part du risque qui subsiste avec un couvercle vitré (découpes de câbles, couvercle ouvert au nourrissage) : paramètre de conception. */
export const LID_RESIDUAL = 0.05;
/** Facteur de stress : l'aquariophilie grand public cite lumière soudaine, eau de mauvaise qualité (ammoniac, pH), manque de cachettes, harcèlement. Ici on n'utilise que le stress déjà calculé du poisson. */
export const jumpStressFactor = (stress: number) => 1 + 4 * Math.min(1, Math.max(0, stress / 100));   // stress des poissons : 0 à 100
export const hasLid = (t: Tank) => t.items.some((i) => i.kind === 'equip' && eqById(i.def).kind === 'lid' && i.eq?.broken !== 'dead');
/** Tire les sauts d'un pas de `hb` heures biologiques ; retire les poissons concernés (morts hors de l'eau) et les renvoie. */
export function rollJumps(t: Tank, hb: number, rnd: () => number = Math.random): Fish[] {
  const lid = hasLid(t); const out: Fish[] = [];
  for (const f of t.fish) {
    if (f.state === 'dead') continue; const j = speciesById(f.sp).jump ?? 0; if (j <= 0) continue;
    const rate = JUMP_PER_BIO_HOUR * j * jumpStressFactor(f.stress) * (lid ? LID_RESIDUAL : 1);
    if (rnd() < 1 - Math.exp(-rate * hb)) { f.state = 'dead'; f.cause = 'a sauté hors du bac'; f.health = -999; out.push(f); }
  }
  return out;
}
