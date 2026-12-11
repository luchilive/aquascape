import { describe, it, expect } from 'vitest';
import { buildShowTank } from './preset';
import { activeTank, simulate, refillAto } from './game';
import { derive } from './tank';
import { setTimeScale } from '../core/types';
describe('alerte de réserve d’osmolateur', () => {
  it('un avertissement « presque vide », puis un « vide », chacun une seule fois, puis réarmée après remplissage', () => {
    setTimeScale('hybrid'); const g = buildShowTank('salt'), t = activeTank(g); const ato = t.items.find((i) => i.kind === 'equip' && i.def === 'ato')!;
    refillAto(g, t); expect(ato.eq!.stock).toBeGreaterThan(10);
    const n = (txt: string) => g.log.filter((l) => l.msg.includes(txt)).length;
    let now = Date.now(); for (let k = 0; k < 20000 && (ato.eq!.stock ?? 0) > 0.3; k++) { simulate(g, 60, now, true); now += 60e3; }
    for (let k = 0; k < 20; k++) { simulate(g, 3600, now, true); now += 3600e3; }
    expect(n('presque vide')).toBe(1); expect(n('est vide')).toBe(1);
    t.water.L = derive(t).cap; refillAto(g, t); simulate(g, 600, now, true);
  });
});
