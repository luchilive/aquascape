import { describe, it, expect } from 'vitest';
import { buildShowTank } from './preset';
import { derive } from './tank';
import { activeTank, addHardscape, addPlant, addCoral, simulate, removeSnails, removeFlatworms, siphon, SNAIL_INTRO_P } from './game';
import { setTimeScale } from '../core/types';
type G = ReturnType<typeof buildShowTank>; type T = ReturnType<typeof activeTank>;
const seeded = <R>(f: () => R): R => { const real = Math.random; let x = 424242; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; try { return f(); } finally { Math.random = real; } };
const run = (g: G, t: T, days: number, set?: (t: T) => void) => { let now = Date.now(); for (let d = 0; d < days * 4; d++) { set?.(t); simulate(g, 6 * 3600, now, false); now += 6 * 3600e3; } };
describe('Escargots de plantes (eau douce) : jamais garantis, jamais en mer', () => {
  it('une plante en apporte parfois, pas toujours ; aucune introduction en mer', () => {
    seeded(() => { let hit = 0; const N = 200; for (let i = 0; i < N; i++) { const g = buildShowTank('fresh'); const t = activeTank(g); g.money = 1e6; addPlant(g, t, 'javafern'); if ((t.bio.snails ?? 0) > 0) hit++; }
      expect(hit).toBeGreaterThan(0); expect(hit).toBeLessThan(N * 0.35); expect(hit / N).toBeGreaterThan(SNAIL_INTRO_P * 0.4); });
    const s = buildShowTank('salt'); const ts = activeTank(s); expect(ts.bio.snails ?? 0).toBe(0);
  });
  it('persistent à bas bruit dans un bac propre, pullulent dans un bac sale, et broutent les algues', () => {
    setTimeScale('hybrid');
    const bare = (detL: number) => { const g = buildShowTank('fresh'), t = activeTank(g); t.fish = []; t.bio.snails = 0.05; const V = Math.max(10, t.water.L + derive(t).sump); run(g, t, 60, (x) => { x.bio.detS = detL * V; }); return t.bio.snails ?? 0; };
    const clean = bare(0), dirty = bare(3);
    expect(clean).toBeGreaterThan(0.05); expect(clean).toBeLessThan(0.3); expect(dirty).toBeGreaterThan(clean + 0.3);
    const withS = buildShowTank('fresh'), tw = activeTank(withS), without = buildShowTank('fresh'), tn = activeTank(without);
    tw.fish = []; tn.fish = []; tw.bio.snails = 0.6; tn.bio.snails = 0; tw.bio.algaeG = tn.bio.algaeG = 0.6; run(withS, tw, 10, (t) => { t.bio.detS = 3000; }); run(without, tn, 10, (t) => { t.bio.detS = 3000; });
    expect(tw.bio.algaeG).toBeLessThan(tn.bio.algaeG);
  });
  it('le retrait manuel retire 70 %', () => { const g = buildShowTank('fresh'), t = activeTank(g); expect(removeSnails(g, t).ok).toBe(false); t.bio.snails = 0.5; expect(removeSnails(g, t).ok).toBe(true); expect(t.bio.snails).toBeCloseTo(0.15, 5); });
});
describe('Vers plats (mer) : apportés par roche vivante ou bouture, jamais par roche sèche', () => {
  it('aucune introduction par une roche sèche', () => { const g = buildShowTank('salt'), t = activeTank(g); t.bio.flat = 0; for (let i = 0; i < 40; i++) addHardscape(g, t, 'dryrock', 0); expect(t.bio.flat ?? 0).toBe(0); });
  it('une roche vivante ou une bouture en apporte parfois', () => {
    seeded(() => { let hit = 0; const N = 200; for (let i = 0; i < N; i++) { const g = buildShowTank('salt'), t = activeTank(g); t.bio.flat = 0; g.money = 1e6; addHardscape(g, t, 'liverock', 1); if ((t.bio.flat ?? 0) > 0) hit++; }
      expect(hit).toBeGreaterThan(0); expect(hit).toBeLessThan(N * 0.3); });
  });
  it('s’éteignent en eau pauvre, restent modérés en eau riche ; gênent les coraux au-delà de 30 %', () => {
    setTimeScale('hybrid');
    const a = buildShowTank('salt'), ta = activeTank(a); ta.bio.flat = 0.02; ta.bio.aiptasia = 0; run(a, ta, 80, (t) => { t.water.po4 = 0.02; t.water.no3 = 5; }); expect(ta.bio.flat ?? 0).toBeLessThan(0.005);
    const b = buildShowTank('salt'), tb = activeTank(b); tb.bio.flat = 0.02; tb.bio.aiptasia = 0; run(b, tb, 100, (t) => { t.water.po4 = 0.1; t.water.no3 = 5; }); expect(tb.bio.flat ?? 0).toBeGreaterThan(0.1); expect(tb.bio.flat ?? 0).toBeLessThan(0.8);
    const c = buildShowTank('salt'), tc = activeTank(c); tc.bio.aiptasia = 0; tc.bio.flat = 0.9;
    if ((tc.corals ?? []).length) { const before = tc.corals!.map((x) => x.health); run(c, tc, 20, (t) => { t.water.po4 = 0.1; t.water.no3 = 5; t.bio.flat = 0.9; }); expect(tc.corals!.some((x, i) => x.health < before[i])).toBe(true); }
  });
  it('retrait manuel −60 %, siphon −30 %', () => { const g = buildShowTank('salt'), t = activeTank(g); expect(removeFlatworms(g, t).ok).toBe(false); t.bio.flat = 0.5; removeFlatworms(g, t); expect(t.bio.flat).toBeCloseTo(0.2, 5); siphon(g, t); expect(t.bio.flat).toBeCloseTo(0.14, 5); });
});
