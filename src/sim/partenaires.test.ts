import { describe, it, expect, afterEach } from 'vitest';
import { buildShowTank } from './preset';
import { activeTank, addCoral, envAt } from './game';
import { makeFish } from './fish';
import { stepMovement } from './behave';
import { stepCorals } from './corals';
import { derive } from './tank';
import type { Game, Tank } from '../core/types';

const realRandom = Math.random; afterEach(() => { Math.random = realRandom; });
const seeded = (seed: number) => { let x = seed >>> 0; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; };
const NOW0 = Date.UTC(2026, 11, 13, 12, 0, 0);
function tank() { seeded(11); const g = buildShowTank('salt'); const t = activeTank(g); t.fish = []; t.food = []; return { g, t }; }
function add(g: Game, t: Tank, sp: string, x: number, y: number, len: number) { const f = makeFish(g, t, sp, { len, ageH: 24 * 300, at: { x, y, z: 0.5 } }); f.id = t.fish.length + 1; t.fish.push(f); return f; }
function run(g: Game, t: Tank, secs: number, each: () => void) { const env = { ...envAt(NOW0, true), hour: 13 }; for (let s = 0; s < secs; s += 0.5) { env.now = NOW0 + s * 1000; stepMovement(g, t, 0.5, env); each(); } }

describe('associations (paramètres de conception, pas des mesures)', () => {
  it('le poisson-clown reste près de son anémone, et pas sans elle', () => {
    const near = (withAnemone: boolean) => {
      const { g, t } = tank(); const D = derive(t);
      const an = withAnemone ? add(g, t, 'entacmaea', D.innerL * 0.2, 12, 10) : null; const c = add(g, t, 'clown', D.innerL * 0.8, 30, 7); c.home = { x: c.x, y: c.y, z: c.z };
      let n = 0, sum = 0; run(g, t, 300, () => { n++; sum += Math.abs(c.x - D.innerL * 0.2); }); void an; return sum / n;
    };
    const avec = near(true), sans = near(false);
    expect(avec).toBeLessThan(25); expect(sans).toBeGreaterThan(avec + 15);
  });
  it('le gobie jaune reste près de la crevette pistolet', () => {
    const { g, t } = tank(); const D = derive(t);
    const sh = add(g, t, 'alpheus', D.innerL * 0.25, 10, 4); const go = add(g, t, 'cinctus', D.innerL * 0.75, 12, 8);
    let k = 0, n = 0, sum = 0; run(g, t, 600, () => { if (++k > 300) { n++; sum += Math.abs(go.x - sh.x); } });   // après 150 s de trajet
    expect(sum / n).toBeLessThan(30);
  });
  it('un oursin déloge les boutures pas encore fixées ; sans oursin, aucune ne tombe', () => {
    const go = (urchin: boolean) => {
      const { g, t } = tank(); g.money = 1e6; g.xp = 1e6; for (const x of g.tanks) void x;
      expect(addCoral(g, t, 'zoanthus', true).ok).toBe(true); if (urchin) add(g, t, 'mespilia', 40, 10, 4);
      const env = { w: t.water, V: 300, hb: 1, parAt: () => 1, flowAt: () => 5, food: 0.5, medTox: 0 };
      for (let h = 0; h < 48; h++) stepCorals(t, env); return t.corals![0];
    };
    expect(go(true).fallen).toBe(true); expect(go(false).fallen).toBeFalsy();
    const { g, t } = tank(); g.money = 1e6; addCoral(g, t, 'zoanthus', true); add(g, t, 'mespilia', 40, 10, 4); t.corals![0].ageH = 400;
    const env = { w: t.water, V: 300, hb: 1, parAt: () => 1, flowAt: () => 5, food: 0.5, medTox: 0 }; for (let h = 0; h < 48; h++) stepCorals(t, env); expect(t.corals![0].fallen).toBeFalsy();
  });
});
