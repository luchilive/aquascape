import { describe, it, expect } from 'vitest';
import { coldwaveAt, heatwaveAt, envAt, simulate, activeTank, COLDWAVE } from './game';
import { buildShowTank } from './preset';
import { setTimeScale } from '../core/types';
const DAY = 86400000;
describe('vague de froid', () => {
  it('déterministe, en hiver seulement, jamais en même temps qu’une canicule, −5 °C sur la pièce', () => {
    let years = 0, withCold = 0;
    for (let y = 2030; y < 2130; y++) {
      years++; let n = 0, first = -1;
      for (let d = 0; d < 366; d++) { const ms = new Date(y, 0, 1 + d).getTime(); const c = coldwaveAt(ms); expect(c).toBe(coldwaveAt(ms)); if (c) { n++; if (first < 0) first = d; expect(c).toBe(COLDWAVE.sub); expect(heatwaveAt(ms)).toBe(0); } }
      if (n) { withCold++; expect(n).toBeGreaterThanOrEqual(COLDWAVE.minDays); expect(n).toBeLessThanOrEqual(COLDWAVE.minDays + COLDWAVE.extraDays); expect(first).toBeGreaterThanOrEqual(COLDWAVE.startMin - 1); expect(first).toBeLessThan(COLDWAVE.startMin + COLDWAVE.startSpan); }
    }
    expect(withCold / years).toBeGreaterThan(0.1); expect(withCold / years).toBeLessThan(0.4);
    const y = Array.from({ length: 100 }, (_, i) => 2030 + i).find((yy) => Array.from({ length: 80 }, (_, d) => coldwaveAt(new Date(yy, 0, 1 + d).getTime())).some(Boolean))!;
    const d0 = Array.from({ length: 80 }, (_, d) => d).find((d) => coldwaveAt(new Date(y, 0, 1 + d).getTime()) > 0)!; const ms = new Date(y, 0, 1 + d0, 12).getTime();
    expect(envAt(ms - DAY, true).cold ?? 0).toBe(0); expect(envAt(ms, true).room - envAt(ms - DAY, true).room).toBeCloseTo(-5, 0); expect(envAt(ms, true).cold).toBe(5);
  });
  it('un message au début et un à la fin, une seule fois chacun', () => {
    setTimeScale('hybrid'); const y = Array.from({ length: 100 }, (_, i) => 2030 + i).find((yy) => Array.from({ length: 80 }, (_, d) => coldwaveAt(new Date(yy, 0, 1 + d).getTime())).some(Boolean))!;
    const d0 = Array.from({ length: 80 }, (_, d) => d).find((d) => coldwaveAt(new Date(y, 0, 1 + d).getTime()) > 0)!;
    const g = buildShowTank('fresh'); let now = new Date(y, 0, 1 + d0 - 1, 12).getTime();
    const t = activeTank(g); let starts = 0, ends = 0, was = false, msgs = 0;
    for (let k = 0; k < 24; k++) { const L0 = g.log.length; simulate(g, 12 * 3600, now, true); now += 12 * 3600e3; const L = g.log.slice(Math.max(0, L0 - 0)); msgs += L.filter((l) => l.msg.startsWith('Vague de froid') || l.msg.startsWith('La vague de froid est terminée')).length; const c = !!t.coldwave; if (c && !was) starts++; if (!c && was) ends++; was = c; }
    expect(starts).toBe(1); expect(ends).toBe(1); expect(msgs).toBe(2);
  }, 60000);
});
