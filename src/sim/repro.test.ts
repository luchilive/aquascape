import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { buildShowTank, simulateWithCare } from './preset';
import { SPECIES } from '../data/species';
import { markDirty } from './tank';
import type { Game } from '../core/types';

const realRandom = Math.random;
beforeEach(() => { let x = 20261209; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; });
afterEach(() => { Math.random = realRandom; });
const DAY = 86400;

function run(g: Game, days: number) {
  let now = Date.now(); const log: string[] = [];
  for (let d = 0; d < days; d += 2) { const r = simulateWithCare(g, 2 * DAY, now, true); now += 2 * DAY * 1000; for (const e of r.events) log.push(e.msg); }
  return log;
}

describe('reproduction (pontes)', () => {
  it('données : toute espèce à œufs a un nombre d’œufs et une durée d’éclosion', () => {
    for (const s of SPECIES) if (s.repro.type === 'egg-pair' || s.repro.type === 'egg-scatter' || s.repro.type === 'mouth') {
      expect(s.repro.implemented, s.id).toBe(true); expect(s.repro.eggs, s.id).toBeTruthy(); expect(s.repro.hatchH, s.id).toBeGreaterThan(0);
    }
  });
  it('eau douce : le bac de démonstration pond sur 120 jours et ne produit aucune valeur impossible', () => {
    const g = buildShowTank('fresh'); const t = g.tanks[0];
    const log = run(g, 120);
    const spawned = log.filter((m) => m.includes('ponte de')).length;
    expect(spawned).toBeGreaterThan(0);
    expect(t.fish.length).toBeLessThanOrEqual(400);
    for (const f of t.fish) expect(Number.isFinite(f.len) && f.len > 0).toBe(true);
    expect((t.clutches ?? []).every((c) => c.n >= 0 && Number.isFinite(c.t))).toBe(true);
  }, 30_000);
  it('sans abri, un banc de tétras ne pond pas', () => {
    const g = buildShowTank('fresh'); const t = g.tanks[0];
    t.items = t.items.filter((i) => i.kind === 'equip'); t.clutches = []; markDirty(t);
    const log = run(g, 60);
    expect(log.filter((m) => m.includes('Néon bleu : ponte')).length).toBe(0);
  });
});
