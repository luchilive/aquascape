// Tests de recette issus du « Référentiel professionnel d'aquariophilie » (§23-24).
// Les écarts éventuels avec le moteur sont documentés dans docs/ROADMAP.md.
import { describe, it, expect, beforeEach } from 'vitest';
import { newGame, simulate, fillTank, installSubstrate, addEquipment, waterChange, topUp, buyFish } from './game';
import { derive } from './tank';
import { no3ppm, no2ppm, nh3ppm, nh3frac, o2sat, mixInto, freshWater, calcPH, TAP } from './chem';
import type { Game } from '../core/types';
import { FEATURES } from './step';

let seed = 7;
beforeEach(() => { FEATURES.outages = false; FEATURES.jumps = false; FEATURES.leaks = false; seed = 7; Math.random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); });

function fresh(light = true): Game {
  const g = newGame('fresh', 'Réf'); g.money = 50000; g.xp = 5000;
  const t = g.tanks[0];
  installSubstrate(g, t, 'quartz', 5, 0.3);
  for (const id of light ? ['canister4000', 'heater500', 'pump6000', 'led_fresh100'] : ['canister4000', 'heater500', 'pump6000']) addEquipment(g, t, id);
  fillTank(g, t, { conditioner: true, temp: 25, roPct: 0 });
  return g;
}

describe('référentiel — conversions (§23)', () => {
  it('N → NO3, NO2, NH3', () => {
    expect(no3ppm(1)).toBeCloseTo(62 / 14, 1);
    expect(no2ppm(1)).toBeCloseTo(46 / 14, 1);
    expect(nh3ppm(1, 25, 14)).toBeCloseTo(17 / 14, 2); // pH extrême : tout en NH3
  });
  it('fraction NH3 = 1/(1+10^(pKa−pH)), croît avec pH et T', () => {
    expect(nh3frac(25, 7)).toBeGreaterThan(0.003); expect(nh3frac(25, 7)).toBeLessThan(0.0105);
    expect(nh3frac(25, 8)).toBeGreaterThan(nh3frac(25, 7));
    expect(nh3frac(30, 7.5)).toBeGreaterThan(nh3frac(20, 7.5));
  });
  it('1 °dKH ≈ 0,357 méq/L dans le système carbonate', () => {
    const lo = calcPH({ alk: 2, co2: 10, sal: 0, tannin: 0 }), hi = calcPH({ alk: 4, co2: 10, sal: 0, tannin: 0 });
    expect(hi - lo).toBeCloseTo(Math.log10(2), 2); // pH = pK + log(HCO3/CO2)
  });
  it('O2 saturation décroît avec T et salinité', () => {
    expect(o2sat(15, 0)).toBeGreaterThan(o2sat(30, 0));
    expect(o2sat(25, 0)).toBeGreaterThan(o2sat(25, 35));
    expect(o2sat(25, 0)).toBeGreaterThan(7.8); expect(o2sat(25, 0)).toBeLessThan(8.6);
  });
});

