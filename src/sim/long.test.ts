import { describe, it, expect } from 'vitest';
import { simulate } from './game';
import { buildShowTank, simulateWithCare } from './preset';
import type { Game, Tank } from '../core/types';

const DAY = 86400;
/** Valeurs finies et physiquement possibles, sinon renvoie la liste des anomalies. */
function anomalies(g: Game): string[] {
  const bad: string[] = [];
  const range: Record<string, [number, number]> = { temp: [0, 45], alk: [0, 40], ca: [0, 1500], mg: [0, 2500], sal: [0, 60], o2: [0, 20], co2: [0, 200], tan: [0, 200], no2: [0, 200], no3: [0, 5000], po4: [0, 500], tannin: [0, 8.01], chlorine: [0, 20], ph: [3, 10.5], L: [0, 50000] };
  for (const t of g.tanks) {
    for (const [k, [lo, hi]] of Object.entries(range)) { const v = (t.water as unknown as Record<string, number>)[k]; if (!Number.isFinite(v) || v < lo || v > hi) bad.push(`${t.name}.water.${k}=${v}`); }
    for (const [k, v] of Object.entries(t.bio)) if (typeof v === 'number' && (!Number.isFinite(v) || v < 0)) bad.push(`${t.name}.bio.${k}=${v}`);
    for (const f of t.fish) for (const k of ['reserve', 'gut', 'stress', 'x', 'y', 'z', 'len'] as const) { const v = (f as unknown as Record<string, number>)[k]; if (typeof v === 'number' && !Number.isFinite(v)) bad.push(`fish ${f.sp}.${k}=${v}`); }
  }
  if (!Number.isFinite(g.money)) bad.push('money=' + g.money);
  return bad;
}
const alive = (t: Tank) => t.fish.filter((f) => f.state !== 'dead').length;

describe('simulation longue durée', () => {
  for (const kind of ['fresh', 'salt'] as const) {
    it(`${kind} : 365 jours réels hors ligne par blocs de 7 j, entretien automatique, sans valeur impossible`, () => {
      const g = buildShowTank(kind); const t = g.tanks[0];
      const start = alive(t); let t0 = Date.now();
      for (let w = 0; w < 52; w++) {
        simulateWithCare(g, 7 * DAY, t0, true); t0 += 7 * DAY * 1000;
        const a = anomalies(g); if (a.length) throw new Error(`semaine ${w + 1}: ` + a.slice(0, 6).join(', '));
      }
      const w = t.water;
      console.log(kind, '52 sem', { vivants: alive(t) + '/' + start, ph: w.ph.toFixed(2), no3: w.no3.toFixed(1), o2: w.o2.toFixed(1), temp: w.temp.toFixed(1), po4: w.po4.toFixed(2), sal: w.sal.toFixed(1) });
      expect(anomalies(g)).toEqual([]);
    }, 120_000);
  }

  it('absence de 7 jours puis 30 jours : plafonnée à 7 j, valeurs finies, rapide', () => {
    const g = buildShowTank('fresh'); const t = g.tanks[0];
    const a0 = performance.now(); const r = simulate(g, 30 * DAY, Date.now(), false); const ms = performance.now() - a0;
    expect(r.seconds).toBe(7 * DAY);
    expect(anomalies(g)).toEqual([]);
    console.log('rattrapage 7 j', ms.toFixed(0), 'ms, morts', r.deaths, 'vivants', alive(t));
    expect(ms).toBeLessThan(5000);
  });

  it('déterminisme : même graine aléatoire et même horloge = même état final', () => {
    const run = () => {
      let x = 12345; const orig = Math.random; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296;
      try { const g = buildShowTank('fresh'); simulate(g, 2 * DAY, 1_700_000_000_000, false); const w = g.tanks[0].water; return [w.temp, w.ph, w.no3, w.o2, g.tanks[0].fish.filter((f) => f.state !== 'dead').length]; }
      finally { Math.random = orig; }
    };
    const a = run(), b = run();
    console.log('déterminisme', a, b);
    expect(b).toEqual(a);
  });

  it('bac sans entretien 60 jours : se dégrade mais reste physiquement possible', () => {
    const g = buildShowTank('fresh'); let t0 = Date.now();
    for (let d = 0; d < 60; d += 7) { simulate(g, 7 * DAY, t0, false); t0 += 7 * DAY * 1000; }
    expect(anomalies(g)).toEqual([]);
    console.log('sans entretien 60j', { no3: g.tanks[0].water.no3.toFixed(0), ph: g.tanks[0].water.ph.toFixed(2), vivants: alive(g.tanks[0]) });
  }, 60_000);
});
