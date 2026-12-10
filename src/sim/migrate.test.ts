import { describe, it, expect } from 'vitest';
import { buildShowTank } from './preset';
import { migrate } from './game';
import { fishMass, makeFish } from './fish';

describe('migration de révision', () => {
  it('un discus d’une ancienne sauvegarde garde sa masse (17 → 14 cm) et la migration ne s’applique qu’une fois', () => {
    const g = buildShowTank('fresh'); const t = g.tanks[0];
    const d = makeFish(g, t, 'discus', { len: 17 }); t.fish.push(d);
    d.len = 17; d.lenMax = 17; delete (g as { rev?: number }).rev;      // état d'une sauvegarde d'avant le changement
    const avant = 0.045 * 17 ** 3;                                      // ancienne masse (g)
    migrate(g);
    expect(d.len).toBeCloseTo(14, 5);
    expect(fishMass(d)).toBeCloseTo(avant, 0);
    migrate(g);                                                         // deuxième passage : sans effet
    expect(d.len).toBeCloseTo(14, 5);
  });
});
