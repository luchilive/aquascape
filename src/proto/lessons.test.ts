import { describe, expect, it } from 'vitest';
import { newGameEmpty, buyTank, installSubstrate, addEquipment, fillTank, testWater, activeTank, waterChange } from '../sim/game';
import { lessons } from './lessons';

const prog = (g: ReturnType<typeof newGameEmpty>) => Object.fromEntries(lessons(g, activeTank(g)).map((l) => [l.id, l.v >= l.goal]));
describe('missions pédagogiques', () => {
  it('se valident par les actions réelles du joueur, dans l’ordre de l’installation', () => {
    const g = newGameEmpty({ capital: 4000 }); buyTank(g, { model: 'std120', name: 'T', waterType: 'fresh' }); const t = activeTank(g);
    expect(Object.values(prog(g)).some(Boolean)).toBe(false);
    installSubstrate(g, t, 'quartz', 5, 0.5); addEquipment(g, t, 'canister700'); g.inv.conditioner = 9; fillTank(g, t, { conditioner: true, temp: 25, roPct: 0 });
    let p = prog(g); expect(p.l_bases).toBe(true); expect(p.l_mesures).toBe(false);
    for (const k of ['rg_ph', 'rg_nh', 'rg_no2', 'rg_no3']) g.inv[k] = 3;
    for (const k of ['ph', 'nh', 'no2', 'no3']) testWater(g, t, k);
    p = prog(g); expect(p.l_mesures).toBe(true);
    expect(waterChange(g, t, { pct: 20, conditioner: true, temp: 25, roPct: 0 }).ok).toBe(true);
    expect(prog(g).l_eau).toBe(true);
  });
  it('n’accorde jamais une leçon sans action : un bac neuf n’en valide aucune', () => {
    const g = newGameEmpty({ capital: 4000 }); buyTank(g, { model: 'std120', name: 'T', waterType: 'fresh' });
    for (const l of lessons(g, activeTank(g))) expect(l.v).toBeLessThan(l.goal);
  });
});
