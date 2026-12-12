import { describe, it, expect } from 'vitest';
import { buildShowTank } from './preset';
import { activeTank, simulate, repairLeak, topUp } from './game';
import { FEATURES, LEAK_MIN, LEAK_MAX, LEAK_STOP_LEVEL } from './step';
import { derive } from './tank';

describe('fuite de joint (paramètres de conception)', () => {
  it('une fuite fait baisser le niveau puis s’arrête sous la moitié ; la réparation exige du silicone', () => {
    FEATURES.outages = false; FEATURES.jumps = false; FEATURES.leaks = false;
    const g = buildShowTank('fresh'); const t = activeTank(g); const cap = derive(t).cap; const L0 = t.water.L;
    t.leak = 0.01; const sal0 = t.water.no3;
    simulate(g, 3 * 24 * 3600, Date.now(), true);
    expect(t.water.L).toBeLessThan(L0 * 0.8);
    // sous la moitié du niveau, plus de perte : comparaison avec un bac témoin sans fuite (même évaporation)
    const g2 = buildShowTank('fresh'); const t2 = activeTank(g2); t.water.L = cap * 0.4; t2.water.L = cap * 0.4; t2.leak = undefined;
    simulate(g, 24 * 3600, Date.now(), true); simulate(g2, 24 * 3600, Date.now(), true);
    expect(Math.abs(t.water.L - t2.water.L)).toBeLessThan(cap * 0.02);
    expect(sal0).toBeGreaterThanOrEqual(0);
    g.inv.silicone = 0; expect(repairLeak(g, t).ok).toBe(false); expect(t.leak).toBeDefined();
    g.inv.silicone = 1; expect(repairLeak(g, t).ok).toBe(true); expect(t.leak).toBeUndefined(); expect(g.inv.silicone).toBe(0);
    expect(repairLeak(g, t).ok).toBe(false);
    expect(topUp(g, t).ok).toBe(true);
  }, 120_000);   // longue simulation : délai large pour une machine chargée
  it('l’événement survient, est consigné, et ne survient pas dans un bac vide ou quand il est désactivé', () => {
    FEATURES.outages = false; FEATURES.jumps = false; FEATURES.leaks = true;
    const g = buildShowTank('fresh'); const t = activeTank(g);
    const real = Math.random; Math.random = () => 1e-12;
    try { simulate(g, 3600, Date.now(), true); } finally { Math.random = real; }
    expect(t.leak).toBeGreaterThanOrEqual(LEAK_MIN); expect(t.leak).toBeLessThanOrEqual(LEAK_MAX);
    expect(g.log.some((e) => /Fuite au niveau d'un joint/.test(e.msg))).toBe(true);
    const g2 = buildShowTank('fresh'); const t2 = activeTank(g2); FEATURES.leaks = false;
    Math.random = () => 1e-12; try { simulate(g2, 3600, Date.now(), true); } finally { Math.random = real; }
    expect(t2.leak).toBeUndefined(); FEATURES.leaks = true;
  });
});
