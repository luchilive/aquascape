import { describe, it, expect } from 'vitest';
import { buildShowTank } from './preset';
import { addEquipment, trimPlants } from './game';
import { eqById } from '../data/equipment';

describe('osmolateur à grande réserve et taille des plantes (décisions du 13 déc. 2026)', () => {
  it('le modèle 60 L a trois fois la réserve du 20 L, et un bac n’a qu’un seul osmolateur', () => {
    expect(eqById('ato60').cap).toBe(60); expect(eqById('ato').cap).toBe(20); expect(eqById('ato60').kind).toBe('ato');
    const g = buildShowTank('fresh'); const t = g.tanks[0]; g.money = 1e6; g.xp = 1e6;
    t.items = t.items.filter((i) => !(i.kind === 'equip' && eqById(i.def).kind === 'ato'));
    expect(addEquipment(g, t, 'ato60', true).ok).toBe(true);
    expect(t.items.find((i) => i.def === 'ato60')!.eq!.stock).toBe(30);
    expect(addEquipment(g, t, 'ato', true).ok).toBe(false); expect(addEquipment(g, t, 'ato60', true).ok).toBe(false);
  });
  it('tailler les plantes ne laisse que 10 % de la matière en débris', () => {
    const g = buildShowTank('fresh'); const t = g.tanks[0];
    for (const i of t.items) if (i.kind === 'plant') i.bio = 1;
    const d0 = t.bio.detS; expect(trimPlants(g, t).ok).toBe(true);
    const plants = t.items.filter((i) => i.kind === 'plant').length; expect(plants).toBeGreaterThan(0);
    const added = t.bio.detS - d0; expect(added).toBeGreaterThan(0);
    // 0,5 de biomasse coupée par plante × hauteur max × 150 × 10 % : bien en dessous de l'ancien résidu de 30 %
    expect(added).toBeLessThan(plants * 0.5 * 200 * 150 * 0.15);
  });
});