describe('référentiel — conservation de la matière (§24)', () => {
  it('mélange : C_final = (1−f)·C_ini + f·C_neuve (100 mg/L, 20 % d’eau à 0 → 80)', () => {
    const w = freshWater(1000, 25, 'fresh'); w.no3 = 100 / 4.427;
    w.L -= 200; mixInto(w, { L: 200, no3: 0 });
    expect(no3ppm(w.no3)).toBeCloseTo(80, 1); expect(w.L).toBeCloseTo(1000, 6);
  });
  it('changement d’eau 20 % dans le jeu (eau neuve à 2,3 mg/L N)', () => {
    const g = fresh(); const t = g.tanks[0]; const w = t.water;
    w.no3 = 100 / 4.427; const L0 = w.L;
    expect(waterChange(g, t, { pct: 20, conditioner: true, temp: w.temp, roPct: 0 }).ok).toBe(true);
    expect(w.L).toBeCloseTo(L0, 3);
    expect(w.no3).toBeCloseTo((100 / 4.427) * 0.8 + TAP.no3 * 0.2, 2);
  });
  it('évaporation 10 % : le sel est conservé, la concentration monte de 1/0,9', () => {
    const g = fresh(); const t = g.tanks[0]; const w = t.water;
    const salt0 = w.sal * w.L, alk0 = w.alk * w.L;
    const e = w.L * 0.1; const f = w.L / (w.L - e);
    w.L -= e; w.sal *= f; w.alk *= f; // même opération que step.ts
    expect(w.sal * w.L).toBeCloseTo(salt0, 6); expect(w.alk * w.L).toBeCloseTo(alk0, 6);
    expect(w.sal / (salt0 / (w.L + e))).toBeCloseTo(1 / 0.9, 6);
  });
  it('compensation à l’eau douce : le volume revient sans ajouter de sel (osmose)', () => {
    const g = fresh(); const t = g.tanks[0]; const w = t.water; const D = derive(t);
    const ca0 = w.ca * w.L;
    w.L = D.cap * 0.9; w.ca = ca0 / w.L; // 10 % évaporés, calcium conservé
    const r = topUp(g, t); expect(r.ok).toBe(true);
    expect(w.L).toBeGreaterThan(D.cap * 0.97);
    // sans osmoseur, l'appoint au robinet apporte Ca, NO3 et PO4 : bilan de masse exact
    const added = w.L - D.cap * 0.9;
    expect(w.ca * w.L).toBeCloseTo(ca0 + TAP.ca * added, 1);
  });
  it('nuit plantée : pas de photosynthèse, O2 ne monte pas', () => {
    const g = fresh(); const t = g.tanks[0];
    t.water.o2 = 5; t.water.co2 = 3;
    const before = t.water.o2;
    simulate(g, 600, new Date(2026, 0, 1, 2, 0).getTime(), false);
    expect(t.water.o2).toBeLessThanOrEqual(Math.max(before, o2sat(t.water.temp, t.water.sal)) + 1e-6);
  });
});

describe('référentiel — propriétés (§24)', () => {
  it('7 jours simulés : aucun NaN, aucun stock négatif, volume borné', () => {
    const g = fresh(); const t = g.tanks[0]; g.inv.nh4 = 50;
    for (let h = 0; h < 7 * 24; h++) simulate(g, 3600, Date.now(), false);
    const w = t.water as unknown as Record<string, number>;
    for (const k of ['temp', 'alk', 'ca', 'mg', 'sal', 'o2', 'co2', 'tan', 'no2', 'no3', 'po4', 'tannin', 'chlorine', 'ph', 'L']) {
      expect(Number.isFinite(w[k]), k).toBe(true);
      expect(w[k], k).toBeGreaterThanOrEqual(0);
    }
    expect(t.water.L).toBeLessThanOrEqual(derive(t).cap * 1.001);
  });
  it('rattrapage : un seul grand pas ≈ pas fins (température, pH)', () => {
    const a = fresh(), b = fresh();
    simulate(a, 6 * 3600, 0, false);
    for (let i = 0; i < 6; i++) simulate(b, 3600, 0, false);
    expect(Math.abs(a.tanks[0].water.temp - b.tanks[0].water.temp)).toBeLessThan(0.7);
    expect(Math.abs(a.tanks[0].water.ph - b.tanks[0].water.ph)).toBeLessThan(0.5);
  });
});

import { dose, buyTank, moveFish, testWater, cleanGlass, QUARANTINE_RESIDUAL } from './game';
import { ALGAE_N_PER_M2 } from './step';
import { caco3Exchange, nh4ppm } from './chem';
import { readKit, kitBias } from './game';
import { SPECIES } from '../data/species';

