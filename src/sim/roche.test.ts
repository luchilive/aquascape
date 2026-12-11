import { describe, it, expect } from 'vitest';
import { buildShowTank } from './preset';
import { activeTank } from './game';
import { derive, markDirty, ROCK_SAT_KG_L } from './tank';
const withRocks = (n: number) => { const g = buildShowTank('salt'), t = activeTank(g); const proto = t.items.find((i) => i.kind === 'rock' && i.def === 'liverock') ?? { ...t.items.find((i) => i.kind === 'rock')!, def: 'liverock', size: 2 };
  t.items = t.items.filter((i) => i.kind !== 'rock'); for (let k = 0; k < n; k++) t.items.push({ ...proto, uid: 'r' + k, def: 'liverock', size: 2 } as never); markDirty(t); return derive(t); };
describe('roche vivante : rendements décroissants par litre', () => {
  it('quasi linéaire loin du seuil, saturante au-delà', () => {
    const a = withRocks(1), b = withRocks(2), many = withRocks(30);
    expect(b.denitPot / a.denitPot).toBeGreaterThan(1.7); expect(b.denitPot / a.denitPot).toBeLessThanOrEqual(2.01);
    const L = Math.max(10, many.innerLiters - many.disp);
    expect(many.rockKg / L).toBeGreaterThan(ROCK_SAT_KG_L);
    expect(many.denitPot).toBeLessThan(many.rockKg * 0.12 * 0.9);      // nettement sous le linéaire
    expect(many.denitPot).toBeLessThanOrEqual(L * ROCK_SAT_KG_L * 0.12 + 1e-6);   // plafond
  });
});
