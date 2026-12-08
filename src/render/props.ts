import { clamp, mulberry32, lerp } from '../core/util';
import type { PlacedItem } from '../core/types';
import { hardById, plantById, type PlantDef } from '../data/materials';

const cache = new Map<string, { cv: HTMLCanvasElement; w: number; h: number }>();
const PXB = [2, 3, 4, 6, 8, 12];
const bucket = (ppc: number) => PXB.find((b) => b >= ppc) ?? 12;
const hex = (h: string) => { if (h[0] === 'r') { const m = h.match(/\d+/g)!; return [+m[0], +m[1], +m[2]]; } return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; };
const mix = (a: string, b: string, t: number) => { const A = hex(a), B = hex(b); return `rgb(${Math.round(lerp(A[0], B[0], t))},${Math.round(lerp(A[1], B[1], t))},${Math.round(lerp(A[2], B[2], t))})`; };
const shade = (h: string, k: number) => { const A = hex(h); return `rgb(${clamp(Math.round(A[0] * k), 0, 255)},${clamp(Math.round(A[1] * k), 0, 255)},${clamp(Math.round(A[2] * k), 0, 255)})`; };

export function hardSprite(it: PlacedItem, ppc: number) {
  const b = bucket(ppc);
  const key = `${it.def}|${it.size}|${it.seed % 5}|${b}`;
  let s = cache.get(key); if (s) return s;
  const h = hardById(it.def); const sz = h.sizes[it.size] ?? h.sizes[0];
  const W = Math.ceil(sz.w * b) + 8, H = Math.ceil(sz.h * b) + 8;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d')!;
  const rng = mulberry32(it.seed % 5 * 7919 + h.id.length);
  if (h.kind === 'rock') drawRock(c, h.id, h.pal, W, H, rng, b);
  else drawWood(c, h.pal, W, H, rng, b, h.id);
  s = { cv, w: W, h: H }; cache.set(key, s); if (cache.size > 90) cache.delete(cache.keys().next().value!);
  return s;
}

function drawRock(c: CanvasRenderingContext2D, id: string, pal: string[], W: number, H: number, rng: () => number, b: number) {
  const m = 4, cx = W / 2, base = H - m, rx = W / 2 - m, ry = H - m * 2;
  const pts: [number, number][] = [];
  if (id === 'slate') {
    const sk = (rng() - 0.5) * 0.12 * W;
    pts.push([m, base], [m + sk, m + ry * 0.12], [cx * 0.6, m], [W - m - 6, m + ry * 0.08], [W - m, base]);
  } else {
    const n = 11;
    pts.push([m, base]);
    for (let i = 1; i < n; i++) {
      const a = Math.PI * i / n;
      const r = 0.82 + rng() * 0.22;
      pts.push([cx - Math.cos(a) * rx * r, base - Math.sin(a) * ry * (0.72 + rng() * 0.3)]);
    }
    pts.push([W - m, base]);
  }
  const path = new Path2D(); path.moveTo(pts[0][0], pts[0][1]); for (const p of pts) path.lineTo(p[0], p[1]); path.closePath();
  c.save(); c.clip(path);
  const g = c.createLinearGradient(0, 0, W * 0.6, H);
  g.addColorStop(0, pal[2]); g.addColorStop(0.5, pal[0]); g.addColorStop(1, pal[1]);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // facettes
  for (let i = 0; i < 9; i++) {
    const a = pts[Math.floor(rng() * pts.length)], bb = pts[Math.floor(rng() * pts.length)], d = pts[Math.floor(rng() * pts.length)];
    c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(bb[0], bb[1]); c.lineTo(d[0], d[1]); c.closePath();
    const lit = (a[1] + bb[1] + d[1]) / 3 < H * 0.45 ? 1.18 : 0.82;
    c.fillStyle = shade(pal[0], lit * (0.9 + rng() * 0.2)); c.globalAlpha = 0.28; c.fill();
  }
  c.globalAlpha = 1;
  if (id === 'dragon' || id === 'seiryu') {
    c.strokeStyle = id === 'seiryu' ? 'rgba(235,238,240,0.5)' : 'rgba(40,30,20,0.35)'; c.lineWidth = Math.max(1, b * 0.25);
    for (let i = 0; i < 6; i++) { c.beginPath(); let x = rng() * W, y = rng() * H; c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (rng() - 0.5) * W * 0.22; y += (rng() - 0.3) * H * 0.14; c.lineTo(x, y); } c.stroke(); }
  }
  if (id === 'lava' || id === 'liverock' || id === 'dryrock') {
    for (let i = 0; i < 26; i++) { const x = rng() * W, y = rng() * H, r = (0.6 + rng() * 1.6) * b * 0.5; c.fillStyle = id === 'lava' ? 'rgba(20,10,8,0.55)' : 'rgba(90,70,60,0.35)'; c.beginPath(); c.ellipse(x, y, r, r * 0.7, 0, 0, 7); c.fill(); }
  }
  if (id === 'liverock') {
    for (let i = 0; i < 30; i++) { const x = rng() * W, y = rng() * H * 0.9; const r = (1 + rng() * 2.4) * b * 0.4; c.fillStyle = ['rgba(220,90,150,0.7)', 'rgba(150,80,190,0.6)', 'rgba(80,170,90,0.55)', 'rgba(230,140,170,0.6)'][Math.floor(rng() * 4)]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  }
  // lumière haut-gauche et ombre basse
  const hl = c.createLinearGradient(0, 0, W, H); hl.addColorStop(0, 'rgba(255,255,255,0.22)'); hl.addColorStop(0.5, 'rgba(255,255,255,0)'); hl.addColorStop(1, 'rgba(0,0,0,0.38)');
  c.fillStyle = hl; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { c.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.14)'; c.fillRect(rng() * W, rng() * H, 1, 1); }
  c.restore();
  c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = Math.max(1, b * 0.18); c.stroke(path);
}