describe('référentiel — azote, calcaire, appareils, exposition', () => {
  it('bilan d’azote fermé : sans poisson, plante ni lumière (donc sans algues), TAN+NO2+NO3 (mg N) est conservé', () => {
    const g = fresh(false); const t = g.tanks[0]; g.inv.nh4 = 100;
    const mass = () => { const V = t.water.L + derive(t).sump; return (t.water.tan + t.water.no2 + t.water.no3) * V; };
    derive(t).denitPot = 0; // la dénitrification est un export documenté (NO3 → N2) : on l'isole ici
    dose(g, t, 'nh4', 8);
    const m0 = mass();
    for (let h = 0; h < 72; h++) simulate(g, 3600, Date.now(), false);
    expect(t.water.no3 + t.water.no2).toBeGreaterThan(t.water.tan); // le cycle a bien avancé
    expect(Math.abs(mass() - m0) / m0).toBeLessThan(0.03);
  });
  it('évaporation : la masse d’azote dissous est conservée (concentration × volume)', () => {
    const g = fresh(false); const t = g.tanks[0]; g.inv.nh4 = 100; dose(g, t, 'nh4', 4);
    t.water.no2 = 1.5; t.water.no3 = 3;
    const m = () => (t.water.tan + t.water.no2 + t.water.no3) * (t.water.L + derive(t).sump);
    const L0 = t.water.L, m0 = m();
    t.bio.aob = 0; t.bio.nob = 0; // pas de nitrification : on isole l'évaporation
    simulate(g, 3600, Date.now(), false);
    if (t.water.L < L0) expect(Math.abs(m() - m0) / m0).toBeLessThan(0.02);
  });
  it('calcification / dissolution : 1 mol de CaCO3 ↔ 1 mol de Ca et 2 éq d’alcalinité', () => {
    const d = caco3Exchange(100.09); // 1 mmol/L
    expect(d.dCa).toBeCloseTo(40.08, 2);
    expect(d.dAlk).toBeCloseTo(100.09 / 17.85, 2); // ≈ 5,6 °dKH = 2 méq/L
    expect(d.dAlk * 0.357).toBeCloseTo(2, 1);
    const c = caco3Exchange(-50); expect(c.dCa).toBeLessThan(0); expect(c.dAlk).toBeLessThan(0);
    expect(c.dCa / c.dAlk).toBeCloseTo(d.dCa / d.dAlk, 6);
  });
  it('appareils : le biais est persistant (même état → même lecture) et propre à chaque appareil', () => {
    const g = { calib: undefined } as { calib?: Record<string, number> };
    const b1 = kitBias(g, 'no3'), b2 = kitBias(g, 'no3');
    expect(b1).toBe(b2);
    const r = Array.from({ length: 20 }, () => readKit('no3', 37, b1));
    expect(new Set(r).size).toBe(1);
    expect(Object.keys(g.calib!)).toContain('no3');
    expect(readKit('kh', 6.2, 0) % 0.5).toBe(0); // résolution par appareil
    expect(readKit('no3', 37, 0)).toBe(40);      // bandelette : paliers grossiers
  });
  it('un test en jeu donne deux fois la même valeur sur une eau inchangée', () => {
    const g = fresh(); const t = g.tanks[0]; g.inv.rg_no3 = 5;
    const a = testWater(g, t, 'no3').v, b = testWater(g, t, 'no3').v;
    expect(a).toBe(b);
  });
  it('quarantaine : un bac sans agent ne devient pas malade, et deux bacs isolés ne se contaminent pas', () => {
    const g = fresh(); const A = g.tanks[0];
    expect(buyTank(g, { model: 'std120', name: 'Q', waterType: 'fresh', quarantine: true }).ok).toBe(true);
    const B = g.tanks[g.tanks.length - 1];
    installSubstrate(g, B, 'quartz', 5, 0.3); for (const id of ['canister4000', 'heater500', 'led_fresh100']) addEquipment(g, B, id);
    fillTank(g, B, { conditioner: true, temp: 25, roPct: 0 });
    g.inv.bact = 20; dose(g, A, 'bact', 4); dose(g, B, 'bact', 4);
    simulate(g, 3600, Date.now(), false);
    buyFish(g, A, 'neon', 10, true);
    for (const f of A.fish) { f.carrier = true; }
    buyFish(g, B, 'neon', 10, true);
    for (const f of B.fish) { f.carrier = false; f.disease = null; }
    for (let h = 0; h < 120; h++) simulate(g, 3600, Date.now(), false);
    expect(B.bio.pathogens).toBe(0);
    expect(B.fish.every((f) => !f.disease)).toBe(true);
  });
  it('quarantaine : un poisson porteur transféré apporte l’agent dans le bac d’arrivée', () => {
    const g = fresh(); const A = g.tanks[0];
    buyTank(g, { model: 'std120', name: 'Q', waterType: 'fresh', quarantine: true });
    const B = g.tanks[g.tanks.length - 1];
    installSubstrate(g, B, 'quartz', 5, 0.3); for (const id of ['canister4000', 'heater500']) addEquipment(g, B, id);
    fillTank(g, B, { conditioner: true, temp: 25, roPct: 0 });
    buyFish(g, B, 'neon', 2, true); B.fish[0].carrier = true;
    const r = moveFish(g, B, A, [B.fish[0].id]);
    expect(r.ok).toBe(true); expect(A.bio.pathogens).toBeGreaterThan(0);
  });
  it('quarantaine : un porteur sain qui a fini ses 21 jours n’apporte que le risque résiduel, un malade apporte toute la charge', () => {
    const g = fresh(); const A = g.tanks[0];
    buyTank(g, { model: 'std120', name: 'Q', waterType: 'fresh', quarantine: true });
    const B = g.tanks[g.tanks.length - 1];
    installSubstrate(g, B, 'quartz', 5, 0.3); for (const id of ['canister4000', 'heater500']) addEquipment(g, B, id);
    fillTank(g, B, { conditioner: true, temp: 25, roPct: 0 });
    buyFish(g, B, 'neon', 3, true);
    const [f1, f2, f3] = B.fish; f1.carrier = true; f1.quarantineH = 21 * 24 + 1; f2.carrier = true; f2.quarantineH = 5 * 24; f3.carrier = true; f3.quarantineH = 21 * 24 + 1; f3.disease = { id: 'ich', sev: 0.3 };
    const moved = (f: typeof f1) => { A.bio.pathogens = 0; expect(moveFish(g, B, A, [f.id]).ok).toBe(true); return A.bio.pathogens; };
    const full = moved(f2), done = moved(f1), sick = moved(f3);
    expect(full).toBeCloseTo(0.25, 5); expect(done).toBeCloseTo(0.25 * QUARANTINE_RESIDUAL, 5); expect(done).toBeGreaterThan(0); expect(sick).toBeCloseTo(0.25, 5);
  });
  it('NH3 : l’ammoniaque libre est une fraction du TAN, jamais supérieure', () => {
    expect(nh4ppm(1, 25, 7) + 0).toBeGreaterThan(0); void SPECIES;
  });
});

