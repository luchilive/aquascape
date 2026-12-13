import { ACCEL, type Game, type Tank } from '../core/types';
import { clamp, rr } from '../core/util';
import { foodById } from '../data/equipment';
import { MEDS, MED_DECAY_PER_H, medsOf, syncMeds } from '../data/meds';
import { plantById, hardById, substrateById } from '../data/materials';
import { speciesById } from '../data/species';
import { coralById } from '../data/corals';
import { calcPH, caco3Exchange, co2eq, gh as ghOf, nh3ppm, no3ppm, no2ppm, o2sat, phFactor, q10, tempFactor, TAP } from './chem';
import { derive, waterHeight, markDirty } from './tank';
import { stepCorals, type CoralEnv } from './corals';
import { flowAt } from './flow';
import { stepFishLife, fishMass, gutCap, rollJumps, hasLid, type ChemSnap } from './fish';

export interface Env { now: number; hour: number; room: number; online: boolean; heat?: number; cold?: number }
/** Les tests de bilan (matière conservée) désactivent les coupures aléatoires. */
export const FEATURES = { outages: true, jumps: true, leaks: true };
/** Une fuite de joint apparaît en moyenne tous les ~2 ans réels sur un bac d'au moins quelques années de matériel (PARAMÈTRE DE CONCEPTION, aucune statistique réelle trouvée). */
export const LEAK_PER_REAL_HOUR = 1 / (24 * 365 * 2);
/** Perte quand le joint fuit : 0,2 à 1,2 % du volume par heure de bac ; la fuite s'arrête d'elle-même sous la moitié du niveau (le joint n'est alors plus immergé). */
export const LEAK_MIN = 0.002, LEAK_MAX = 0.012, LEAK_STOP_LEVEL = 0.5;
export const ELEC_PRICE = 0.25 * 4;   // €/kWh de jeu (le temps réel est facturé avec un facteur de jeu)

/** Action du joueur : inscrite au journal du bac ; une même action répétée en moins de 5 min est regroupée (« ×3 ») pour ne pas noyer les alertes. */
/** Qui agit : le joueur, ou l'autopilote du mode fond d'écran. Les gestes de l'autopilote sont journalisés comme tels, jamais comme des gestes du joueur. */
export const actor = { auto: false };
export const AUTO_PREFIX = 'Mode fond d’écran : ';
export function logAct(g: Game, msg0: string, t: Tank, ts = Date.now()) {
  const msg = actor.auto ? AUTO_PREFIX + msg0.charAt(0).toLowerCase() + msg0.slice(1) : msg0;
  const last = g.log[g.log.length - 1];
  if (last && last.act === msg && last.tank === t.id && ts - last.t < 300_000) { last.n = (last.n ?? 1) + 1; last.t = ts; last.msg = `${msg} (×${last.n})`; return; }
  g.log.push({ t: ts, lvl: 'info', msg, tank: t.id, act: msg, n: 1 });
  if (g.log.length > 400) g.log.splice(0, g.log.length - 400);
}
export function logTo(g: Game, lvl: 'info' | 'warn' | 'bad' | 'good', msg: string, t?: Tank, ts = Date.now()) {
  g.log.push({ t: ts, lvl, msg, tank: t?.id });
  if (g.log.length > 400) g.log.splice(0, g.log.length - 400);
}

