import { describe, it, expect } from 'vitest';
import { newGameEmpty, buyTank, installSubstrate, buyStock, fillTank, activeTank, dose, simulate } from '../sim/game';
import { medTimeline, MED_DECAY_PER_H, MED_EFFECT_MIN } from './meds';

describe('minuterie des traitements', () => {
  it('le temps annoncé correspond à la décroissance réelle du moteur', () => {
    const g = newGameEmpty({ capital: 5000 }); g.settings.unlockAll = true; buyTank(g, { model: 'std250', name: 'B', waterType: 'fresh' }); const t = activeTank(g);
    installSubstrate(g, t, 'quartz', 5, 0.5); buyStock(g, 'conditioner'); fillTank(g, t, { conditioner: true, temp: 25, roPct: 0 }); buyStock(g, 'med_ich'); dose(g, t, 'med_ich', 2);
    const [a] = medTimeline(t.bio); expect(a.id).toBe('med_ich'); expect(a.conc).toBeGreaterThan(0.1);
    expect(a.hGone).toBeCloseTo(a.conc / MED_DECAY_PER_H, 6); expect(a.hEffective).toBeCloseTo((a.conc - MED_EFFECT_MIN) / MED_DECAY_PER_H, 6);
    const h0 = t.gameH; simulate(g, 3600, Date.now(), false); const dh = t.gameH - h0; const [b] = medTimeline(t.bio);
    expect(dh).toBeGreaterThan(0); expect(b.conc).toBeCloseTo(a.conc - MED_DECAY_PER_H * dh, 3);
  });
  it('sans traitement : aucune minuterie', () => { expect(medTimeline({ med: 0, medKind: '' } as never)).toEqual([]); });
});