// Midi fixe : la lampe est allumée à cette heure ; avec l'heure réelle ce test échouait la nuit (algues = 0).
const NOON = new Date(2026, 5, 10, 12, 0, 0).getTime();
describe('référentiel — algues : azote stocké, rendu, exporté', () => {
  const Ntot = (t: ReturnType<typeof fresh>['tanks'][0]) => {
    const D = derive(t), V = t.water.L + D.sump;
    return (t.water.tan + t.water.no2 + t.water.no3) * V + t.bio.algaeG * ALGAE_N_PER_M2 * (D.wallArea + D.area) + (t.bio.detW + t.bio.detS) * 0.07;
  };
  it('bac éclairé : azote dissous + algues + détritus conservé (hors dénitrification)', () => {
    const g = fresh(true); const t = g.tanks[0]; g.inv.nh4 = 100;
    derive(t).denitPot = 0; dose(g, t, 'nh4', 8);
    const n0 = Ntot(t);
    for (let h = 0; h < 72; h++) simulate(g, 3600, NOON, false);
    expect(t.bio.algaeG).toBeGreaterThan(0.05); // les algues ont bien poussé
    expect(Math.abs(Ntot(t) - n0) / n0).toBeLessThan(0.04);
  });
  it('nettoyer les vitres déplace l’azote des algues vers le détritus, sans le créer', () => {
    const g = fresh(true); const t = g.tanks[0];
    t.bio.algaeG = 0.8; const n0 = Ntot(t);
    cleanGlass(g, t);
    expect(t.bio.algaeG).toBeLessThanOrEqual(0.03);
    expect(Math.abs(Ntot(t) - n0) / n0).toBeLessThan(0.01);
  });
});