interface Lamp { cx: number; half: number; par: number; level: number }
const smooth = (a: number, b: number, v: number) => { const x = clamp((v - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
/** Niveau d'une rampe selon la photopériode (heure réelle) avec aube/crépuscule de 40 min. */
export function lampLevel(on: number, off: number, hour: number, r = 0.66): number {
  const inWin = (h: number) => on < off ? h >= on && h < off : h >= on || h < off;
  const d = (h: number, a: number) => { let x = h - a; if (x < -12) x += 24; if (x > 12) x -= 24; return x; };
  if (!inWin(hour)) { // aube / crépuscule
    const dOn = d(hour, on), dOff = d(hour, off);
    if (dOn > -r && dOn <= 0) return smooth(-r, 0, dOn) * 0.8;
    if (dOff >= 0 && dOff < r) return 0.8 * (1 - smooth(0, r, dOff));
    return 0;
  }
  const dOn = d(hour, on), dOff = d(hour, off);
  if (dOn >= 0 && dOn < r) return 0.8 + 0.2 * smooth(0, r, dOn);
  if (dOff <= 0 && dOff > -r) return 0.8 + 0.2 * smooth(0, r, -dOff);
  return 1;
}
export function lamps(t: Tank, hour: number): Lamp[] {
  const out: Lamp[] = [];
  for (const { item, def, st } of derive(t).eq) {
    if (def.kind !== 'light' || !st.on || st.broken === 'dead' || (t.outage ?? 0) > 0) continue;
    const lvl = lampLevel(st.on_h ?? 8, st.off_h ?? 20, hour, def.smart ? st.ramp ?? 1.5 : 0.66) * (st.power ?? 1) * (1 - 0.25 * st.wear);
    out.push({ cx: item.x, half: (def.len ?? 100) / 2, par: def.par ?? 50, level: lvl });
  }
  return out;
}
/** Environnement vu par les coraux d'un bac à l'heure donnée (même calcul que la simulation ; sert aussi à l'interface). */
export function coralEnvFor(t: Tank, hour: number): Omit<CoralEnv, 'hb'> {
  const D = derive(t), w = t.water, b = t.bio, wh = waterHeight(t); const L = lamps(t, hour); const V = Math.max(10, w.L + D.sump);
  const kd = 0.013 * (1 + 2.2 * b.algaeW + 1.2 * w.tannin) * (1 + 0.5 * b.algaeG);
  const m = medsOf(b); let medTox = 0; for (const k in m) medTox += m[k] * (MEDS[k]?.toxInvertebres ?? 0);
  const fr = b.detW / V;
  return { w, V, parAt: (x, y) => parSurface(L, x) * Math.exp(-kd * Math.max(0, wh - y)) * (1 - 0.45 * b.algaeG), flowAt: (x, y) => flowAt(D.flow, D.innerL, D.innerH, x, y).sp, food: fr / (fr + 0.05), medTox };
}
export function parSurface(L: Lamp[], x: number): number {
  let p = 0;
  for (const l of L) { const d = Math.max(0, Math.abs(x - l.cx) - l.half); p += l.par * l.level * (1 - smooth(0, 35, d)); }
  return p;
}
export function lightLevel(t: Tank, hour: number): number {
  const L = lamps(t, hour); if (!L.length) return 0;
  return clamp(Math.max(...L.map((l) => l.level)), 0, 1);
}
/** Luminosité ambiante pour le comportement (lampes ou fenêtre). */
export function ambientLit(t: Tank, hour: number): number {
  const day = hour >= 7 && hour < 21 ? (hour < 8 ? 0.5 : hour > 20 ? 0.5 : 1) : 0;
  return clamp(Math.max(lightLevel(t, hour), day * 0.28), 0, 1);
}

const prevMap = new WeakMap<Tank, { T: number; ph: number; sal: number; dT: number; dpH: number; dSal: number }>();
const fPhoto = (par: number, need: number) => par / (par + 12 + 105 * need);

/** mg d'azote stockés dans un film d'algues vertes couvrant 100 % d'un m² de paroi/sol (≈ 2 g de matière sèche à ~7 % d'N). */
export const ALGAE_N_PER_M2 = 150;
export function stepTank(g: Game, t: Tank, dt: number, env: Env): void {
  if (!t.filled) return;
  const D = derive(t);
  const w = t.water, b = t.bio;
  const hp = dt * ACCEL.phys / 3600, hb = dt * ACCEL.bio / 3600, hm = dt * ACCEL.metab / 3600;
  t.gameH += hb;
  const wh = waterHeight(t);
  const V = Math.max(10, w.L + D.sump);
  const Lamps = lamps(t, env.hour);
  const agit = D.flow.agitation;

  // ───────── Coupure de courant : rare (≈ 1 par mois réel), 15 min à ~3 h réelles ; sans onduleur, tout le matériel s'arrête
  // Durées en heures RÉELLES (le jeu accélère le temps : 1 h réelle = plusieurs heures de bac)
  const wasOut = (t.outage ?? 0) > 0;
  if (wasOut) t.outage = Math.max(0, (t.outage ?? 0) - dt / 3600);
  else if (FEATURES.outages && Math.random() < 1 - Math.exp(-dt / 3600 / (24 * 30))) {
    t.outage = 0.25 + Math.pow(Math.random(), 2.2) * 3;
    logTo(g, 'warn', `Coupure de courant dans ${t.name} : filtration, chauffage et éclairage à l'arrêt (≈ ${Math.max(1, Math.round((t.outage ?? 0) * 60))} min).`, t, env.now);
  }
  // Canicule : message d'information au début et à la fin pour chaque bac (pas d'alerte permanente)
  if ((env.heat ?? 0) > 0 && !t.heatwave) { t.heatwave = true; logTo(g, 'warn', `Canicule : la pièce est plus chaude de ${env.heat} °C environ. Surveillez la température de ${t.name} (brassage, ventilation, éclairage plus court).`, t, env.now); }
  else if (!(env.heat ?? 0) && t.heatwave) { t.heatwave = false; logTo(g, 'info', `La canicule est terminée ; la température de ${t.name} va revenir à la normale.`, t, env.now); }
  // Vague de froid : mêmes messages de début et de fin que la canicule
  if ((env.cold ?? 0) > 0 && !t.coldwave) { t.coldwave = true; logTo(g, 'warn', `Vague de froid : la pièce est plus froide de ${env.cold} °C environ. Vérifiez que le chauffage de ${t.name} suffit (et que sa consigne est bien réglée).`, t, env.now); }
  else if (!(env.cold ?? 0) && t.coldwave) { t.coldwave = false; logTo(g, 'info', `La vague de froid est terminée ; la température de ${t.name} va revenir à la normale.`, t, env.now); }
  const blackout = (t.outage ?? 0) > 0;
  if (blackout !== wasOut) { markDirty(t); if (wasOut) logTo(g, 'good', `Le courant est revenu dans ${t.name}.`, t, env.now); }
  // ───────── Équipements
  let heatW = 0, powerW = 0, filterFlow = 0, skim = 0, uvFlow = 0, co2mg = 0, atoWanted = false;
  const filters: { flow: number; st: typeof D.eq[0]['st']; def: typeof D.eq[0]['def'] }[] = [];
  const hasRO = D.eq.some((e) => e.def.kind === 'ro');
  for (const e of D.eq) {
    const { def, st } = e;
    const running = st.on && st.broken !== 'dead' && !blackout;
    if (running) {
      st.hours += hp; if (!def.wearless) st.wear = Math.min(1, st.wear + hp / (def.mtbf * 0.5));
      if (!st.broken && !def.wearless && Math.random() < 1 - Math.exp(-2 * st.hours / (def.mtbf * def.mtbf) * hp)) {
        st.broken = def.kind === 'heater' && Math.random() < 0.4 ? 'stuck' : 'dead';
        markDirty(t);
        logTo(g, 'bad', `${def.fr} : panne${st.broken === 'stuck' ? ' (bloqué en chauffe !)' : ''} — ${t.name}`, t, env.now);
      }
    }
    if (def.kind === 'heater') {
      if (st.broken === 'stuck') st.duty = 1;
      else if (!running) st.duty = 0;
      else if (w.temp < (st.setpoint ?? 25) - 0.3) st.duty = 1;
      else if (w.temp > (st.setpoint ?? 25) + 0.15) st.duty = 0;
      const submerged = e.item.y + def.h * 0.3 < wh;
      if (st.duty && submerged) { heatW += (def.heat ?? 0) * (1 - 0.12 * st.wear); powerW += def.watts; }
      else if (st.duty && !submerged && env.online) { /* chauffage hors d'eau : coupé */ }
    } else if (def.kind === 'chiller') {
      if (!running) st.duty = 0;
      else if (w.temp > (st.setpoint ?? 26) + 0.3) st.duty = 1;
      else if (w.temp < (st.setpoint ?? 26) - 0.15) st.duty = 0;
      if (st.duty) { heatW -= (def.heat ?? 0) * (1 - 0.1 * st.wear); powerW += def.watts; }
    } else if (def.kind === 'pump') {
      if (running) { const p = st.power ?? 1; heatW += def.watts * 0.85 * p; powerW += def.watts * p; }
    } else if (def.kind === 'filter') {
      if (running && wh > 20) {
        const q = (def.flow ?? 0) * (1 - 0.65 * st.clog) * (1 - 0.15 * st.wear);
        filterFlow += q; filters.push({ flow: q, st, def }); heatW += def.watts * 0.8; powerW += def.watts;
      }
    } else if (def.kind === 'light') {
      const lvl = lampLevel(st.on_h ?? 8, st.off_h ?? 20, env.hour, def.smart ? st.ramp ?? 1.5 : 0.66) * (st.power ?? 1);
      if (running && lvl > 0.02) { heatW += def.watts * 0.22 * lvl; powerW += def.watts * lvl; }
    } else if (def.kind === 'air') {
      if (running) { heatW += def.watts * 0.5; powerW += def.watts; }
    } else if (def.kind === 'skimmer') {
      if (running && wh > 20) { skim += (def.skim ?? 1000) * (1 - 0.5 * st.clog) * (1 - 0.2 * st.wear); powerW += def.watts; heatW += def.watts * 0.5; }
    } else if (def.kind === 'uv') {
      if (running) { uvFlow += (def.flow ?? 0) * (1 - 0.5 * st.wear); powerW += def.watts; heatW += 4; }
    } else if (def.kind === 'ato') {
      if (running) { powerW += def.watts; atoWanted = true; }
    } else if (def.kind === 'co2') {
      const on = running && st.broken !== 'stuck' ? lampLevel(st.on_h ?? 7.5, st.off_h ?? 18.5, env.hour) > 0.9 : false;
      if (on && (st.stock ?? 0) > 0) { const mg = (st.power ?? 0.4) * 8000 * hp; co2mg += mg; st.stock = Math.max(0, (st.stock ?? 0) - mg / 1000); powerW += def.watts; }
    } else if (def.kind === 'probe') { if (running) powerW += def.watts; }
    else if (def.kind === 'feeder') {
      if (running) powerW += def.watts;
      if (running && (st.stock ?? 0) > 0 && !env.online) autoFeedAbstract(g, t, e.item.uid, env);
      else if (running && (st.stock ?? 0) > 0) autoFeedOnline(g, t, e.item.x, e.item.uid, env);
    }
  }
  // clair-obscur des filtres : la qualité de l'eau dépend des filtres actifs
  // ───────── Thermique & évaporation
  const wallA = D.wallArea;
  const U = 4.5 * wallA + 8 * D.area;
  const evap = 0.11 * D.area * (1 + 1.3 * agit) * Math.pow(Math.max(5, w.temp) / 25, 2) * (w.L > 1 ? 1 : 0);
  const Q = heatW - U * (w.temp - env.room) - evap * 675;
  const dTemp = (Q * 3600 * hp) / (V * 4186 * 1.05);
  w.temp = clamp(w.temp + dTemp, 2, 42);
  powerW += 0;
  g.ledger.power += powerW * dt / 3600 / 1000 * ELEC_PRICE; g.money -= powerW * dt / 3600 / 1000 * ELEC_PRICE;
  // évaporation : le volume diminue, les concentrations augmentent
  if (w.L > 5) {
    const e = Math.min(w.L * 0.5, evap * hp);
    const f = V / Math.max(1, V - e);
    w.L -= e;
    w.sal *= f; w.alk *= f; w.ca *= f; w.mg *= f; w.no3 *= f; w.po4 *= f; w.tannin *= f; w.tan *= f; w.no2 *= f; // solutés non volatils conservés
  }
  if (t.leak && w.L > D.cap * LEAK_STOP_LEVEL) { const lost = Math.min(w.L * 0.2, V * t.leak * hp); w.L -= lost; }   // l'eau perdue emporte ses solutés : les concentrations ne changent pas
  else if (!t.leak && FEATURES.leaks && t.filled && Math.random() < 1 - Math.exp(-dt / 3600 * LEAK_PER_REAL_HOUR)) {
    t.leak = LEAK_MIN + Math.random() * (LEAK_MAX - LEAK_MIN);
    logTo(g, 'bad', `Fuite au niveau d'un joint de ${t.name} : le niveau baisse. Une flaque se forme sous le meuble. Réparez le joint au silicone (Entretien).`, t, env.now);
  }
  if (atoWanted) {
    for (const e of D.eq) if (e.def.kind === 'ato' && e.st.on && e.st.broken !== 'dead' && !blackout && (e.st.stock ?? 0) > 0) {
      const deficit = D.cap * 0.985 - w.L;
      if (deficit > 0.3) {
        const add = Math.min(deficit, e.st.stock!, 12);
        const f = (w.L + D.sump) / (w.L + D.sump + add);
        w.L += add; e.st.stock! -= add;
        for (const k of ['sal', 'alk', 'ca', 'mg', 'no3', 'po4', 'tannin', 'no2', 'tan'] as const) w[k] *= f;
        if (!hasRO && t.waterType === 'fresh') { w.alk += TAP.alk * (1 - f); w.ca += TAP.ca * (1 - f); w.mg += TAP.mg * (1 - f); w.no3 += TAP.no3 * (1 - f); w.po4 += TAP.po4 * (1 - f); }
      }
    }
  }
  // Alerte de réserve d'osmolateur (une fois par palier, pas de répétition) : presque vide à 25 % de la réserve, vide à 0. Paliers = paramètre de conception.
  for (const e of D.eq) if (e.def.kind === 'ato' && e.st.on && env.online) {
    const cap = e.def.cap ?? 20, s = e.st.stock ?? 0, lvl = e.st.lowAlert ?? 0;
    if (s > cap * 0.5) { if (lvl) e.st.lowAlert = 0; }
    else if (s <= 0.3 && lvl < 2) { e.st.lowAlert = 2; logTo(g, 'bad', `La réserve de l’osmolateur de ${t.name} est vide : l’eau qui s’évapore n’est plus remplacée, la salinité va monter. Remplissez-la.`, t, env.now); }
    else if (s <= cap * 0.25 && s > 0.3 && lvl < 1) { e.st.lowAlert = 1; logTo(g, 'warn', `La réserve de l’osmolateur de ${t.name} est presque vide (${s.toFixed(1)} L). Pensez à la remplir.`, t, env.now); }
  }
  if (w.L < D.cap * 0.72 && env.online && Math.random() < 0.002) logTo(g, 'warn', `Niveau d’eau bas dans ${t.name} : complétez ou installez un osmolateur.`, t, env.now);

  // ───────── Échanges gazeux
  const kla = (0.12 + 1.1 * agit) / Math.max(0.2, wh / 100);
  const gx = 1 - Math.exp(-kla * hp);
  const osat = o2sat(w.temp, w.sal);
  w.o2 += (osat - w.o2) * gx;
  const fr = t.waterType === 'fresh';
  w.co2 += (co2eq(w.temp) * (fr ? 3.2 : 1.3) - w.co2) * gx * 0.9;
  // eau salée : pas de source biologique supplémentaire — l'équilibre avec l'air intérieur (×1,3) et la respiration suffisent (audit §13)
  w.co2 += (fr ? 1 : 0) * (60 + 18 * D.bioSA) * hp / V;
  w.co2 += co2mg / V;
  w.chlorine *= Math.exp(-0.35 * (1 + agit) * hp);

  // ───────── Chimie des matériaux
  const phNow = w.ph;
  if (D.dissolveKg > 0 || (t.substrate && substrateById(t.substrate.def).dissolve > 0)) {
    let rate = D.dissolveKg;
    if (t.substrate) { const sd = substrateById(t.substrate.def); rate += sd.dissolve * t.substrate.liters * 0.12; }
    const solub = clamp((8.25 - phNow) / 1.1, 0, 1.6) * (1 + w.co2 / 14);
    const mgCaCO3 = rate * solub * hb * 0.12 * (w.alk > 18 ? 0.2 : 1);
    const dx = caco3Exchange(mgCaCO3 / V); w.ca += dx.dCa; w.alk += dx.dAlk;
  }
  if (D.soilL > 0 && t.substrate) {
    t.substrate.age += hb;
    const cap = Math.exp(-t.substrate.age / 6000);
    const dAlk = 0.006 * D.soilL * cap / (V / 100) * (w.alk / (w.alk + 1)) * hb;
    w.alk = Math.max(0.1, w.alk - dAlk);
    w.ca = Math.max(0, w.ca - dAlk * 3.2); w.mg = Math.max(0, w.mg - dAlk * 0.6);
    const sd = substrateById(t.substrate.def);
    const nh = sd.nh4 * D.soilL * 0.025 * Math.exp(-t.substrate.age / 120) * hb;
    w.tan += nh / V; w.po4 += sd.po4 * D.soilL * 0.01 * Math.exp(-t.substrate.age / 400) * hb / V * 3;
  }
  if (D.woodTannin > 0) {
    w.tannin += D.woodTannin * 0.04 * hb / (V / 100) * 0.1;
    for (const it of t.items) if (it.kind === 'wood') it.bio = Math.max(0, (it.bio ?? 1) - 0.00025 * hb);
  }
  w.tannin *= Math.exp(-0.004 * hb);
  w.tannin = Math.min(w.tannin, 8); // saturation : eau noire, pas de valeur infinie

  // ───────── Détritus, filtres mécaniques, écumeur
  const stag = D.flow.stagnant;
  const settle = 1 - Math.exp(-(0.04 + 0.5 * stag * stag) * hp * 3);
  const sett = b.detW * settle; b.detW -= sett; b.detS += sett;
  if (filterFlow > 0 && b.detW > 0) {
    const cap = 1 - Math.exp(-(filterFlow / V) * 0.35 * hp);
    const caught = b.detW * cap; b.detW -= caught;
    for (const f of filters) {
      const share = caught * f.flow / Math.max(1, filterFlow);
      f.st.clog = clamp(f.st.clog + share / ((f.def.media?.L ?? 2) * 120 + 1500), 0, 1);
      b.detS += 0; // les débris retenus se décomposent dans le filtre : 40 % retournent vers le pool "fond"
      b.detS += share * 0.4;
    }
  }
  if (skim > 0 && b.detW > 0) b.detW -= b.detW * (1 - Math.exp(-(skim / V) * 0.28 * hp));
  if (skim > 0) { const sf = 1 - Math.exp(-(skim / V) * 0.04 * hp); w.tan -= w.tan * sf * 0.35; w.po4 -= w.po4 * sf * 0.25; }

  // ───────── Bactéries & cycle de l'azote
  const SA = D.staticSA + (filterFlow > 0 ? D.filterSA : D.filterSA * 0.15);
  const K = SA * 20 + D.liveRock * 20 * 0.9;
  const fT = tempFactor(w.temp), fPH = phFactor(w.ph), fO = w.o2 / (w.o2 + 1.2);
  const fS = clamp(1 - Math.abs(w.sal - 17) * 0 , 0, 1);
  let chlK = Math.exp(-1.6 * w.chlorine * hb); let medK = 1; { const m = medsOf(b); let imp = 0; for (const k in m) imp += m[k] * (MEDS[k]?.gene_filtre ?? 1); if (imp > 0.05) medK = Math.exp(-0.06 * imp * hb); }
  b.aob *= chlK * medK; b.nob *= chlK * medK;
  const stepBact = (B: number, S: number, growth: number, Ks: number) => {
    const mu = growth * fT * fPH * fO * fS * S / (S + 0.35);
    let nb = B + B * mu * (1 - B / Math.max(K, 1)) * hb;
    if (S < 0.03) nb -= nb * 0.004 * hb;
    if (nb > K) nb = Math.max(K, nb - (nb - K) * (1 - Math.exp(-0.25 * hb)));
    return Math.max(0, nb);
  };
  b.aob = stepBact(b.aob, w.tan, 0.075 * ACCEL.bact, 0.3);
  b.nob = stepBact(b.nob, w.no2, 0.06 * ACCEL.bact, 0.3);
  // oxydation
  const capAct = fT * fPH * fO;
  const convA = Math.min(w.tan * V * 0.98, b.aob * capAct * (w.tan / (w.tan + 0.25)) * hb);
  w.tan -= convA / V; w.no2 += convA / V; w.alk = Math.max(0, w.alk - 0.4 * convA / V); w.o2 -= 3.43 * convA / V; w.co2 += 0.05 * convA / V;
  const convN = Math.min(w.no2 * V * 0.98, b.nob * capAct * (w.no2 / (w.no2 + 0.25)) * hb);
  w.no2 -= convN / V; w.no3 += convN / V; w.o2 -= 1.14 * convN / V;
  // dénitrification (zones anoxiques, roche vivante)
  if (D.denitPot > 0 && w.no3 > 0.05) {
    const dn = Math.min(w.no3 * V * 0.5, w.no3 * V * 0.0011 * D.denitPot * fT * hb);
    w.no3 -= dn / V; w.alk += 0.2 * dn / V;
  }
  // décomposition
  const kd = 0.012 * q10(w.temp) * (0.35 + 0.65 * fO);
  const decW = b.detW * (1 - Math.exp(-kd * 1.4 * hb)), decS = b.detS * (1 - Math.exp(-kd * 0.55 * hb * (1 - 0.5 * stag)));
  b.detW -= decW; b.detS -= decS;
  const dec = decW + decS;
  w.tan += dec * 0.07 / V; w.po4 += dec * 0.012 * 3.07 / V; w.o2 -= dec * 0.9 / V; w.co2 += dec * 1.1 / V;
  // nourriture non mangée (version en ligne)
  for (let i = t.food.length - 1; i >= 0; i--) {
    const f = t.food[i]; f.age += dt;
    if (f.landed && f.age > 120) { b.detS += f.mass * 0.75; b.detW += f.mass * 0.25; t.food.splice(i, 1); }
  }
  if (!env.online && t.food.length) { for (const f of t.food) { b.detS += f.mass; } t.food.length = 0; }

  // ───────── Plantes
  let pO2 = 0, pCO2 = 0, uN = 0, uP = 0, plantMassMg = 0;
  const lightOn = Lamps.some((l) => l.level > 0.05);
  const kd2 = 0.013 * (1 + 2.2 * b.algaeW + 1.2 * w.tannin) * (1 + 0.5 * b.algaeG);
  for (const it of D.plantItems) {
    const p = plantById(it.def);
    let bio = it.bio ?? 0.3;
    const depth = Math.max(0, wh - (it.y + p.maxH * bio * 0.6));
    const par = parSurface(Lamps, it.x) * Math.exp(-kd2 * depth) * (1 - 0.45 * b.algaeG);
    const fL = fPhoto(par, p.light) * 1.9, fC = (1 - 0.8 * p.co2) + 0.8 * p.co2 * (w.co2 / (w.co2 + 9));
    const nav = w.tan + w.no3, fN = nav / (nav + 0.18 + 0.8 * p.feed * 0.6), fP = w.po4 / (w.po4 + 0.02 + 0.06 * p.feed);
    const fTp = w.temp < p.temp[0] || w.temp > p.temp[1] ? 0.35 : 1;
    const water = wh > 8 && w.L > 20 && (t.waterType === p.water);
    const mass = bio * p.maxH * 150;
    plantMassMg += mass;
    if (!water) { if (t.waterType !== p.water) bio = Math.max(0.05, bio - 0.01 * hb); it.bio = bio; continue; }
    const lim = Math.min(fN, fP);
    const gro = 0.0042 * p.growth * Math.min(1, fL) * fC * lim * fTp * Math.max(0, 1 - bio / 1.15) * hb;
    const melt = (fL < 0.12 || lim < 0.06 ? 0.0014 : 0) * hb + (fTp < 1 ? 0.0008 * hb : 0);
    const nb = clamp(bio + gro - melt, 0.04, 1.2); it.bio = nb;
    const gain = Math.max(0, nb - bio) * p.maxH * 150;
    uN += gain * 0.04; uP += gain * 0.005 * 3.07;
    const ph = 0.0016 * mass * Math.min(1, fL) * fC * hp;
    pO2 += ph - 0.0004 * mass * hp * (lightOn ? 0.3 : 1); pCO2 += ph * 1.375 - 0.0004 * mass * hp * 1.24 * (lightOn ? 0.3 : 1);
  }
  w.o2 += pO2 / V; w.co2 = Math.max(0.05, w.co2 - pCO2 / V);
  const fromTan = Math.min(w.tan * V * 0.7, uN);
  w.tan -= fromTan / V; w.no3 = Math.max(0, w.no3 - (uN - fromTan) / V);
  w.po4 = Math.max(0, w.po4 - uP / V);
  if (w.po4 < 0) w.po4 = 0;
  // ───────── Coraux (eau de mer)
  if (t.corals?.length) {
    const r = stepCorals(t, { ...coralEnvFor(t, env.hour), hb });
    for (const c of r.died) logTo(g, 'bad', `Un corail est mort dans ${t.name} (squelette nu) : ${coralById(c.def).fr}.`, t, env.now);
  }
  // ───────── Algues
  const parMean = Lamps.reduce((s, l) => s + l.par * l.level * (l.half * 2), 0) / Math.max(40, D.innerL);
  const nut = clamp(Math.min(w.no3 / (w.no3 + 0.7), w.po4 / (w.po4 + 0.1)) * 1.1, 0, 1);
  let graze = 0;
  for (const f of t.fish) if (f.state !== 'dead') { const s = speciesById(f.sp); graze += s.graze * (f.len / 10); }
  graze += 0.5 * (b.snails ?? 0);   // escargots de plantes : broutage = 0,5 × population (paramètre de conception ; le meilleur brouteur du catalogue vaut ≈ 0,6)
  const gG = (0.0045 * Math.pow(parMean / 70, 1.2) * nut * (1 - b.algaeG) - 0.0036 * graze * b.algaeG) * hb;
  // L'azote des algues est un stock (algaeG × ALGAE_N_PER_M2 × surface) : la croissance le prélève (TAN d'abord, puis NO3),
  // le broutage et la mort le rendent sous forme de TAN, le nettoyage le transforme en détritus. Rien n'est créé ni perdu.
  const algPool = ALGAE_N_PER_M2 * (D.wallArea + D.area);
  const g0 = b.algaeG;
  let g1 = clamp(g0 + gG, 0, 1);
  if (g1 > g0) {
    const need = (g1 - g0) * algPool, availN = (w.tan + w.no3) * V * 0.8;
    const take = Math.min(need, availN);
    g1 = g0 + (algPool > 0 ? take / algPool : 0);
    const fromTan = Math.min(take, w.tan * V); w.tan -= fromTan / V; w.no3 = Math.max(0, w.no3 - (take - fromTan) / V);
    w.po4 = Math.max(0, w.po4 - take / 7 * 3.07 / V);
  } else if (g1 < g0) {
    const rel = (g0 - g1) * algPool; w.tan += rel / V; w.po4 += rel / 7 * 3.07 / V;
  }
  b.algaeG = g1;
  // Diatomées (dépôt brun des bacs jeunes) — référentiel des incidents §02/§05 : phénomène NATUREL du démarrage, jamais obligatoire.
  // Toutes ces valeurs sont des PARAMÈTRES DE CONCEPTION (aucune donnée sourcée) : croissance 0,004 selon la lumière et les nutriments,
  // « jeunesse » du bac exp(−âge/720 h de biologie) (≈ 30 jours de bac), perte 0,0015 par heure + broutage, stock d'azote = 25 % de celui des algues vertes.
  b.ageH = (b.ageH ?? 0) + hb;
  { const youth = Math.exp(-b.ageH / 720); const d0 = b.diatom ?? 0;
    const gD = (0.004 * Math.pow(parMean / 70, 1.2) * nut * youth * (1 - d0) - (0.0015 + 0.0036 * graze) * d0) * hb;
    const dPool = 0.25 * algPool; let d1 = clamp(d0 + gD, 0, 1);
    if (d1 > d0) { const need = (d1 - d0) * dPool, availN = (w.tan + w.no3) * V * 0.8, take = Math.min(need, availN); d1 = d0 + (dPool > 0 ? take / dPool : 0); const fromTan = Math.min(take, w.tan * V); w.tan -= fromTan / V; w.no3 = Math.max(0, w.no3 - (take - fromTan) / V); }
    else if (d1 < d0) { w.tan += (d0 - d1) * dPool / V; }
    b.diatom = d1; }
  const uvK = uvFlow / V * 0.5;
  const gW = (0.012 * (parMean / 70) * nut * nut * (1 - b.algaeW) - (uvK * 0.6 + 0.0004 + (filterFlow / V) * 0.0007) * b.algaeW) * hb;
  b.algaeW = clamp(b.algaeW + gW, 0, 1);
  w.o2 -= b.algaeW * 0.02 * hp * (lightOn ? 0 : 1); // respiration nocturne des algues en suspension

  // Cyanobactéries (référentiel §05 : tapis visqueux) — PARAMÈTRES DE CONCEPTION, aucune donnée sourcée. Elles ne naissent pas de rien : il leur faut de la lumière,
  // des détritus accumulés au sol (leur réserve d'azote vient de ce détritus) et des zones d'eau peu brassée. Un bac propre et bien brassé n'en développe pas.
  //   croissance 0,003 × lumière × détritus (détritus de sol par litre au-dessus de 1,5, saturé à 5,5) × (0,3 + 0,7 × part d'eau stagnante) × (1 − pop) ; pertes 0,0012 par heure de biologie ;
  //   stock d'azote = 20 % de celui des algues vertes, prélevé sur le détritus du sol (7 % d'azote) et rendu en détritus à la disparition.
  { const c0 = b.cyano ?? 0, detL = b.detS / Math.max(1, V), detF = clamp((detL - 1.5) / 4, 0, 1), stagF = 0.3 + 0.7 * clamp(D.flow.stagnant, 0, 1);
    const lightF = Math.pow(parMean / 70, 1.2);
    let c1 = clamp(c0 + (0.003 * lightF * detF * stagF * (1 - c0) - 0.0012 * c0) * hb, 0, 1);
    const cPool = 0.2 * algPool, detNeed = ((c1 - c0) * cPool) / 0.07;
    if (c1 > c0) { const take = Math.min(detNeed, b.detS); c1 = c0 + (cPool > 0 ? take * 0.07 / cPool : 0); b.detS -= take; }
    else if (c1 < c0) { b.detS += (c0 - c1) * cPool / 0.07; }
    b.cyano = c1 < c0 && c1 < 0.002 ? 0 : c1;   // l'extinction ne remet à zéro qu'une population qui décline (sinon la croissance par petits pas serait effacée)
    if (c0 < 0.05 && c1 >= 0.05) logTo(g, 'info', `Un voile visqueux se forme sur le sol de ${t.name}. Observez-le : il se développe là où les déchets s'accumulent et où l'eau circule peu.`, t, env.now); }
  // Escargots de plantes (eau douce, §11) — PARAMÈTRES DE CONCEPTION : croissance 0,004 × nourriture × (1 − pop), mortalité 0,0008 par heure de biologie ;
  // nourriture = 0,25 + détritus au sol par litre / 12 (plafonné à 1) : ils persistent à bas bruit dans un bac propre, pullulent dans un bac sale.
  // Ils broutent les algues (voir graze). Leurs propres déchets ne sont pas modélisés (évite une boucle d'emballement ; à reconsidérer).
  if (t.waterType === 'fresh' && (b.snails ?? 0) > 0) {
    const s0 = b.snails ?? 0, food = clamp(0.25 + b.detS / Math.max(1, V) / 12, 0, 1);
    const s1 = clamp(s0 + (0.004 * food * (1 - s0) - 0.0008) * s0 * hb, 0, 1);
    b.snails = s1 < 0.002 ? 0 : s1;
    if (s0 < 0.05 && s1 >= 0.05) logTo(g, 'info', `De petits escargots se promènent sur les vitres de ${t.name}. Ils mangent des algues et des restes ; leur nombre suit ce que le bac leur laisse à manger.`, t, env.now);
  }
  // Vers plats (mer, §11) — PARAMÈTRES DE CONCEPTION : croissance 0,005 × nutriments × (1 − pop) − mortalité 0,0015, par heure de biologie, proportionnelle à la population ;
  // gêne des coraux au-delà de 30 % (−0,0003 de tissu par heure à 100 %).
  if (t.waterType === 'salt' && (b.flat ?? 0) > 0) {
    const f0 = b.flat ?? 0, f1 = clamp(f0 + (0.005 * nut * (1 - f0) - 0.0015) * f0 * hb, 0, 1);
    b.flat = f1 < 0.002 ? 0 : f1;
    if (f0 < 0.05 && f1 >= 0.05) logTo(g, 'info', `De minuscules vers plats rougeâtres apparaissent sur la roche de ${t.name}. Observez si leur nombre augmente et si les coraux en souffrent.`, t, env.now);
    if (f1 > 0.3) for (const c of t.corals ?? []) if (!c.dead) c.health = clamp(c.health - 0.0003 * (f1 - 0.3) / 0.7 * hb, 0, 1);
  }
  // Aiptasia (passager clandestin marin, référentiel §11) : population logistique limitée par les nutriments ; elle s'éteint seule si l'eau est pauvre.
  // PARAMÈTRES DE CONCEPTION (aucune donnée sourcée) : croissance 0,0035 × nutriments × (1 − pop), mortalité 0,0012 par heure de biologie ; gêne des coraux
  // au-delà de 30 % de population (−0,0004 de tissu vivant par heure à 100 %).
  if (t.waterType === 'salt' && (b.aiptasia ?? 0) > 0) {
    const a0 = b.aiptasia ?? 0; const a1 = clamp(a0 + (0.0035 * nut * (1 - a0) - 0.0012) * a0 * hb, 0, 1);
    b.aiptasia = a1 < 0.002 ? 0 : a1;
    if (a0 < 0.05 && a1 >= 0.05) logTo(g, 'info', `Vous remarquez de petites anémones translucides qui poussent sur la roche de ${t.name}. Rien d’urgent : observez si elles se multiplient.`, t, env.now);
    if (a1 > 0.3) for (const c of t.corals ?? []) if (!c.dead) c.health = clamp(c.health - 0.0004 * (a1 - 0.3) / 0.7 * hb, 0, 1);
  }
  // ───────── Médicaments, pathogènes
  { const m = (b.meds = medsOf(b)); for (const k in m) m[k] = Math.max(0, m[k] - MED_DECAY_PER_H * hb); syncMeds(b); }
  // Disparition de l'agent : 0,012 par heure de biologie + UV, et 0,05 de plus sans aucun poisson vivant (l'agent n'a plus d'hôte) — paramètres de conception
  b.pathogens = Math.max(0, b.pathogens - (0.012 + uvK * 0.6) * hm);
  const nonFree = !t.fish.some((f) => f.state !== 'dead');
  if (nonFree) b.pathogens = Math.max(0, b.pathogens - 0.05 * hm);

  // ───────── Poissons
  const pv = prevMap.get(t) ?? { T: w.temp, ph: w.ph, sal: w.sal, dT: 0, dpH: 0, dSal: 0 };
  const hrs = Math.max(0.0001, hp);
  const aliveFish = t.fish.filter((f) => f.state !== 'dead');
  const loadG = aliveFish.reduce((s, f) => s + fishMass(f), 0);
  pv.dT += ((w.temp - pv.T) / hrs - pv.dT) * Math.min(1, hp * 1.3); pv.dpH += ((w.ph - pv.ph) / hrs - pv.dpH) * Math.min(1, hp * 1.3); pv.dSal += ((w.sal - pv.sal) / hrs - pv.dSal) * Math.min(1, hp * 1.3);
  pv.T = w.temp; pv.ph = w.ph; pv.sal = w.sal; prevMap.set(t, pv);
  const C: ChemSnap = {
    T: w.temp, ph: w.ph, gh: ghOf(w), sal: w.sal, o2: w.o2, co2: w.co2, nh3: nh3ppm(w.tan, w.temp, w.ph), no2N: w.no2, no3ppm: no3ppm(w.no3), chlorine: w.chlorine,
    dT: pv.dT, dpH: pv.dpH, dSal: pv.dSal, V, loadG, med: b.med, medKind: b.medKind, meds: medsOf(b), cover: D.cover, lit: ambientLit(t, env.hour), litNoon: lightLevel(t, 13),
  };
  const R = stepFishLife(g, t, dt, hm, hb, hp, C, env.online);
  if (R.shellSwaps.length && env.online) logTo(g, 'info', R.shellSwaps.length > 1 ? `Des bernards-l’ermites changent de coquille dans ${t.name}.` : `Un bernard-l’ermite change de coquille dans ${t.name}.`, t, env.now);
  w.tan += R.tanN / V; w.po4 += R.po4 / V; b.detW += R.detW; w.o2 -= R.o2 / V; w.co2 += R.co2 / V;
  for (const f of R.deaths) {
    t.stats.deaths++;
    logTo(g, 'bad', `${speciesById(f.sp).fr} mort${f.sex === 'f' ? 'e' : ''} dans ${t.name} : ${f.cause}.`, t, env.now);
    const s = speciesById(f.sp); (g as Game & { _deaths?: number })._deaths = ((g as Game & { _deaths?: number })._deaths ?? 0) + 1; void s;
  }
  if (FEATURES.jumps && !t.fish.every((f) => (speciesById(f.sp).jump ?? 0) <= 0 || f.state === 'dead')) {
    for (const f of rollJumps(t, hb)) { t.stats.deaths++; logTo(g, 'bad', `${speciesById(f.sp).fr} introuvable dans ${t.name} : il a sauté hors du bac${hasLid(t) ? ' malgré le couvercle' : ' (aucun couvercle)'}. On le retrouve derrière le meuble.`, t, env.now); }
  }
  for (const sp of R.spawns) logTo(g, 'good', `${speciesById(sp.sp).fr} : ponte de ${sp.n} œufs dans ${t.name}.`, t, env.now);
  for (const f of R.births) t.fish.push(f);
  if (R.births.length) { t.stats.births += R.births.length; logTo(g, 'good', `${R.births.length} alevin${R.births.length > 1 ? 's' : ''} de ${speciesById(R.births[0].sp).fr} dans ${t.name} !`, t, env.now); }
  t.fish = t.fish.filter((f) => !(f.state === 'dead' && f.health === -999));
  if (!env.online) {
    t.fish = t.fish.filter((f) => !(f.state === 'dead' && (f.deadH ?? 0) > 36));
  }
  t.stats.maxPop = Math.max(t.stats.maxPop, aliveFish.length);

  // ───────── Limites
  w.tan = Math.max(0, w.tan); w.no2 = Math.max(0, w.no2); w.no3 = Math.max(0, w.no3); w.o2 = clamp(w.o2, 0, 20); w.co2 = clamp(w.co2, 0.05, 250);
  w.alk = clamp(w.alk, 0, 40); w.ca = Math.max(0, w.ca); w.mg = Math.max(0, w.mg); w.po4 = Math.max(0, w.po4); w.sal = Math.max(0, w.sal);
  b.detS = Math.max(0, b.detS); b.detW = Math.max(0, b.detW);
  w.ph = calcPH(w);
  if (!t.stats.cycled && b.aob > K * 0.3 && b.nob > K * 0.3 && w.tan < 0.1 && w.no2 < 0.1 && w.no3 > 0.2) {
    t.stats.cycled = true; logTo(g, 'good', `${t.name} : le cycle de l’azote est établi — les bactéries nitrifiantes sont installées.`, t, env.now);
  }
  // historique
  const last = t.history[t.history.length - 1];
  if (!last || env.now - last.t >= 600_000) {
    t.history.push({ t: env.now, temp: w.temp, ph: w.ph, tan: w.tan, no2: w.no2, no3: w.no3, o2: w.o2, po4: w.po4, kh: w.alk, sal: w.sal });
    if (t.history.length > 300) t.history.shift();
  }
  void no2ppm; void rr; void hardById; void gutCap;
}

// ───────── Distributeur automatique
function dueNow(st: { times?: number[]; lastDrop?: number }, hour: number): boolean {
  if (!st.times) return false;
  for (const tm of st.times) {
    const dh = hour - tm;
    if (dh >= 0 && dh < 0.25 && Math.floor(tm * 4) !== st.lastDrop) { st.lastDrop = Math.floor(tm * 4); return true; }
  }
  return false;
}
function portion(g: Game, st: NonNullable<Tank['items'][0]['eq']>) {
  const fd = foodById(st.food ?? 'flakes');
  const grams = Math.min(st.stock ?? 0, (st.dose ?? 1) * 0.15 * (fd.mass < 5 ? 1 : 3), g.inv[fd.id] ?? 0);
  return { fd, grams };
}
export function autoFeedOnline(g: Game, t: Tank, x: number, uidv: string, env: Env) {
  const it = t.items.find((i) => i.uid === uidv); if (!it?.eq) return;
  if (!dueNow(it.eq, env.hour)) return;
  const { fd, grams } = portion(g, it.eq); if (grams <= 0) return;
  it.eq.stock! -= grams; g.inv[fd.id] -= grams;
  const n = Math.max(2, Math.round(grams * 1000 / fd.mass));
  const wh = waterHeight(t);
  for (let i = 0; i < Math.min(n, 60); i++) {
    t.food.push({ id: Math.floor(Math.random() * 1e9), kind: fd.id, x: x + rr(-6, 6), y: wh - 0.5, z: Math.random(), vy: -fd.sink, mass: fd.mass * Math.max(1, n / 60), age: 0, landed: false });
  }
  logTo(g, 'info', `Distributeur : ${grams.toFixed(2)} g de ${fd.fr.toLowerCase()} dans ${t.name}.`, t, env.now);
}
export function autoFeedAbstract(g: Game, t: Tank, uidv: string, env: Env) {
  const it = t.items.find((i) => i.uid === uidv); if (!it?.eq) return;
  if (!dueNow(it.eq, env.hour)) return;
  const { fd, grams } = portion(g, it.eq); if (grams <= 0) return;
  it.eq.stock! -= grams; g.inv[fd.id] -= grams;
  feedAbstract(t, fd.id, grams * 1000);
}
/** Alimentation sans particules : répartition par appétit parmi les poissons qui acceptent l'aliment. */
export function feedAbstract(t: Tank, foodId: string, mg: number) {
  const fd = foodById(foodId);
  const eaters = t.fish.filter((f) => f.state !== 'dead' && speciesById(f.sp).eats.includes(fd.kind as never));
  let left = mg;
  for (let pass = 0; pass < 3 && left > 0.1; pass++) {
    const hungry = eaters.filter((f) => f.gut < gutCap(f) * 1.0);
    if (!hungry.length) break;
    // parts proportionnelles à l'appétit (capacité digestive × gloutonnerie) : un gros poisson mange plus qu'un petit, sinon il est affamé par un banc de petits
    const wSum = hungry.reduce((m, f) => m + gutCap(f) * f.traits.app, 0) || 1;
    const pool = left;
    for (const f of hungry) { const take = Math.min(pool * (gutCap(f) * f.traits.app) / wSum, gutCap(f) * 1.1 - f.gut); f.gut += take * fd.nut; left -= take; }
  }
  if (left > 0) { t.bio.detS += left * 0.75; t.bio.detW += left * 0.25; }
}

/** Capacité bactérienne théorique (mg N/h) d'un bac, avec ses filtres actuels. */
export function bacteriaCapacity(t: Tank): number {
  const D = derive(t);
  const running = (t.outage ?? 0) <= 0 && D.eq.some((e) => e.def.kind === 'filter' && e.st.on && e.st.broken !== 'dead');
  const SA = D.staticSA + (running ? D.filterSA : D.filterSA * 0.15);
  return SA * 20 + D.liveRock * 20 * 0.9;
}
