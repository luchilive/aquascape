export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const sstep = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Distance normalisée hors d'un intervalle [lo,hi] : 0 dedans, 1 = une demi-largeur au-delà. */
export function outside(v: number, lo: number, hi: number): number {
  const w = Math.max((hi - lo) / 2, 0.0001);
  return v < lo ? (lo - v) / w : v > hi ? (v - hi) / w : 0;
}
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const rnd = Math.random;
export const rr = (a: number, b: number) => a + Math.random() * (b - a);
export function gauss(): number { let u = 0, v = 0; while (u === 0) u = Math.random(); while (v === 0) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
export const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
let _uid = Date.now() % 100000;
export const uid = (p = 'u') => `${p}${(_uid++).toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
export const fmt = (v: number, d = 1) => (Number.isFinite(v) ? v.toFixed(d) : '–');
/** Montant en euros pour un message : deux décimales, virgule française (ex. 49,30 €). */
export const fr2 = (v: number) => v.toFixed(2).replace('.', ',');
export const eur = (v: number) => `${Math.round(v).toLocaleString('fr-FR')} €`;
export const eur2 = (v: number) => `${v.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
export function hash(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
