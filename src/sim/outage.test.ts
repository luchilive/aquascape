import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { buildShowTank, simulateWithCare } from './preset';
import { derive, markDirty } from './tank';
import { FEATURES } from './step';

const realRandom = Math.random;
beforeEach(() => { FEATURES.outages = true; let x = 777; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; });
afterEach(() => { Math.random = realRandom; });
const DAY = 86400;

describe('coupures de courant', () => {
  it('pendant une coupure le courant de la pompe s’arrête, puis revient', () => {
    const g = buildShowTank('fresh'); const t = g.tanks[0]; t.outage = 0; markDirty(t);
    const before = derive(t).flow.flowL; expect(before).toBeGreaterThan(0);
    t.outage = 6; markDirty(t);
    simulateWithCare(g, 60, Date.now(), true);   // une minute réelle : la coupure est encore en cours
    expect(t.outage ?? 0).toBeGreaterThan(0);
    expect(derive(t).flow.flowL).toBe(0);
    const r = simulateWithCare(g, DAY, Date.now(), true);
    expect(t.outage ?? 0).toBe(0);
    expect(r.events.some((e) => e.msg.includes('Le courant est revenu'))).toBe(true);
    expect(derive(t).flow.flowL).toBeGreaterThan(0);
  });
  it('fréquence : quelques coupures par an, pas des dizaines', () => {
    // le journal du jeu est borné à 150 entrées : on compte les coupures après chaque bloc, par date de simulation
    const g = buildShowTank('fresh'); let n = 0, now = Date.now(), seen = 0;
    for (let d = 0; d < 360; d += 3) {
      simulateWithCare(g, 3 * DAY, now, true); now += 3 * DAY * 1000;
      for (const e of g.log) if (e.t > seen && e.msg.includes('Coupure de courant')) n++;
      seen = now;
    }
    console.log('coupures/an', n);
    expect(n).toBeGreaterThanOrEqual(2); expect(n).toBeLessThanOrEqual(30);
  }, 60_000);
});
