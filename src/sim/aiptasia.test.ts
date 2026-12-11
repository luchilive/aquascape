import { describe, it, expect } from 'vitest';
import { buildShowTank } from './preset';
import { activeTank, addHardscape, simulate, removeAiptasia, AIPTASIA_INTRO_P } from './game';
import { setTimeScale } from '../core/types';
const bareSalt = () => { const g = buildShowTank('salt'); const t = activeTank(g); t.bio.aiptasia = 0; return { g, t }; };
const run = (g: ReturnType<typeof buildShowTank>, t: ReturnType<typeof activeTank>, days: number, po4: number) => { let now = Date.now(); for (let d = 0; d < days * 4; d++) { t.water.po4 = po4; t.water.no3 = 5; simulate(g, 6 * 3600, now, false); now += 6 * 3600e3; } };
describe('Aiptasia : passager clandestin marin, jamais garanti', () => {
  it('aucune introduction par une roche sèche, ni en eau douce', () => {
    const { g, t } = bareSalt(); for (let i = 0; i < 40; i++) addHardscape(g, t, 'dryrock', 0); expect(t.bio.aiptasia ?? 0).toBe(0);
    const f = buildShowTank('fresh'); const tf = activeTank(f); for (let i = 0; i < 10; i++) addHardscape(f, tf, 'dragon', 0); expect(tf.bio.aiptasia ?? 0).toBe(0);
  });
  it('une roche vivante en apporte parfois, pas toujours (≈ la probabilité de conception)', () => {
    const real = Math.random; let x = 12345; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296;
    let hit = 0; const N = 200; for (let i = 0; i < N; i++) { const { g, t } = bareSalt(); addHardscape(g, t, 'liverock', 1); if ((t.bio.aiptasia ?? 0) > 0) hit++; }
    Math.random = real; expect(hit).toBeGreaterThan(0); expect(hit).toBeLessThan(N * 0.4); expect(hit / N).toBeGreaterThan(AIPTASIA_INTRO_P * 0.4);
  });
  it('s’éteint seule dans une eau pauvre, se stabilise sans exploser dans une eau moyenne', () => {
    setTimeScale('hybrid'); const a = bareSalt(); a.t.bio.aiptasia = 0.02; run(a.g, a.t, 80, 0.02); expect(a.t.bio.aiptasia ?? 0).toBeLessThan(0.005);
    const b = bareSalt(); b.t.bio.aiptasia = 0.02; run(b.g, b.t, 100, 0.1); expect(b.t.bio.aiptasia ?? 0).toBeGreaterThan(0.1); expect(b.t.bio.aiptasia ?? 0).toBeLessThan(0.6);
  });
  it('le retrait manuel diminue la population de 70 %', () => {
    const { g, t } = bareSalt(); expect(removeAiptasia(g, t).ok).toBe(false); t.bio.aiptasia = 0.5; expect(removeAiptasia(g, t).ok).toBe(true); expect(t.bio.aiptasia).toBeCloseTo(0.15, 5);
  });
});
