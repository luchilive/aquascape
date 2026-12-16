import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { buildShowTank, simulateWithCare } from './preset';
import { buyFish } from './game';
import { SPECIES_E } from '../data/species_e';
import { FEATURES } from './step';

const realRandom = Math.random; const realNow = Date.now;
beforeEach(() => { Date.now = () => 1_700_000_000_000; FEATURES.outages = false; FEATURES.jumps = false; FEATURES.leaks = false; let x = 777; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; });
afterEach(() => { Math.random = realRandom; Date.now = realNow; });

describe('pack E : espèces jouables', () => {
  for (const water of ['fresh', 'salt'] as const) it(`les espèces d’${water === 'salt' ? 'eau de mer' : 'eau douce'} s’achètent, vivent deux jours et gardent des valeurs finies`, () => {
    const g = buildShowTank(water); const t = g.tanks[0]; g.money = 1e6; let now = Date.now();
    const list = SPECIES_E.filter((s) => s.water === water);
    expect(list.length).toBeGreaterThan(0);
    for (const s of list) expect(buyFish(g, t, s.id, 2, true).ok, s.id).toBe(true);
    for (let d = 0; d < 2; d++) { simulateWithCare(g, 86400, now, true); now += 86400 * 1000; }
    for (const f of t.fish.filter((x) => x.sp.startsWith('cat_'))) { expect(Number.isFinite(f.len), f.sp).toBe(true); expect(Number.isFinite(f.x) && Number.isFinite(f.y) && Number.isFinite(f.z), f.sp).toBe(true); }
  });
});
