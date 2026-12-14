import { describe, it, expect } from 'vitest';
import { buildShowTank } from './preset';
import { activeTank, moveItem, rotateItem } from './game';
import { couvertureBrassage } from './carte';
import { optimiserBrassage } from './placement';
import { derive } from './tank';
import { eqById } from '../data/equipment';

describe('aide au brassage', () => {
  it('ne fait jamais moins bien qu’avant, laisse le matériel dans le bac et sait annuler', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g);
    const pump = t.items.find((i) => i.kind === 'equip' && eqById(i.def).kind === 'pump');
    if (pump) { moveItem(t, pump.uid, 3, pump.y, pump.z); rotateItem(t, pump.uid, 180); }   // mal placée exprès, face au mur
    const D = derive(t); const avant = couvertureBrassage(t, D).vert; const snap = t.items.filter((i) => i.kind === 'equip').map((i) => [i.uid, i.x, i.y, i.rot, i.eq?.power]);
    const r = optimiserBrassage(t)!; expect(r).not.toBeNull();
    expect(r.apres).toBeGreaterThanOrEqual(avant - 1e-9);
    const Di = derive(t); for (const i of t.items) if (i.kind === 'equip') { expect(i.x).toBeGreaterThanOrEqual(0); expect(i.x).toBeLessThanOrEqual(Di.innerL); }
    r.annuler();
    expect(t.items.filter((i) => i.kind === 'equip').map((i) => [i.uid, i.x, i.y, i.rot, i.eq?.power])).toEqual(snap);
  });
  it('retourne null sans pompe ni filtre en marche', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g);
    for (const i of t.items) if (i.kind === 'equip' && i.eq) i.eq.on = false;
    expect(optimiserBrassage(t)).toBeNull();
  });
});
