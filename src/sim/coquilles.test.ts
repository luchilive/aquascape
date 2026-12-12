import { describe, it, expect } from 'vitest';
import { buildShowTank } from './preset';
import { activeTank, buyFish, simulate } from './game';
import { setTimeScale } from '../core/types';
import { FEATURES } from './step';
FEATURES.jumps = false; FEATURES.leaks = false;   // sauts hors du bac : événement aléatoire sans rapport avec ces essais
type G = ReturnType<typeof buildShowTank>; type T = ReturnType<typeof activeTank>;
const seeded = <R>(f: () => R): R => { const real = Math.random; let x = 987654321; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; try { return f(); } finally { Math.random = real; } };
const hermitTank = (shells: number) => { const g = buildShowTank('salt'), t = activeTank(g); g.money = 1e6; t.fish = t.fish.filter((f) => f.sp !== 'paguristes' && f.sp !== 'nerite'); buyFish(g, t, 'paguristes', 3, true); t.shells = shells; return { g, t }; };
const run = (g: G, t: T, days: number) => { let now = Date.now(); for (let d = 0; d < days * 4; d++) { simulate(g, 6 * 3600, now, false); now += 6 * 3600e3; } };
const hermits = (t: T) => t.fish.filter((f) => f.sp === 'paguristes' && f.state !== 'dead');
describe('coquilles du bernard-l’ermite : reliées à l’état du bac', () => {
  it('sans coquille de rechange, aucun échange (mais une coquille leur est attribuée)', () => seeded(() => {
    setTimeScale('hybrid'); const { g, t } = hermitTank(0); run(g, t, 40);
    for (const h of hermits(t)) { expect(h.shellSwaps ?? 0).toBe(0); expect(['turbinated', 'conical']).toContain(h.shell); }
  }));
  it('avec des coquilles de rechange, ils en changent de temps en temps, et le stock ne diminue pas', () => seeded(() => {
    setTimeScale('hybrid'); const { g, t } = hermitTank(4); run(g, t, 3);
    const swaps = hermits(t).reduce((n, h) => n + (h.shellSwaps ?? 0), 0); expect(swaps).toBeGreaterThan(0); expect(swaps).toBeLessThan(hermits(t).length * 3 * 4); expect(t.shells).toBe(4);
  }));
  it('un bernard qui a grandi de 8 % change de coquille dès qu’il y en a une de rechange', () => seeded(() => {
    setTimeScale('hybrid'); const { g, t } = hermitTank(1); const h = hermits(t)[0]; h.shell = 'turbinated'; h.shellLen = h.len / 1.2;
    const before = h.shellSwaps ?? 0; run(g, t, 1); expect(h.shellSwaps ?? 0).toBeGreaterThan(before); expect(h.shellLen).toBeGreaterThan(h.len / 1.2);
  }));
});
