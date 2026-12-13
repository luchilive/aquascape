import { describe, it, expect, afterEach } from 'vitest';
import { buildShowTank } from './preset';
import { activeTank, addHardscape, envAt, feedParticles } from './game';
import { makeFish, gutCap } from './fish';
import { stepMovement } from './behave';
import { effective, widenOnce } from './persona';
import { hardById } from '../data/materials';
import { speciesById } from '../data/species';
import type { Fish, Game, Tank } from '../core/types';

const realRandom = Math.random; afterEach(() => { Math.random = realRandom; });
const seeded = (seed: number) => { let x = seed >>> 0; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; };
type P = { app: number; bold: number; soc: number };
/** Six néons au départ identiques (même taille, même place) ; seuls leurs traits stables diffèrent. */
function bac(traits: P[]) {
  seeded(+(process.env.SEED ?? 7));
  const g = buildShowTank('fresh'); const t = activeTank(g); t.fish = []; t.food = [];
  const sp = speciesById('neon');
  traits.forEach((tr, i) => {
    const f = makeFish(g, t, 'neon', { len: 3.2, ageH: 24 * 200, at: { x: 40 + i * 2, y: 30, z: 0.5 } });
    f.traits.app = tr.app; f.traits.bold = tr.bold; f.traits.soc = tr.soc; f.traits.act = 1; f.pers = true; f.gut = gutCap(f, sp) * 0.3; f.id = i + 1; t.fish.push(f);
  });
  return { g, t };
}
const NOW0 = Date.UTC(2026, 11, 13, 12, 0, 0);
function run(g: Game, t: Tank, secs: number, each: (s: number, now: number) => void, dt = 0.5) {
  const env = { ...envAt(NOW0, true), hour: 13 };
  for (let s = 0; s < secs; s += dt) { env.now = NOW0 + s * 1000; stepMovement(g, t, dt, env); each(s, env.now); }
}
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
// 0 gourmand, 1 timide, 2 curieux (audacieux), 3-5 moyens
const SIX: P[] = [{ app: 1.6, bold: 1.0, soc: 1 }, { app: 1.0, bold: 0.55, soc: 1 }, { app: 1.0, bold: 1.6, soc: 1 }, { app: 1, bold: 1, soc: 1 }, { app: 1, bold: 1, soc: 1 }, { app: 1, bold: 1, soc: 1 }];

describe('personnalité des néons (traits stables, réactions modulées)', () => {
  it('le gourmand se précipite sur la nourriture avant les autres', () => {
    const { g, t } = bac(SIX); g.inv.flakes = 5; feedParticles(g, t, 'flakes', 70, 40);
    const first: number[] = t.fish.map(() => Infinity);
    run(g, t, 40, (s) => { t.fish.forEach((f, i) => { if (first[i] === Infinity && t.food.some((p) => Math.hypot(p.x - f.x, p.y - f.y) < 5)) first[i] = s; }); });
    const autres = first.slice(3).sort((a, b) => a - b)[1];   // médiane des trois moyens
    expect(first[0]).toBeLessThanOrEqual(autres); expect(first[0]).toBeLessThan(first[1]);
  });
  it('le timide reste près des plantes plus que les autres', () => {
    const { g, t } = bac(SIX); const plants = t.items.filter((i) => i.kind === 'plant'); expect(plants.length).toBeGreaterThan(1);
    const sum = t.fish.map(() => 0); let n = 0;
    run(g, t, 600, (s) => { if (s < 60) return; n++; t.fish.forEach((f, i) => { sum[i] += Math.min(...plants.map((p) => dist(f, { x: p.x, y: p.y + 8 }))); }); }, 1);
    const moy = sum.map((v) => v / n); const autres = (moy[2] + moy[3] + moy[4] + moy[5]) / 4;
    expect(moy[1]).toBeLessThan(autres * 0.8);
  });
  it('le curieux va voir un nouveau décor le premier, y reste plus que les autres ; le timide n’y va pas', () => {
    const { g, t } = bac(SIX); t.items = t.items.filter((i) => i.kind !== 'rock' && i.kind !== 'wood'); const n0 = t.items.length; addHardscape(g, t, 'dragon', 0, true); const rock = t.items[n0]; rock.x = 88; rock.since = NOW0;
    const hw = hardById(rock.def).sizes[rock.size].w * 0.55; const firstGo: number[] = t.fish.map(() => Infinity); const near = t.fish.map(() => 0); let n = 0;
    run(g, t, 200, (s) => {
      t.fish.forEach((f, i) => { if (f.cur === rock.uid && firstGo[i] === Infinity) firstGo[i] = s; });
      if (s >= 25) { n++; t.fish.forEach((f, i) => { if (dist(f, { x: rock.x, y: rock.y + 8 }) < hw + 16) near[i]++; }); }
    });
    expect(firstGo[2]).toBeLessThan(25);                                           // le curieux part après ~20 s
    expect(firstGo[2]).toBeLessThan(Math.min(firstGo[3], firstGo[4], firstGo[5]));  // avant les moyens (~56 s)
    expect(firstGo[1]).toBe(Infinity);                                             // le timide ne vient jamais voir
    const frac = near.map((v) => v / n); expect(frac[2]).toBeGreaterThan(frac[1]); expect(frac[2]).toBeGreaterThan((frac[3] + frac[4] + frac[5]) / 3);
  });
  it('la faim et le stress modulent la réaction sans toucher aux traits', () => {
    const { g, t } = bac(SIX); const avant = t.fish.map((f) => ({ ...f.traits }));
    const calme = effective(t.fish[3], 1), stresse = effective({ ...t.fish[3], stress: 80 } as Fish, 1), affame = effective(t.fish[3], 0);
    expect(stresse.bold).toBeLessThan(calme.bold); expect(stresse.soc).toBeGreaterThan(calme.soc); expect(affame.bold).toBeGreaterThan(calme.bold); expect(affame.app).toBeGreaterThan(calme.app);
    t.fish.forEach((f) => { f.stress = 90; }); run(g, t, 30, () => undefined);
    expect(t.fish.map((f) => f.traits)).toEqual(avant);
  });
  it('les traits sont dispersés à la naissance, sauvegardés avec le poisson et une ancienne partie est étirée une seule fois', () => {
    seeded(3); const g = buildShowTank('fresh'); const t = activeTank(g);
    const fs = Array.from({ length: 60 }, () => makeFish(g, t, 'neon')); const sd = (k: 'app' | 'bold' | 'soc') => { const m = fs.reduce((s, f) => s + f.traits[k], 0) / fs.length; return Math.sqrt(fs.reduce((s, f) => s + (f.traits[k] - m) ** 2, 0) / fs.length); };
    for (const k of ['app', 'bold', 'soc'] as const) expect(sd(k)).toBeGreaterThan(0.2);
    const f = fs[0]; const copie = JSON.parse(JSON.stringify(f)) as Fish; expect(copie.traits).toEqual(f.traits); expect(copie.pers).toBe(true);
    const vieux = { traits: { bold: 1.1, soc: 0.9, app: 1, act: 1, aggr: 1 } } as Fish; widenOnce(vieux); const w1 = { ...vieux.traits }; widenOnce(vieux); expect(vieux.traits).toEqual(w1);
    expect(w1.bold).toBeGreaterThan(1.1); expect(w1.soc).toBeLessThan(0.9);
  });
});
