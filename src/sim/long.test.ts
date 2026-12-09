import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { simulate, newGame, installSubstrate, addEquipment, fillTank, dose } from './game';
import { ACCEL, setTimeScale } from '../core/types';
import { buildShowTank, simulateWithCare } from './preset';
import type { Game, Tank } from '../core/types';

const DAY = 86400;
// Graine fixe : les pannes d'équipement et les maladies sont aléatoires ; sans graine un test pourrait échouer une fois sur N.
const realRandom = Math.random;
beforeEach(() => { let x = 20261208; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; });
afterEach(() => { Math.random = realRandom; });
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
      const realNow = Date.now; Date.now = () => 1_700_000_000_000;   // horloge figée : sinon la milliseconde de construction du bac change l'état
      let x = 12345; const orig = Math.random; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296;
      try { const g = buildShowTank('fresh'); simulate(g, 2 * DAY, 1_700_000_000_000, false); const w = g.tanks[0].water; return [w.temp, w.ph, w.no3, w.o2, g.tanks[0].fish.filter((f) => f.state !== 'dead').length]; }
      finally { Math.random = orig; Date.now = realNow; }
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

describe('temps réel (échelle 1:1)', () => {
  it('cycle de l’azote sans poisson : ammoniaque puis nitrites puis nitrates en semaines', () => {
    setTimeScale('real');
    try {
      const g = newGame('fresh', 'Réel'); g.money = 50000; g.xp = 5000; const t = g.tanks[0];
      installSubstrate(g, t, 'quartz', 5, 0.3);
      for (const id of ['canister4000', 'heater500', 'heater500', 'pump6000', 'led_fresh100']) addEquipment(g, t, id);
      fillTank(g, t, { conditioner: true, temp: 25, roPct: 0 });
      g.inv.nh4 = 1000; const t0 = Date.now(); let peakNO2 = 0, peakDay = 0, firstNO3 = -1;
      for (let d = 1; d <= 56; d++) {
        if (d % 2 === 1) dose(g, t, 'nh4', 2); // source d'ammoniaque tous les 2 jours (cycle sans poisson)
        simulate(g, DAY, t0 + (d - 1) * DAY * 1000, false);
        if (t.water.no2 > peakNO2) { peakNO2 = t.water.no2; peakDay = d; }
        if (firstNO3 < 0 && t.water.no3 > 5) firstNO3 = d;
        expect(anomalies(g)).toEqual([]);
      }
      console.log('cycle 1:1', { pic_nitrites: peakNO2.toFixed(2) + ' à J' + peakDay, jour_no3_sup5: 'J' + firstNO3, tan: t.water.tan.toFixed(2), no2: t.water.no2.toFixed(2), no3: t.water.no3.toFixed(1), aob: t.bio.aob.toFixed(0) });
      expect(peakNO2).toBeGreaterThan(0.2);
    } finally { setTimeScale('fast'); }
  }, 60_000);

  it('bac peuplé entretenu : 28 jours réels, chimie stable et au moins 85 % des poissons vivants', () => {
    setTimeScale('real');
    try {
      const g = buildShowTank('fresh'); const t = g.tanks[0]; const start = alive(t);
      simulateWithCare(g, 28 * DAY, Date.now(), true);
      const w = t.water;
      console.log('peuplé 1:1 28 j', { vivants: alive(t) + '/' + start, ph: w.ph.toFixed(2), kh: w.alk.toFixed(1), temp: w.temp.toFixed(1), no3: w.no3.toFixed(1), o2: w.o2.toFixed(1) });
      expect(anomalies(g)).toEqual([]);
      expect(w.ph).toBeGreaterThan(6.2); expect(w.ph).toBeLessThan(7.8);
      expect(Math.abs(w.temp - 25)).toBeLessThan(1.5);
      expect(alive(t)).toBeGreaterThanOrEqual(Math.floor(start * 0.85));
    } finally { setTimeScale('fast'); }
  }, 60_000);
});