function drawWood(c: CanvasRenderingContext2D, pal: string[], W: number, H: number, rng: () => number, b: number, id: string) {
  const m = 6;
  const horizontal = id === 'driftwood';
  type Seg = { x: number; y: number; w: number };
  const branches: Seg[][] = [];
  const grow = (x: number, y: number, ang: number, len: number, w: number, depth: number) => {
    const seg: Seg[] = [{ x, y, w }];
    const n = 9; let a = ang;
    for (let i = 1; i <= n; i++) {
      a += (rng() - 0.5) * 0.55; x += Math.cos(a) * len / n; y += Math.sin(a) * len / n;
      seg.push({ x, y, w: w * (1 - 0.72 * i / n) });
      if (depth < 2 && i > 3 && i < n - 1 && rng() < 0.34) grow(x, y, a + (rng() < 0.5 ? -1 : 1) * (0.5 + rng() * 0.7), len * (0.5 + rng() * 0.25), w * (1 - 0.72 * i / n) * 0.7, depth + 1);
    }
    branches.push(seg);
  };
  const baseY = H - m;
  if (horizontal) grow(m + 8, baseY - H * 0.25, -0.1, W * 1.0, H * 0.2, 0);
  else {
    grow(W * 0.28, baseY - 2, -1.2, H * 1.15, H * 0.17, 0);
    grow(W * 0.55, baseY - 2, -1.95, H * 0.9, H * 0.14, 0);
    if (id === 'mopani') grow(W * 0.42, baseY - 2, -1.55, H * 0.8, H * 0.15, 0);
  }
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const s of branches) for (const p of s) { minX = Math.min(minX, p.x - p.w); maxX = Math.max(maxX, p.x + p.w); minY = Math.min(minY, p.y - p.w); maxY = Math.max(maxY, p.y + p.w); }
  const sx = (W - 2 * m) / (maxX - minX), sy = (H - 2 * m) / (maxY - minY);
  const tx = (x: number) => m + (x - minX) * sx, ty = (y: number) => m + (y - minY) * sy;
  const stroke = (col: string, k: number, ox: number, oy: number) => {
    c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const s of branches) for (let i = 1; i < s.length; i++) { c.lineWidth = Math.max(1.5, (s[i].w + s[i - 1].w) / 2 * k * Math.min(sx, sy)); c.beginPath(); c.moveTo(tx(s[i - 1].x) + ox, ty(s[i - 1].y) + oy); c.lineTo(tx(s[i].x) + ox, ty(s[i].y) + oy); c.stroke(); }
  };
  stroke('rgba(0,0,0,0.55)', 1.12, 1, 2);
  stroke(pal[1], 1.0, 0, 0);
  stroke(pal[0], 0.7, -b * 0.15, -b * 0.2);
  stroke(pal[2], 0.28, -b * 0.35, -b * 0.45);
  c.strokeStyle = 'rgba(20,10,5,0.45)'; c.lineWidth = Math.max(0.8, b * 0.12);
  for (const s of branches) for (let k = 0; k < 3; k++) { c.beginPath(); for (let i = 0; i < s.length; i++) { const p = s[i]; const off = (k - 1) * p.w * 0.25 * Math.min(sx, sy); i ? c.lineTo(tx(p.x) + off, ty(p.y)) : c.moveTo(tx(p.x) + off, ty(p.y)); } c.stroke(); }
}

