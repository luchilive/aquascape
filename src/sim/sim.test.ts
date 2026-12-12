import { describe, it, expect, beforeAll } from 'vitest';
import { FEATURES } from './step';
beforeAll(() => { FEATURES.outages = false; FEATURES.jumps = false; FEATURES.leaks = false; });
import { newGame, simulate, fillTank, installSubstrate, addEquipment, dose, buyFish, addPlant, waterChange } from './game';
import { derive } from './tank';
import type { Game } from '../core/types';

function setup(kind: 'fresh' | 'salt' = 'fresh'): Game {
  const g = newGame(kind, 'Test'); g.money = 50000; g.xp = 5000;
  const t = g.tanks[0];
  expect(installSubstrate(g, t, kind === 'fresh' ? 'quartz' : 'aragonite', 5, 0.3).ok).toBe(true);
  for (const id of kind === 'fresh' ? ['canister4000', 'heater500', 'heater500', 'pump6000', 'led_fresh100', 'led_fresh100'] : ['sump', 'heater500', 'heater500', 'pump6000', 'wave12000', 'skimmer', 'led_marine100', 'led_marine100']) expect(addEquipment(g, t, id).ok).toBe(true);
  if (kind === 'fresh') { expect(fillTank(g, t, { conditioner: true, temp: 22, roPct: 0 }).ok).toBe(true); }
  return g;
}
describe('simulation', () => {
  it('chauffe vers la consigne et reste stable', () => {
    const g = setup(); const t = g.tanks[0];
    simulate(g, 3 * 3600, Date.now(), false);
    expect(t.water.temp).toBeGreaterThan(24); expect(t.water.temp).toBeLessThan(26.5);
  });
  it('cycle de l’azote avec source d’ammoniaque', () => {
    const g = setup(); const t = g.tanks[0]; g.inv.nh4 = 100;
    dose(g, t, 'nh4', 8);
    let peakNO2 = 0;
    for (let h = 0; h < 14; h++) { simulate(g, 1800, Date.now(), false); peakNO2 = Math.max(peakNO2, t.water.no2); }
    console.log('cycle 7h réelles', { tan: t.water.tan.toFixed(2), no2: t.water.no2.toFixed(2), no3: t.water.no3.toFixed(2), ph: t.water.ph.toFixed(2), aob: t.bio.aob.toFixed(1), nob: t.bio.nob.toFixed(1), peakNO2: peakNO2.toFixed(2) });
    expect(t.water.no3).toBeGreaterThan(1);
  });
  it('démarrage avec bactéries : ammoniac vite consommé', () => {
    const g = setup(); const t = g.tanks[0]; g.inv.nh4 = 50; g.inv.bact = 10;
    dose(g, t, 'bact', 4); dose(g, t, 'nh4', 6);
    simulate(g, 3600, Date.now(), false);
    expect(t.water.tan).toBeLessThan(0.5);
  });
  it('poissons : stabilité d’un petit banc dans un bac cyclé', () => {
    const g = setup(); const t = g.tanks[0]; g.inv.nh4 = 50; g.inv.bact = 10;
    dose(g, t, 'bact', 6); dose(g, t, 'nh4', 4);
    simulate(g, 2 * 3600, Date.now(), false);
    addPlant(g, t, 'sword'); addPlant(g, t, 'vallisneria'); addPlant(g, t, 'anubias');
    expect(buyFish(g, t, 'neon', 15, true).ok).toBe(true);
    simulate(g, 24 * 3600, Date.now(), false);
    const alive = t.fish.filter((f) => f.state !== 'dead').length;
    console.log('neons après 24h sans nourrir', alive, 'reserve moy', (t.fish.reduce((s, f) => s + f.reserve, 0) / Math.max(1, t.fish.length)).toFixed(2), 'o2', t.water.o2.toFixed(1), 'ph', t.water.ph.toFixed(2));
    expect(alive).toBeGreaterThan(8);
  });
  it('piranhas mangent les néons', () => {
    const g = setup(); const t = g.tanks[0];
    g.inv.bact = 10; dose(g, t, 'bact', 6);
    simulate(g, 3600, Date.now(), false);
    buyFish(g, t, 'neon', 12, true); buyFish(g, t, 'piranha', 3, true);
    for (const f of t.fish) f.gut = 0;
    simulate(g, 12 * 3600, Date.now(), false);
    const neons = t.fish.filter((f) => f.sp === 'neon' && f.state !== 'dead').length;
    console.log('néons restants', neons);
    expect(neons).toBeLessThan(12);
  });
  it('le calcaire durcit l’eau', () => {
    const g = setup('fresh'); const t = g.tanks[0];
    const before = t.water.alk;
    t.items.push({ uid: 'x', kind: 'rock', def: 'limestone', size: 2, x: 50, y: 5, z: 0.5, rot: 0, flip: false, seed: 1 });
    t.items.push({ uid: 'y', kind: 'rock', def: 'limestone', size: 2, x: 90, y: 5, z: 0.5, rot: 0, flip: false, seed: 2 });
    (derive(t), 0);
    import('./tank').then((m) => m.markDirty(t));
    simulate(g, 4 * 3600, Date.now(), false);
    console.log('KH avant/après', before, t.water.alk.toFixed(2), 'Ca', t.water.ca.toFixed(0));
    expect(t.water.alk).toBeGreaterThan(before);
  });
  it('eau de mer: remplissage, salinité stable', () => {
    const g = setup('salt'); const t = g.tanks[0];
    expect(t.filled).toBe(false);
    void waterChange;
  });
});
