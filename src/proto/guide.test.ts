import { describe, expect, it } from 'vitest';
import { newGameEmpty, buyTank, installSubstrate, addEquipment, fillTank, testWater, buyStock, activeTank } from '../sim/game';
import { guideSteps, purchaseAdvice } from './guide';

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
