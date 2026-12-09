// Test d'endurance (24 h) : échantillons toutes les minutes, analyse de la dérive mémoire et des chutes de FPS.
export interface SoakSample { t: number; fpsMin: number; fpsAvg: number; frameMaxMs: number; heapMB: number | null; saveKB: number; tier: number; errors: number }
export interface SoakSummary {
  samples: number; hours: number;
  fpsMin: number; fpsP5: number; fpsMean: number; frameMaxMs: number;
  heapStartMB: number | null; heapEndMB: number | null; heapSlopeMBPerH: number | null; heapVerdict: 'stable' | 'croissance suspecte' | 'insuffisant' | 'mesure indisponible';
  tierChanges: number; errors: number; saveStartKB: number; saveEndKB: number;
}
const pct = (a: number[], p: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };

/** Pente par régression linéaire (MB par heure) sur la seconde moitié des échantillons (après la montée en charge initiale). */
export function heapSlope(xs: SoakSample[]): number | null {
  const pts = xs.slice(Math.floor(xs.length / 2)).filter((s) => s.heapMB !== null);
  if (pts.length < 10) return null;
  const n = pts.length, t0 = pts[0].t;
  const x = pts.map((p) => (p.t - t0) / 3.6e6), y = pts.map((p) => p.heapMB as number);
  const mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n;
  let num = 0, den = 0; for (let i = 0; i < n; i++) { num += (x[i] - mx) * (y[i] - my); den += (x[i] - mx) ** 2; }
  return den > 0 ? num / den : null;
}
export function summarize(xs: SoakSample[]): SoakSummary | null {
  if (!xs.length) return null;
  const hours = (xs[xs.length - 1].t - xs[0].t) / 3.6e6;
  const slope = heapSlope(xs); const has = xs.some((s) => s.heapMB !== null);
  const heaps = xs.filter((s) => s.heapMB !== null);
  // Un ramasse-miettes fait osciller le tas : seule une pente soutenue (> 5 Mo/h sur ≥ 4 h) est jugée suspecte.
  const verdict: SoakSummary['heapVerdict'] = !has ? 'mesure indisponible' : slope === null || hours < 4 ? 'insuffisant' : slope > 5 ? 'croissance suspecte' : 'stable';
  let tc = 0; for (let i = 1; i < xs.length; i++) if (xs[i].tier !== xs[i - 1].tier) tc++;
  return {
    samples: xs.length, hours, fpsMin: Math.min(...xs.map((s) => s.fpsMin)), fpsP5: pct(xs.map((s) => s.fpsAvg), 0.05),
    fpsMean: xs.reduce((a, s) => a + s.fpsAvg, 0) / xs.length, frameMaxMs: Math.max(...xs.map((s) => s.frameMaxMs)),
    heapStartMB: heaps[0]?.heapMB ?? null, heapEndMB: heaps[heaps.length - 1]?.heapMB ?? null, heapSlopeMBPerH: slope, heapVerdict: verdict,
    tierChanges: tc, errors: xs[xs.length - 1].errors, saveStartKB: xs[0].saveKB, saveEndKB: xs[xs.length - 1].saveKB,
  };
}
export const SOAK_KEY = 'aquascape.soak', SOAK_MAX = 2000;
export function loadSoak(): SoakSample[] { try { return JSON.parse(localStorage.getItem(SOAK_KEY) ?? '[]'); } catch { return []; } }
export function pushSoak(s: SoakSample) { try { const xs = loadSoak(); xs.push(s); while (xs.length > SOAK_MAX) xs.shift(); localStorage.setItem(SOAK_KEY, JSON.stringify(xs)); } catch { /* stockage plein : on perd l'échantillon, pas la partie */ } }
