import { describe, it, expect } from 'vitest';
import { buildShowTank } from './preset';
import { activeTank, addEquipment } from './game';
import { derive, markDirty } from './tank';
import { EQUIPMENT } from '../data/equipment';
import { catalogue } from './commerce';

describe('bulleurs (pompe à air + diffuseur)', () => {
  it('sont au catalogue, en eau douce comme en eau de mer', () => {
    const air = EQUIPMENT.filter((e) => e.kind === 'air'); expect(air.length).toBeGreaterThanOrEqual(3);
    for (const a of air) expect(a.water).toBe('both');
    const g = buildShowTank('fresh'); const cat = catalogue(g, Date.now()); for (const a of air) expect(cat.some((o) => o.id === `eq:${a.id}`)).toBe(true);
  });
  it('un bulleur en marche augmente l’agitation de surface, arrêté il ne change rien ; plus de débit d’air = plus d’agitation', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g); g.money = 1e6;
    const a0 = derive(t).flow.agitation;
    expect(addEquipment(g, t, 'air100').ok).toBe(true); markDirty(t); const a1 = derive(t).flow.agitation;
    expect(addEquipment(g, t, 'airbar').ok).toBe(true); markDirty(t); const a2 = derive(t).flow.agitation;
    expect(a1).toBeGreaterThan(a0); expect(a2).toBeGreaterThan(a1);
    for (const i of t.items) if (i.kind === 'equip' && i.def.startsWith('air')) i.eq!.on = false; markDirty(t);
    expect(derive(t).flow.agitation).toBeCloseTo(a0, 2);
  });
  it('plusieurs bulleurs ne se superposent pas', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g); g.money = 1e6; addEquipment(g, t, 'air100'); addEquipment(g, t, 'air300');
    const xs = t.items.filter((i) => i.kind === 'equip' && i.def.startsWith('air')).map((i) => Math.round(i.x)); expect(new Set(xs).size).toBe(xs.length);
  });
});
