import { describe, it, expect } from 'vitest';
import { summarize, heapSlope, type SoakSample } from './soak';

const mk = (n: number, f: (i: number) => Partial<SoakSample>): SoakSample[] =>
  Array.from({ length: n }, (_, i) => ({ t: i * 60_000, fpsMin: 55, fpsAvg: 60, frameMaxMs: 20, heapMB: 100, saveKB: 40, tier: 3, errors: 0, ...f(i) }));

describe('analyse du test d’endurance', () => {
  it('24 h stables : pas de dérive, tas oscillant', () => {
    const xs = mk(1440, (i) => ({ heapMB: 100 + 8 * Math.sin(i / 7) }));
    const s = summarize(xs)!;
    expect(s.hours).toBeCloseTo(23.98, 1); expect(s.heapVerdict).toBe('stable'); expect(Math.abs(s.heapSlopeMBPerH!)).toBeLessThan(0.5);
  });
  it('fuite mémoire détectée : +20 Mo/h', () => {
    const xs = mk(1440, (i) => ({ heapMB: 100 + 20 * (i / 60) }));
    const s = summarize(xs)!; expect(heapSlope(xs)).toBeCloseTo(20, 0); expect(s.heapVerdict).toBe('croissance suspecte');
  });
  it('trop court pour conclure', () => { expect(summarize(mk(60, (i) => ({ heapMB: 100 + i })))!.heapVerdict).toBe('insuffisant'); });
  it('mémoire non mesurable (Safari) : on ne conclut pas', () => { expect(summarize(mk(1440, () => ({ heapMB: null })))!.heapVerdict).toBe('mesure indisponible'); });
  it('compte les changements de palier, les erreurs et garde le pire FPS', () => {
    const xs = mk(100, (i) => ({ tier: i < 40 ? 3 : i < 70 ? 2 : 3, fpsMin: i === 50 ? 9 : 55, errors: i > 80 ? 2 : 0 }));
    const s = summarize(xs)!; expect(s.tierChanges).toBe(2); expect(s.fpsMin).toBe(9); expect(s.errors).toBe(2);
  });
  it('vide', () => { expect(summarize([])).toBeNull(); });
});
