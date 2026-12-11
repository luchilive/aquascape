import { describe, it, expect } from 'vitest';
import { observe } from './symptoms';
import type { Fish } from '../core/types';
const fish = (d: Fish['disease']) => ({ disease: d } as Fish);
describe('diagnostic par symptômes', () => {
  it('poisson sain : rien', () => expect(observe(fish(null))).toBeNull());
  it('ne révèle ni l’identifiant ni le pourcentage', () => {
    for (const id of ['ich', 'cryptocaryon', 'finrot'] as const) for (const sev of [0.1, 0.4, 0.8]) {
      const txt = JSON.stringify(observe(fish({ id, sev })));
      expect(txt).not.toMatch(/ich\b|cryptocaryon|finrot|%/);
      expect(observe(fish({ id, sev }))!.hypotheses.length).toBeGreaterThan(1);
    }
  });
  it('les signes s’aggravent avec la gravité', () => {
    expect(observe(fish({ id: 'ich', sev: 0.1 }))!.signs.length).toBeLessThan(observe(fish({ id: 'ich', sev: 0.8 }))!.signs.length);
    expect(observe(fish({ id: 'ich', sev: 0.8 }))!.level).toBe('sévère');
  });
});
