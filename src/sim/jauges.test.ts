import { describe, it, expect } from 'vitest';
import { buildShowTank } from './preset';
import { activeTank, addEquipment, buyStock, simulate } from './game';
import { autonomies, feederDailyGrams, eqOf } from './vacation';

describe('jauges : autonomie en vacances', () => {
  it('le rapport d’autonomie du distributeur suit min(réserve, stock) / ration, rapporté à la durée d’absence', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g); g.money = 1e5;
    if (!eqOf(t, 'feeder').length) expect(addEquipment(g, t, 'feeder').ok).toBe(true);
    const st = eqOf(t, 'feeder')[0].eq!; st.on = true; st.times = [8, 19]; st.dose = 1; st.stock = 5; g.inv.flakes = 100; st.broken = undefined as never;
    const daily = feederDailyGrams(st);
    const a = autonomies(g, t, 10).find((x) => x.label.startsWith('Distributeur'))!;
    expect(a.ratio).toBeCloseTo(5 / daily / 10, 5);
    st.stock = 5 * 10; buyStock(g, 'flakes');
    const b = autonomies(g, t, 10).find((x) => x.label.startsWith('Distributeur'))!; expect(b.ratio).toBeGreaterThan(a.ratio);
  });
  it('bac vide : aucune barre', () => { const g = buildShowTank('fresh'); const t = activeTank(g); t.filled = false; expect(autonomies(g, t, 7)).toEqual([]); });
});

describe('jauges : quarantaine', () => {
  it('les heures de quarantaine ne s’écoulent que dans un bac de quarantaine', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g);
    const f = t.fish.find((x) => x.state !== 'dead')!; f.quarantineH = 0;
    t.quarantine = false; simulate(g, 3600, Date.now(), false); expect(f.quarantineH ?? 0).toBe(0);
    t.quarantine = true; simulate(g, 3600, Date.now() + 3600e3, false); expect(f.quarantineH ?? 0).toBeGreaterThan(0.5);
  });
});
