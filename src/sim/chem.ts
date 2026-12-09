import type { Water } from '../core/types';
import { clamp, lerp } from '../core/util';

/** Solubilité de l'O₂ (mg/L) à l'équilibre avec l'air. */
export function o2sat(T: number, S: number): number {
  const f = 14.652 - 0.41022 * T + 0.007991 * T * T - 0.000077774 * T * T * T;
  return Math.max(3, f * (1 - 0.0063 * S));
}
/** CO₂ dissous à l'équilibre avec l'air (mg/L). */
export const co2eq = (T: number) => 0.62 * Math.exp(-0.03 * (T - 25));

/** pH issu du système carbonate : pH = pK1 + log10([HCO3-]/[CO2]). */
export function calcPH(w: Pick<Water, 'alk' | 'co2' | 'sal' | 'tannin'>): number {
  const hco3 = Math.max(w.alk * 0.357, 0.005);          // mmol/L (≈ méq/L)
  const co2 = Math.max(w.co2 / 44, 0.0004);              // mmol/L
  const pK1 = lerp(6.35, 5.86, clamp(w.sal / 35, 0, 1));
  const ph = pK1 + Math.log10(hco3 / co2) - 0.45 * Math.min(w.tannin, 1.5);
  return clamp(ph, 3.5, 9.4);
}
/** Fraction d'ammoniac libre (NH3, toxique) dans l'azote ammoniacal total. */
export function nh3frac(T: number, pH: number): number {
  const pKa = 0.09018 + 2729.92 / (T + 273.15);
  return 1 / (1 + Math.pow(10, pKa - pH));
}
/** Dureté totale en °dGH depuis Ca et Mg (mg/L). */
export const gh = (w: Pick<Water, 'ca' | 'mg'>) => w.ca / 7.14 + w.mg / 4.34;
/** Densité (SG) depuis la salinité ‰ à 25°C environ. */
export const sg = (sal: number) => 1 + sal * 0.000745 + 0;
export const q10 = (T: number, ref = 25, q = 2) => Math.pow(q, (T - ref) / 10);
/** Facteur thermique cardinal des bactéries. */
export function tempFactor(T: number): number {
  if (T <= 4) return 0.02;
  if (T < 28) return clamp((T - 4) / 24, 0.02, 1) ** 1.4;
  if (T < 38) return 1 - (T - 28) / 12 * 0.8;
  return 0.1;
}
export const phFactor = (ph: number) => (ph >= 7.2 ? 1 : ph >= 6.0 ? 0.25 + 0.75 * (ph - 6.0) / 1.2 : Math.max(0.03, 0.25 * (ph - 4.5) / 1.5));

export const TAP = { temp: 15, alk: 6, ca: 52, mg: 11, no3: 2.3, po4: 0.12, chlorine: 0.6 };
export const SEA = { alk: 7.8, ca: 420, mg: 1300, sal: 35 };

export const no3ppm = (nN: number) => nN * 4.427;
export const no2ppm = (nN: number) => nN * 3.285;
export const nh3ppm = (tanN: number, T: number, ph: number) => tanN * nh3frac(T, ph) * 17 / 14;
export const nh4ppm = (tanN: number, T: number, ph: number) => tanN * (1 - nh3frac(T, ph)) * 18 / 14;

export function freshWater(L: number, temp: number, kind: 'fresh' | 'salt'): Water {
  const w: Water = kind === 'fresh'
    ? { temp, alk: TAP.alk, ca: TAP.ca, mg: TAP.mg, sal: 0.3, o2: o2sat(temp, 0), co2: 3, tan: 0, no2: 0, no3: TAP.no3, po4: TAP.po4, tannin: 0, chlorine: TAP.chlorine, ph: 7.6, L }
    : { temp, alk: SEA.alk, ca: SEA.ca, mg: SEA.mg, sal: SEA.sal, o2: o2sat(temp, 35), co2: 0.7, tan: 0, no2: 0, no3: 0.1, po4: 0.01, tannin: 0, chlorine: 0, ph: 8.2, L };
  w.ph = calcPH(w);
  return w;
}

/** Mélange de deux masses d'eau (concentrations pondérées par le volume). */
export function mixInto(w: Water, add: Partial<Water> & { L: number }) {
  const a = w.L, b = add.L, t = a + b;
  if (b <= 0) return;
  for (const k of ['temp', 'alk', 'ca', 'mg', 'sal', 'o2', 'co2', 'tan', 'no2', 'no3', 'po4', 'tannin', 'chlorine'] as const) {
    const v = add[k]; if (v === undefined) continue;
    w[k] = (w[k] * a + v * b) / t;
  }
  w.L = t;
}

/** Stœchiométrie CaCO₃ ↔ eau : dissoudre x mg/L de CaCO₃ ajoute x·40,08/100,09 mg/L de Ca et x/17,85 °dKH
 *  (1 mol de CaCO₃ = 1 mol de Ca et 2 équivalents d'alcalinité). Passer x < 0 pour la calcification. */
export function caco3Exchange(mgPerL: number): { dCa: number; dAlk: number } {
  return { dCa: mgPerL * 40.08 / 100.09, dAlk: mgPerL / 17.85 };
}
