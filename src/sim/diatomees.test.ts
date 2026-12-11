import { describe, it, expect } from 'vitest';
import { buildShowTank } from './preset';
import { activeTank, simulate, cleanGlass } from './game';
import { setTimeScale } from '../core/types';
const run = (ageH: number | undefined, days: number) => {
  setTimeScale('hybrid');
  const g = buildShowTank('fresh'); const t = activeTank(g); t.fish = [];
  t.bio.diatom = 0; t.bio.ageH = ageH; let now = Date.now();
  let peak = 0;
  for (let d = 0; d < days * 4; d++) { simulate(g, 6 * 3600, now, false); now += 6 * 3600e3; peak = Math.max(peak, t.bio.diatom ?? 0); }
  return { g, t, peak };
};
describe('diatomées : phénomène naturel des bacs jeunes', () => {
  it('apparaissent dans un bac jeune éclairé et nutritif', () => { const { peak } = run(0, 15); expect(peak).toBeGreaterThan(0.05); });
  it('forment un pic puis disparaissent avec la maturité du bac (bac jeune ≫ bac mûr)', () => {
    const young = run(0, 15).peak, old = run(3000, 15).peak;
    expect(old).toBeLessThan(young * 0.3);
  });
  it('aucune diatomée sans lumière', () => {
    setTimeScale('hybrid'); const g = buildShowTank('fresh'); const t = activeTank(g); t.fish = []; t.bio.diatom = 0; t.bio.ageH = 0;
    for (const it of t.items) if (it.kind === 'equip' && it.eq) it.eq.on = false;
    let now = Date.now(); for (let d = 0; d < 40; d++) { simulate(g, 6 * 3600, now, false); now += 6 * 3600e3; }
    expect(t.bio.diatom ?? 0).toBeLessThan(0.01);
  });
  it('le nettoyage des vitres les retire', () => { const { g, t } = run(0, 20); t.bio.diatom = 0.5; cleanGlass(g, t); expect(t.bio.diatom).toBeLessThanOrEqual(0.03); });
});
describe('diatomées : disparition', () => {
  it('après 40 jours le dépôt a quasiment disparu', () => { const { t } = run(0, 40); expect(t.bio.diatom ?? 0).toBeLessThan(0.02); });
});