describe('temps hybride ×6 (Master Prompt V2 §04)', () => {
  it('absence de 90 jours réels sans plafond : durée complète rattrapée, valeurs finies, rapide', () => {
    setTimeScale('hybrid');
    try {
      const g = buildShowTank('fresh'); const t = g.tanks[0]; const start = alive(t);
      const a0 = performance.now(); const r = simulate(g, 90 * DAY, Date.now(), false); const ms = performance.now() - a0;
      console.log('hybride 90 j sans soin', { ms: Math.round(ms), morts: r.deaths, vivants: alive(t) + '/' + start, no3: t.water.no3.toFixed(0), ph: t.water.ph.toFixed(2) });
      expect(r.seconds).toBe(90 * DAY);
      expect(anomalies(g)).toEqual([]);
      expect(ms).toBeLessThan(15_000);
    } finally { setTimeScale('fast'); }
  }, 60_000);

  it('l’ancienne échelle accélérée garde son plafond de 7 jours (compatibilité)', () => {
    setTimeScale('fast');
    const g = buildShowTank('fresh');
    expect(simulate(g, 30 * DAY, Date.now(), false).seconds).toBe(7 * DAY);
  });

  /** Cycle sans poisson : même apport d'ammoniaque par heure d'AQUARIUM, quelle que soit l'échelle. Retourne le jour d'aquarium du premier pic de nitrates. */
  const cycleDay = (scale: 'real' | 'hybrid') => {
    setTimeScale(scale);
    try {
      const k = ACCEL.bio;                                   // heures d'aquarium par heure réelle
      const g = newGame('fresh', 'Cycle'); g.money = 50000; g.xp = 5000; const t = g.tanks[0];
      installSubstrate(g, t, 'quartz', 5, 0.3);
      for (const id of ['canister4000', 'heater500', 'heater500', 'pump6000', 'led_fresh100']) addEquipment(g, t, id);
      fillTank(g, t, { conditioner: true, temp: 25, roPct: 0 });
      g.inv.nh4 = 1000; const t0 = Date.now(); const start3 = t.water.no3; let first = -1, peak = 0;
      const stepS = 3600 * 8 / k * 3;                        // 8 h d'aquarium × 3 = 1 dose (2 unités) toutes les 48 h d'aquarium
      for (let i = 0; i < 28 * 24 / 8 / 3 * 3 && first < 0; i++) {
        if (i % 3 === 0) dose(g, t, 'nh4', 2);
        simulate(g, stepS / 3, t0 + i * stepS / 3 * 1000, false);
        peak = Math.max(peak, t.water.no2);
        if (t.water.no3 > start3 + 5) first = (i + 1) * (stepS / 3) / 3600 * k / 24;
        expect(anomalies(g)).toEqual([]);
      }
      return { first, peak };
    } finally { setTimeScale('fast'); }
  };
  it('cohérence des horloges : même cycle de l’azote en jours d’aquarium à ×1 et à ×6 (à 35 % près)', () => {
    const a = cycleDay('real'), b = cycleDay('hybrid');
    console.log('cycle sans poisson (jours d’aquarium)', { x1: a.first.toFixed(1), x6: b.first.toFixed(1), pic_no2_x1: a.peak.toFixed(2), pic_no2_x6: b.peak.toFixed(2) });
    expect(a.first).toBeGreaterThan(0); expect(b.first).toBeGreaterThan(0);
    expect(Math.abs(a.first - b.first) / a.first).toBeLessThan(0.35);
    expect(b.peak).toBeGreaterThan(0.2);
  }, 120_000);

  it('bac peuplé entretenu : 28 jours réels (168 jours d’aquarium), valeurs possibles ; survie enregistrée, non réglée', () => {
    setTimeScale('hybrid');
    try {
      const g = buildShowTank('fresh'); const t = g.tanks[0]; const start = alive(t);
      simulateWithCare(g, 28 * DAY, Date.now(), true);
      const w = t.water;
      console.log('peuplé hybride 28 j', { vivants: alive(t) + '/' + start, morts: t.stats.deaths, ph: w.ph.toFixed(2), kh: w.alk.toFixed(1), temp: w.temp.toFixed(1), no3: w.no3.toFixed(1) });
      expect(anomalies(g)).toEqual([]);
      expect(alive(t)).toBeGreaterThan(0);
      expect(w.ph).toBeGreaterThan(5.5); expect(w.ph).toBeLessThan(8.2);
    } finally { setTimeScale('fast'); }
  }, 120_000);
});
