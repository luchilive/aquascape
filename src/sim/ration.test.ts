import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { buildShowTank, autopilot, simulateWithCare } from './preset';
import { simulate } from './game';
import { FEATURES } from './step';

const realRandom = Math.random, realNow = Date.now;
beforeEach(() => { FEATURES.outages = false; FEATURES.jumps = false; FEATURES.leaks = false; Date.now = () => 1_700_000_000_000; let x = 4242; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; });
afterEach(() => { Math.random = realRandom; Date.now = realNow; });

describe('bac de démonstration : ration et peuplement', () => {
  it('les gros poissons de fond (cory, ancistrus) ne meurent pas de faim avec l’entretien automatique (20 jours)', () => {
    const g = buildShowTank('fresh'); const t = g.tanks[0]; let now = Date.now(); const famine: string[] = [];
    for (let h = 0; h < 24 * 20; h++) {
      simulate(g, 3600, now, false); now += 3600 * 1000;
      for (const f of t.fish) if (f.state === 'dead' && f.cause === 'famine' && !(f as { _c?: boolean })._c) { (f as { _c?: boolean })._c = true; famine.push(f.sp); }
      if (h % 6 === 5) autopilot(g, true, now);
    }
    expect(famine.filter((s) => s === 'cory' || s === 'ancistrus').length).toBe(0);
  }, 120_000);
  it('le peuplement de démonstration est compatible avec une eau tendre et acide', () => {
    const g = buildShowTank('fresh'); const sp = new Set(g.tanks[0].fish.map((f) => f.sp));
    expect(sp.has('guppy')).toBe(false);   // le guppy exige une eau dure et alcaline : il y meurt de stress
  });
  it('le récif de démonstration ne s’effondre plus et ne déborde pas de demoiselles (30 jours, graine fixe)', () => {
    let x = 7; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296;
    const g = buildShowTank('salt'); const t = g.tanks[0]; let now = Date.now();
    for (let h = 0; h < 24 * 30; h++) { simulate(g, 3600, now, false); now += 3600 * 1000; if (h % 6 === 5) autopilot(g, true, now); }
    const alive = t.fish.filter((f) => f.state !== 'dead'); const chromis = alive.filter((f) => f.sp === 'chromis').length;
    expect(alive.length).toBeGreaterThanOrEqual(10);   // avant correctif du pH : 9 morts sur 15
    expect(chromis).toBeLessThanOrEqual(25);            // avant : explosion de population
  }, 200_000);
  it('les chirurgiens du récif ne meurent pas de faim (30 jours, graine fixe)', () => {
    let x = 99; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296;
    const g = buildShowTank('salt'); const t = g.tanks[0]; let now = Date.now(); const famine: string[] = [];
    for (let h = 0; h < 24 * 30; h++) {
      simulate(g, 3600, now, false); now += 3600 * 1000;
      for (const f of t.fish) if (f.state === 'dead' && f.cause === 'famine' && !(f as { _c?: boolean })._c) { (f as { _c?: boolean })._c = true; famine.push(f.sp); }
      if (h % 6 === 5) autopilot(g, true, now);
    }
    expect(famine).toEqual([]);
  }, 200_000);
  it('une dépouille de gros poisson n’effondre plus l’oxygène du récif (rattrapage hors ligne, 30 jours, graine fixe)', () => {
    let x = 4242; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296;
    const g = buildShowTank('salt'); const t = g.tanks[0]; let now = Date.now(); let minO2 = 99, maxTan = 0;
    for (let d = 0; d < 30; d++) { simulateWithCare(g, 86400, now, true); now += 86400 * 1000; minO2 = Math.min(minO2, t.water.o2); maxTan = Math.max(maxTan, t.water.tan); }
    expect(minO2).toBeGreaterThan(3);      // avant : 0,0 mg/L (la dépouille pourrissait en moins d'une heure réelle à ×60)
    expect(maxTan).toBeLessThan(1);        // avant : ≈ 10 mg/L d'ammoniac
  }, 200_000);
});
