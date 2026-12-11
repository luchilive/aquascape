import { describe, it, expect } from 'vitest';
import { envAt, heatwaveAt, HEATWAVE, activeTank, simulate } from './game';
import { buildShowTank } from './preset';
import { setTimeScale } from '../core/types';
const days = (y: number) => Array.from({ length: 366 }, (_, i) => ({ d: i + 1, v: heatwaveAt(new Date(y, 0, i + 1, 12).getTime()) })).filter((x) => x.v > 0);
describe('canicule : événement extérieur rare, déterministe, sans double tirage', () => {
  it('même résultat à chaque lecture', () => { const t = new Date(2027, 5, 20, 9).getTime(); expect(heatwaveAt(t)).toBe(heatwaveAt(t)); expect(days(2030)).toEqual(days(2030)); });
  it('seulement en été, 4 à 9 jours, dans une minorité d’années', () => {
    let withWave = 0; const N = 200;
    for (let y = 2000; y < 2000 + N; y++) { const ds = days(y); if (!ds.length) continue; withWave++;
      expect(ds.length).toBeGreaterThanOrEqual(HEATWAVE.minDays); expect(ds.length).toBeLessThanOrEqual(HEATWAVE.minDays + HEATWAVE.extraDays);
      expect(ds[0].d).toBeGreaterThanOrEqual(HEATWAVE.startMin); expect(ds[ds.length - 1].d).toBeLessThan(HEATWAVE.startMin + HEATWAVE.startSpan + HEATWAVE.minDays + HEATWAVE.extraDays); }
    expect(withWave / N).toBeGreaterThan(0.2); expect(withWave / N).toBeLessThan(0.55);
  });
  it('relève la température de la pièce de la valeur prévue', () => {
    let y = 2026; while (!days(y).length) y++; const d = days(y)[0].d; const on = new Date(y, 0, d, 12).getTime(), off = new Date(y, 0, d - 20, 12).getTime();
    expect(envAt(on, true).heat).toBe(HEATWAVE.add); expect(envAt(off, true).heat ?? 0).toBe(0);
  });
  it('journal : un message au début et un à la fin, pas d’alerte répétée', () => {
    setTimeScale('hybrid'); const g = buildShowTank('fresh'); const t = activeTank(g); let y = 2026; while (!days(y).length) y++;
    let now = new Date(y, 0, days(y)[0].d - 2, 8).getTime(); for (let k = 0; k < 4 * 16; k++) { simulate(g, 6 * 3600, now, false); now += 6 * 3600e3; }
    expect(g.log.filter((l) => /Canicule :/.test(l.msg)).length).toBe(1); expect(g.log.filter((l) => /canicule est terminée/.test(l.msg)).length).toBe(1); expect(t.heatwave).toBe(false);
  });
});

import { checkup, forecast } from './vacation';
describe('canicule et mode vacances', () => {
  it('le panneau prévient d’une canicule annoncée pendant l’absence, et seulement alors', () => {
    let y = 2026; while (!days(y).length) y++; const g = buildShowTank('fresh'); const t = activeTank(g);
    const wave = new Date(y, 0, days(y)[0].d - 1, 8).getTime(), calm = new Date(y, 0, 15, 8).getTime();
    expect(checkup(g, t, 10, wave).some((f) => f.id === 'canicule')).toBe(true);
    expect(checkup(g, t, 10, calm).some((f) => f.id === 'canicule')).toBe(false);
  });
  it('la prévision signale la température maximale pendant une canicule', () => {
    setTimeScale('hybrid'); let y = 2026; while (!days(y).length) y++; const g = buildShowTank('fresh'); const t = activeTank(g);
    const f = forecast(g, t, 10, 2, new Date(y, 0, days(y)[0].d - 1, 8).getTime());
    const c = f.summary.find((x) => x.id === 'chaleur'); expect(c).toBeTruthy(); expect(f.runs[0].tempMax).toBeGreaterThan(26);
  });
});
