import { describe, expect, it } from 'vitest';
import { newGameEmpty, buyTank, installSubstrate, addEquipment, fillTank, testWater, buyStock, activeTank } from '../sim/game';
import { guideSteps, purchaseAdvice } from './guide';
import { lessons } from './lessons';
import { addHardscape } from '../sim/game';
import { bacteriaCapacity } from '../sim/step';

describe('construction assistée', () => {
  it('suit l’état réel du bac et ne bloque rien', () => {
    const g = newGameEmpty({ capital: 4000 }); buyTank(g, { model: 'std120', name: 'T', waterType: 'fresh' }); const t = activeTank(g);
    let st = Object.fromEntries(guideSteps(g, t).map((s) => [s.id, s.etat]));
    expect(st.bac).toBe('fait'); expect(st.filtre).toBe('a_faire'); expect(st.eau).toBe('a_faire'); expect(st.mesure).toBe('a_faire');
    installSubstrate(g, t, 'quartz', 5, 0.5); addEquipment(g, t, 'canister700'); fillTank(g, t, { conditioner: false, temp: 25, roPct: 0 });
    st = Object.fromEntries(guideSteps(g, t).map((s) => [s.id, s.etat]));
    expect(st.sol).toBe('fait'); expect(st.filtre).toBe('fait');
  });
  it('n’utilise que les mesures du joueur : sans test, il le dit, même si l’eau est saine', () => {
    const g = newGameEmpty({ capital: 4000 }); buyTank(g, { model: 'std120', name: 'T', waterType: 'fresh' }); const t = activeTank(g);
    installSubstrate(g, t, 'quartz', 5, 0.5); addEquipment(g, t, 'canister700'); g.inv.conditioner = 5; fillTank(g, t, { conditioner: false, temp: 25, roPct: 0 });
    expect(purchaseAdvice(g, t, 'neon', 8).join(' ')).toMatch(/mesuré/);
    for (const k of ['rg_nh', 'rg_no2']) g.inv[k] = 3;
    testWater(g, t, 'nh'); testWater(g, t, 'no2');
    expect(purchaseAdvice(g, t, 'neon', 8).join(' ')).not.toMatch(/n’avez mesuré/);
  });
  it('avertit pour un banc incomplet et un grand poisson, sans interdire l’achat', () => {
    const g = newGameEmpty({ capital: 4000 }); buyTank(g, { model: 'std120', name: 'T', waterType: 'fresh' }); const t = activeTank(g);
    installSubstrate(g, t, 'quartz', 5, 0.5); fillTank(g, t, { conditioner: false, temp: 25, roPct: 0 }); void buyStock;
    expect(purchaseAdvice(g, t, 'neon', 2).join(' ')).toMatch(/banc/);
    expect(purchaseAdvice(g, t, 'oscar', 1).join(' ')).toMatch(/volume/);
  });
});

import { derive, markDirty } from '../sim/tank';
import { buildShowTank } from '../sim/preset';
describe('conseil de roche en eau de mer', () => {
  it('apparaît seulement en mer, en conseil tant qu’il y a moins de 0,06 kg de roche par litre', () => {
    const gs = buildShowTank('salt'), ts = activeTank(gs); const d = derive(ts);
    const step = guideSteps(gs, ts).find((x) => x.id === 'roche'); expect(step).toBeTruthy();
    expect(step!.etat).toBe(d.rockKg / Math.max(10, d.innerLiters - d.disp) >= 0.06 ? 'fait' : 'conseil');
    ts.items = ts.items.filter((i) => i.kind !== 'rock'); markDirty(ts); expect(guideSteps(gs, ts).find((x) => x.id === 'roche')!.etat).toBe('conseil');
    expect(guideSteps(buildShowTank('fresh'), activeTank(buildShowTank('fresh'))).some((x) => x.id === 'roche')).toBe(false);
  });
  it('en eau de mer : pas de filtre exigé, brassage + écumeur + roche', () => {
    const g = newGameEmpty({ capital: 9000 }); buyTank(g, { model: 'std120', name: 'M', waterType: 'salt' }); const t = activeTank(g);
    let st = Object.fromEntries(guideSteps(g, t).map((s) => [s.id, s]));
    expect(st.filtre.titre).toMatch(/brassage|écumeur/i); expect(st.filtre.etat).toBe('a_faire');
    addEquipment(g, t, 'pump2000'); addEquipment(g, t, 'skimmer'); addHardscape(g, t, 'liverock', 2);
    st = Object.fromEntries(guideSteps(g, t).map((s) => [s.id, s]));
    expect(st.filtre.etat).toBe('fait');                                  // sans aucun filtre externe
    const bases = lessons(g, t).find((l) => l.id === 'l_bases')!; expect(bases.d).toMatch(/brassage/); expect(bases.v).toBe(1);
    expect(bacteriaCapacity(t)).toBeGreaterThan(0);                       // la roche porte les bactéries sans filtre
  });
});
