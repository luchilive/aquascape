import { describe, it, expect } from 'vitest';
import { newGameEmpty, buyTank, installSubstrate, buyStock, fillTank, activeTank } from './game';
import { autopilot } from './preset';
import { actor, AUTO_PREFIX } from './step';
import { waterChange } from './game';

const mk = () => { const g = newGameEmpty({ capital: 5000 }); g.settings.unlockAll = true; buyTank(g, { model: 'std250', name: 'B', waterType: 'fresh' }); const t = activeTank(g);
  installSubstrate(g, t, 'quartz', 5, 0.5); buyStock(g, 'conditioner'); fillTank(g, t, { conditioner: true, temp: 25, roPct: 0 }); return { g, t }; };
describe('autopilote (mode fond d’écran)', () => {
  it('ne fait jamais apparaître de poisson dans la partie du joueur', () => {
    const { g, t } = mk(); const money = g.money; autopilot(g, false); expect(t.fish.length).toBe(0); expect(g.money).toBeLessThanOrEqual(money);
  });
  it('repeuple seulement le bac de démonstration', () => {
    const { g, t } = mk(); autopilot(g, true); expect(t.fish.length).toBeGreaterThan(0);
  });
  it('journalise ses gestes comme automatiques, jamais comme ceux du joueur', () => {
    const { g, t } = mk(); t.water.tan = 0.5; const n0 = g.log.length; autopilot(g, false);
    const mine = g.log.slice(n0); expect(mine.some((e) => e.msg.startsWith(AUTO_PREFIX))).toBe(true);
    expect(mine.every((e) => !e.act || e.msg.startsWith(AUTO_PREFIX))).toBe(true); expect(actor.auto).toBe(false);
    waterChange(g, t, { pct: 10, conditioner: true, temp: 25, roPct: 0 }); expect(g.log[g.log.length - 1].msg.startsWith(AUTO_PREFIX)).toBe(false);
  });
  it('signale le réapprovisionnement sans achat, au plus une fois par heure', () => {
    const { g } = mk(); autopilot(g, false, 1_900_000_000_000); autopilot(g, false, 1_900_000_000_000 + 60_000);
    expect(g.log.filter((e) => e.act === 'autoreserves')).toHaveLength(1);
  });
});