// ───────── Plantes (dessin direct, animé)
interface Leaf { a: number; l: number; w: number; p: number; k: number }
const leafCache = new WeakMap<PlacedItem, Leaf[]>();
function leaves(it: PlacedItem, n: number): Leaf[] {
  let ls = leafCache.get(it);
  if (!ls || ls.length < n) {
    const r = mulberry32(it.seed); ls = [];
    for (let i = 0; i < 30; i++) ls.push({ a: (r() - 0.5) * 2, l: 0.55 + r() * 0.45, w: 0.7 + r() * 0.6, p: r() * 6.28, k: r() });
    leafCache.set(it, ls);
  }
  return ls;
}

export function drawPlant(c: CanvasRenderingContext2D, it: PlacedItem, p: PlantDef, x: number, y: number, ppc: number, time: number, flow: number, light: number) {
  const bio = clamp(it.bio ?? 0.3, 0.05, 1.25);
  const H = p.maxH * bio * ppc;
  const sway = (0.025 + clamp(flow, 0, 14) * 0.012) * (1 + (it.seed % 3) * 0.1);
  const t = time * 0.001;
  const lf = leaves(it, 30);
  const col = (k: number) => mix(p.c[0], p.c[1], k * 0.8 + 0.1);
  const dim = 0.55 + 0.45 * clamp(light, 0, 1);
  c.save();
  c.globalAlpha = 0.97;
  switch (p.type) {
    case 'rosette': case 'epiphyte': {
      const n = Math.round(clamp(5 + bio * (p.type === 'epiphyte' ? 5 : 9), 5, 14));
      const broad = p.id === 'anubias' ? 0.5 : p.id === 'javafern' ? 0.16 : p.id === 'crypto' ? 0.24 : 0.2;
      for (let i = 0; i < n; i++) {
        const L = lf[i], ang = L.a * (p.type === 'epiphyte' ? 1.15 : 0.85) + Math.sin(t * 0.9 + L.p) * sway * 0.8;
        const len = H * (0.5 + L.l * 0.55);
        const tx = x + Math.sin(ang) * len, ty = y - Math.cos(ang) * len * 0.95;
        const nx = Math.cos(ang), ny = Math.sin(ang), wd = len * broad * L.w;
        const mxp = x + Math.sin(ang) * len * 0.5 - nx * 0, myp = y - Math.cos(ang) * len * 0.5;
        c.fillStyle = shade(col(L.k), dim * (0.85 + (i % 3) * 0.08)); c.beginPath(); c.moveTo(x, y);
        c.quadraticCurveTo(mxp - nx * wd, myp - ny * wd, tx, ty); c.quadraticCurveTo(mxp + nx * wd, myp + ny * wd, x, y); c.fill();
        c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = Math.max(0.6, ppc * 0.08); c.beginPath(); c.moveTo(x, y); c.lineTo(tx, ty); c.stroke();
      }
      break;
    }
    case 'grass': {
      const n = Math.round(clamp(6 + bio * 14, 6, 20));
      c.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const L = lf[i], bx = x + (L.a * 0.22) * ppc * 5;
        const len = H * (0.55 + L.l * 0.5);
        const sw = Math.sin(t * 0.8 + L.p + len * 0.01) * sway * len * 0.6 + L.a * len * 0.1;
        c.strokeStyle = shade(col(L.k), dim); c.lineWidth = Math.max(1.2, ppc * 0.5 * L.w);
        c.beginPath(); c.moveTo(bx, y); c.bezierCurveTo(bx + sw * 0.2, y - len * 0.35, bx + sw * 0.9, y - len * 0.7, bx + sw * 1.2, y - len); c.stroke();
      }
      break;
    }
    case 'stem': {
      const n = Math.round(clamp(2 + bio * 4, 2, 6));
      for (let i = 0; i < n; i++) {
        const L = lf[i], bx = x + L.a * ppc * 3.5; const len = H * (0.6 + L.l * 0.4);
        const segs = 9; let px = bx, py = y;
        c.strokeStyle = shade(p.c[0], dim * 0.8); c.lineWidth = Math.max(1, ppc * 0.28);
        for (let s = 1; s <= segs; s++) {
          const u = s / segs;
          const sw = Math.sin(t * 0.9 + L.p - u * 2) * sway * len * 0.55 * u * u + L.a * len * 0.08 * u;
          const nx = bx + sw, ny = y - len * u;
          c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke();
          if (s > 1) {
            const ls = (p.id === 'cabomba' ? 0.26 : 0.17) * (1.1 - u * 0.5) * len;
            c.fillStyle = shade(col(u), dim * (0.9 + (s % 2) * 0.1));
            for (const side of [-1, 1]) { c.beginPath(); c.ellipse(nx + side * ls * 0.5, ny, ls * 0.55, ls * (p.id === 'cabomba' ? 0.18 : 0.3), side * 0.5 + Math.sin(t + s) * 0.1, 0, 7); c.fill(); }
          }
          px = nx; py = ny;
        }
      }
      break;
    }
    case 'carpet': {
      const wcm = Math.max(10, p.maxH * 4 * bio * 1.1);
      c.lineCap = 'round';
      const n = Math.round(clamp(wcm * 1.2, 10, 70));
      for (let i = 0; i < n; i++) {
        const L = lf[i % 30], bx = x + ((i / n) - 0.5) * wcm * ppc;
        const len = H * (0.6 + L.l * 0.5);
        c.strokeStyle = shade(col(L.k), dim); c.lineWidth = Math.max(0.8, ppc * 0.18);
        c.beginPath(); c.moveTo(bx, y); c.quadraticCurveTo(bx + Math.sin(t + L.p) * sway * len * 0.7, y - len * 0.6, bx + Math.sin(t * 1.1 + L.p) * sway * len, y - len); c.stroke();
      }
      break;
    }
    case 'alga-ball': {
      const r = Math.max(4, H * 0.5);
      c.fillStyle = 'rgba(40,120,50,0.35)'; c.beginPath(); c.arc(x, y - r * 0.8, r, 0, 7); c.fill();
      c.lineWidth = Math.max(0.8, ppc * 0.12);
      for (let i = 0; i < 38; i++) {
        const L = lf[i % 30], a1 = (L.p + i) % 6.28, a2 = a1 + 1.5 + L.l * 3;
        c.strokeStyle = shade(col((i % 7) / 7), dim); c.globalAlpha = 0.75;
        c.beginPath(); c.moveTo(x + Math.cos(a1) * r, y - r * 0.8 + Math.sin(a1) * r * 0.9);
        c.quadraticCurveTo(x + Math.sin(t * 0.7 + i) * r * 0.2, y - r * 0.8 + Math.cos(t * 0.6 + i) * r * 0.2, x + Math.cos(a2) * r, y - r * 0.8 + Math.sin(a2) * r * 0.9); c.stroke();
      }
      break;
    }
    case 'runner': {
      const wcm = p.maxH * 2.2 * bio; c.strokeStyle = shade(p.c[0], 0.7); c.lineWidth = Math.max(1, ppc * 0.25);
      c.beginPath(); c.moveTo(x - wcm * ppc / 2, y); c.lineTo(x + wcm * ppc / 2, y); c.stroke();
      const n = Math.round(clamp(5 + bio * 8, 5, 13));
      for (let i = 0; i < n; i++) {
        const L = lf[i], bx = x + ((i / (n - 1)) - 0.5) * wcm * ppc; const len = H * (0.5 + L.l * 0.6);
        const sw = Math.sin(t * 0.9 + L.p) * sway * len * 0.7;
        c.fillStyle = shade(col(L.k), dim); c.beginPath(); c.moveTo(bx, y); c.quadraticCurveTo(bx - len * 0.22 + sw * 0.5, y - len * 0.5, bx + sw, y - len); c.quadraticCurveTo(bx + len * 0.22 + sw * 0.5, y - len * 0.5, bx, y); c.fill();
      }
      break;
    }
  }
  c.restore();
}
export const plantDef = plantById;
