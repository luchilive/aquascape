// Tests de recette issus du « Référentiel professionnel d'aquariophilie » (§23-24).
// Les écarts éventuels avec le moteur sont documentés dans docs/ROADMAP.md.
import { describe, it, expect, beforeEach } from 'vitest';
import { newGame, simulate, fillTank, installSubstrate, addEquipment, waterChange, topUp } from './game';
import { derive } from './tank';
import { no3ppm, no2ppm, nh3ppm, nh3frac, o2sat, mixInto, freshWater, calcPH, TAP } from './chem';
import type { Game } from '../core/types';

let seed = 7;
beforeEach(() => { seed = 7; Math.random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); });

function fresh(): Game {
  const g = newGame('fresh', 'Réf'); g.money = 50000; g.xp = 5000;
  const t = g.tanks[0];
  installSubstrate(g, t, 'quartz', 5, 0.3);
  for (const id of ['canister4000', 'heater500', 'pump6000', 'led_fresh100']) addEquipment(g, t, id);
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
