import { describe, it, expect } from 'vitest';
import { coralById } from '../data/corals';
import { buildShowTank } from './preset';
import { activeTank, addCoral, addEquipment } from './game';
import { coralDiag, stepCorals } from './corals';
import { coralEnvFor } from './step';
import { markDirty } from './tank';

function setup() {
  const g = buildShowTank('salt'); const t = activeTank(g); g.money = 1e6; t.fish = []; addEquipment(g, t, 'wave12000'); addEquipment(g, t, 'wave12000');
  const rocks = t.items.filter((i) => i.kind === 'rock'); t.items = t.items.filter((i) => i.kind !== 'rock' || i === rocks[0]); rocks[0].x = 45; rocks[0].z = 0.5; markDirty(t);
  addCoral(g, t, 'sarcophyton'); return { g, t, c: t.corals![0], d: coralById('sarcophyton') };
}

describe('coraux : nutriments (C14) — réponse progressive, pas un seuil brutal', () => {
  it('aucune gêne sous le plafond, gêne croissante et continue au-dessus, saturation seulement bien au-delà', () => {
    const { t, c, d } = setup(); const e = { ...coralEnvFor(t, 12), hb: 1 };
    const nut = (k: number) => { t.water.no3 = d.no3max * k; t.water.po4 = 0; return coralDiag(c, d, e).nutrients; };
    expect(nut(0.5)).toBe(0); expect(nut(1)).toBe(0);
    const v = [1.1, 1.5, 2, 3, 4].map(nut);
    for (let i = 1; i < v.length; i++) expect(v[i]).toBeGreaterThan(v[i - 1]);   // strictement croissant
    expect(v[0]).toBeLessThan(0.05); expect(v[1]).toBeLessThan(0.25);             // 10 % au-dessus : presque rien ; 50 % : modéré
    expect(nut(10)).toBe(1);
  });
  it('réversible : après un excès modéré, le stress redescend quand l’eau redevient bonne', () => {
    const { t, c, d } = setup(); const e = () => ({ ...coralEnvFor(t, 12), hb: 1 });
    t.water.po4 = 0; t.water.no3 = d.no3max * 2; for (let h = 0; h < 72; h++) stepCorals(t, e());
    const haut = c.stress; expect(haut).toBeGreaterThan(0.05);
    t.water.no3 = d.no3max * 0.5; for (let h = 0; h < 240; h++) stepCorals(t, e());
    expect(c.stress).toBeLessThan(haut * 0.5);
  });
});
