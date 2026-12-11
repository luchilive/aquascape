import { describe, it, expect } from 'vitest';
import { buildShowTank } from './preset';
import { activeTank, rockOverload } from './game';
import { guideSteps } from '../proto/guide';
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

describe('avertissement de roche en excès', () => {
  it('silencieux avec peu de roche, actif au-delà de 0,3 kg/L, et le guide passe en conseil', () => {
    const few = withRocks(2); expect(few.rockKg).toBeGreaterThan(0);
    const g1 = buildShowTank('salt'), t1 = activeTank(g1); expect(rockOverload(t1)).toBe(0);
    const g2 = buildShowTank('salt'), t2 = activeTank(g2); const proto = t2.items.find((i) => i.kind === 'rock')!;
    for (let k = 0; k < 40; k++) t2.items.push({ ...proto, uid: 'x' + k, def: 'liverock', size: 2 } as never); markDirty(t2);
    expect(rockOverload(t2)).toBeGreaterThan(0.3); expect(guideSteps(g2, t2).find((x) => x.id === 'roche')!.etat).toBe('conseil');
    expect(rockOverload(activeTank(buildShowTank('fresh')))).toBe(0);
  });
});
