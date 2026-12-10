import { describe, it, expect } from 'vitest';
import { newGameEmpty, buyTank, installSubstrate, buyStock, fillTank, activeTank } from './game';
import { autopilot } from './preset';

const mk = () => { const g = newGameEmpty({ capital: 5000 }); g.settings.unlockAll = true; buyTank(g, { model: 'std250', name: 'B', waterType: 'fresh' }); const t = activeTank(g);
  installSubstrate(g, t, 'quartz', 5, 0.5); buyStock(g, 'conditioner'); fillTank(g, t, { conditioner: true, temp: 25, roPct: 0 }); return { g, t }; };
describe('autopilote (mode fond d’écran)', () => {
  it('ne fait jamais apparaître de poisson dans la partie du joueur', () => {
    const { g, t } = mk(); const money = g.money; autopilot(g, false); expect(t.fish.length).toBe(0); expect(g.money).toBeLessThanOrEqual(money);
  });
  it('repeuple seulement le bac de démonstration', () => {
    const { g, t } = mk(); autopilot(g, true); expect(t.fish.length).toBeGreaterThan(0);
  });
});
