import * as THREE from 'three';

export function rng(seed: number) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (x: number, y: number, z: number) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sm = (t: number) => t * t * (3 - 2 * t);
export function noise3(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); const xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), xf), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), xf), yf),
    l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), xf), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), xf), yf), zf) * 2 - 1;
}
export function fbm(x: number, y: number, z: number, oct = 4) { let a = 0.5, f = 1, s = 0; for (let i = 0; i < oct; i++) { s += a * noise3(x * f, y * f, z * f); f *= 2.03; a *= 0.5; } return s; }
export function ridged(x: number, y: number, z: number, oct = 4) { let a = 0.5, f = 1, s = 0; for (let i = 0; i < oct; i++) { s += a * (1 - Math.abs(noise3(x * f, y * f, z * f))); f *= 2.1; a *= 0.5; } return s; }
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Fusionne des géométries (positions, normales, couleurs et attributs optionnels). */
export function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const names = Object.keys(parts[0].attributes);
  const out = new THREE.BufferGeometry(); let vc = 0;
  for (const p of parts) vc += p.attributes.position.count;
  for (const n of names) {
    const sz = parts[0].attributes[n].itemSize; const arr = new Float32Array(vc * sz); let o = 0;
    for (const p of parts) { const a = p.attributes[n].array as ArrayLike<number>; for (let i = 0; i < a.length; i++) arr[o++] = a[i]; }
    out.setAttribute(n, new THREE.BufferAttribute(arr, sz));
  }
  const idx: number[] = []; let base = 0;
  for (const p of parts) { const ia = p.index!.array; for (let i = 0; i < ia.length; i++) idx.push(ia[i] + base); base += p.attributes.position.count; }
  out.setIndex(idx); return out;
}
