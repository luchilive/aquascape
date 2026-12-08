import { mulberry32 } from '../core/util';
import type { SpeciesDef } from '../data/species';
import { getFrame, type AtlasFrame } from './atlas';

export interface Sprite { cv: HTMLCanvasElement; w: number; h: number; u: number; x0: number; cy: number; atlas?: { id: string; variant: string; hue: number } }
const cache = new Map<string, Sprite>();
const BUCKETS = [40, 72, 120, 200, 320];

export function spriteFor(sp: SpeciesDef, hue: number, sex: 'm' | 'f', targetPx: number, dead = false): Sprite {
  const variant = sp.id === 'guppy' ? sex : 'default';
  const frame = getFrame('fish', sp.id, variant + (dead ? '-dead' : ''));
  if (frame) {
    const key = `atlas|${sp.id}|${variant}|${Math.round(hue * 12)}|${dead}`;
    let sprite = cache.get(key);
    if (!sprite) {
      sprite = { cv: tinted(frame, hue, sp.id), w: frame.w, h: frame.h, u: frame.bodyWidth ?? frame.w, x0: 0, cy: frame.cy, atlas: { id: sp.id, variant, hue } };
      cache.set(key, sprite);
      if (cache.size > 120) cache.delete(cache.keys().next().value!);
    }
    return sprite;
  }
  let px = BUCKETS[BUCKETS.length - 1];
  for (const b of BUCKETS) if (b >= targetPx) { px = b; break; }
  const hb = sp.id === 'guppy' ? Math.floor(hue * 6) : 0;
  const key = `${sp.id}|${sex}|${hb}|${px}|${dead ? 1 : 0}`;
  let s = cache.get(key);
  if (!s) { s = build(sp, hue, sex, px, dead); cache.set(key, s); if (cache.size > 120) cache.delete(cache.keys().next().value!); }
  return s;
}

function build(sp: SpeciesDef, hue: number, sex: 'm' | 'f', u: number, dead: boolean): Sprite {
  const L = sp.look;
  const hh = L.hgt * u;
  const finH = Math.max(L.dors?.h ?? 0, L.anal?.h ?? 0, L.pelv?.h ?? 0) * u;
  const tailSpan = L.tail.span * u;
  const pad = Math.ceil(u * 0.06);
  const W = Math.ceil(u * (1 + L.tail.len) + pad * 2);
  const H = Math.ceil(Math.max(hh + finH * 1.9, tailSpan * 1.15, u * 0.2) + pad * 2);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d')!;
  const x0 = pad, cy = H / 2;
  const rng = mulberry32(sp.id.length * 977 + Math.floor(hue * 1000));
  const peduncle = 0.17;
  const prof = (t: number) => {
    const b = L.belly;
    if (t <= b) return Math.pow(Math.sin((Math.PI / 2) * (t / b)), 0.55 + L.head * 0.8);
    const q = (t - b) / (1 - b);
    return peduncle + (1 - peduncle) * Math.pow(Math.cos((Math.PI / 2) * q), 0.9);
  };
  const topY = (t: number) => cy - hh * L.back * prof(t) * (L.flat ? 1.0 : 1);
  const botY = (t: number) => cy + hh * (1 - L.back) * (L.flat ? Math.min(1, prof(t) * 1.25) : prof(t));
  const X = (t: number) => x0 + t * u;
  const bodyPath = new Path2D();
  bodyPath.moveTo(X(0), cy + (L.jaw ? hh * 0.03 : 0));
  for (let i = 1; i <= 40; i++) { const t = i / 40; bodyPath.lineTo(X(t), topY(t)); }
  for (let i = 40; i >= 0; i--) { const t = i / 40; bodyPath.lineTo(X(t), botY(t)); }
  bodyPath.closePath();
  const tint = (col: string) => col;
  let finCol = L.cols.fin;
  let midCol = L.cols.mid, topCol = L.cols.top;
  if (sp.id === 'guppy') { finCol = `hsla(${hue * 360},85%,55%,0.78)`; if (sex === 'm') { midCol = `hsl(${(hue * 360 + 40) % 360},45%,62%)`; topCol = `hsl(${hue * 360},35%,42%)`; } }
  if (dead) { topCol = '#6a6a66'; midCol = '#9a9a96'; finCol = 'rgba(160,160,155,0.5)'; }
  const finGrad = (x1: number, x2: number) => { const g = c.createLinearGradient(x1, 0, x2, 0); g.addColorStop(0, finCol); g.addColorStop(1, 'rgba(255,255,255,0.12)'); return g; };

  // — nageoires (derrière le corps)
  const fins: Path2D[] = [];
  const dorsal = (a: number, b: number, h: number, sail?: boolean) => {
    const p = new Path2D(); const fh = h * u;
    p.moveTo(X(a), topY(a) + 1);
    if (sail) { p.quadraticCurveTo(X(a + (b - a) * 0.15), topY(a) - fh * 1.02, X(b - 0.02), topY(a) - fh * 1.05); p.lineTo(X(b), topY(b) + 1); }
    else { p.bezierCurveTo(X(a + (b - a) * 0.15), topY(a) - fh, X(a + (b - a) * 0.6), topY(a) - fh * 1.05, X(b), topY(b) + 1); }
    p.closePath(); return p;
  };
  const anal = (a: number, b: number, h: number) => {
    const p = new Path2D(); const fh = h * u;
    p.moveTo(X(a), botY(a) - 1);
    p.bezierCurveTo(X(a + (b - a) * 0.1), botY(a) + fh, X(a + (b - a) * 0.6), botY(a) + fh * 1.05, X(b), botY(b) - 1);
    p.closePath(); return p;
  };
  if (L.dors) fins.push(dorsal(L.dors.a, L.dors.b, L.dors.h, L.dors.sail));
  if (L.anal) fins.push(anal(L.anal.a, L.anal.b, L.anal.h));
  // queue
  const tl = L.tail; const tx = X(1) - 1; const tlen = tl.len * u; const sp2 = tl.span * u / 2; const bh = hh * peduncle * 0.5;
  const tail = new Path2D();
  tail.moveTo(tx, cy - bh);
  if (tl.type === 'fork') { tail.quadraticCurveTo(tx + tlen * 0.5, cy - sp2 * 0.9, tx + tlen, cy - sp2); tail.quadraticCurveTo(tx + tlen * 0.55, cy, tx + tlen, cy + sp2); tail.quadraticCurveTo(tx + tlen * 0.5, cy + sp2 * 0.9, tx, cy + bh); }
  else if (tl.type === 'lyre') { tail.quadraticCurveTo(tx + tlen * 0.4, cy - sp2 * 0.6, tx + tlen * 1.0, cy - sp2 * 1.15); tail.quadraticCurveTo(tx + tlen * 0.55, cy - sp2 * 0.1, tx + tlen * 0.62, cy); tail.quadraticCurveTo(tx + tlen * 0.55, cy + sp2 * 0.1, tx + tlen * 1.0, cy + sp2 * 1.15); tail.quadraticCurveTo(tx + tlen * 0.4, cy + sp2 * 0.6, tx, cy + bh); }
  else if (tl.type === 'fan') { tail.bezierCurveTo(tx + tlen * 0.5, cy - sp2 * 1.2, tx + tlen * 1.05, cy - sp2 * 0.8, tx + tlen, cy); tail.bezierCurveTo(tx + tlen * 1.05, cy + sp2 * 0.8, tx + tlen * 0.5, cy + sp2 * 1.2, tx, cy + bh); }
  else if (tl.type === 'round') { tail.bezierCurveTo(tx + tlen * 0.6, cy - sp2 * 1.1, tx + tlen * 1.0, cy - sp2 * 0.7, tx + tlen, cy); tail.bezierCurveTo(tx + tlen * 1.0, cy + sp2 * 0.7, tx + tlen * 0.6, cy + sp2 * 1.1, tx, cy + bh); }
  else { tail.lineTo(tx + tlen, cy - sp2); tail.quadraticCurveTo(tx + tlen * 1.05, cy, tx + tlen, cy + sp2); tail.lineTo(tx, cy + bh); }
  tail.closePath(); fins.push(tail);
  // pelviennes
  const pelvs: Path2D[] = [];
  if (L.pelv) {
    const p = new Path2D(); const a = L.pelv.a; const fh = L.pelv.h * u;
    p.moveTo(X(a), botY(a) - 2); p.quadraticCurveTo(X(a + 0.02), botY(a) + fh * 0.7, X(a + (L.pelv.long ? 0.16 : 0.07)), botY(a) + fh); p.quadraticCurveTo(X(a + 0.08), botY(a) + fh * 0.2, X(a + 0.1), botY(a) - 2); p.closePath(); pelvs.push(p);
  }
  c.save();
  c.fillStyle = finGrad(x0, x0 + u * (1 + tl.len)); c.globalAlpha = 0.92;
  for (const f of fins) c.fill(f);
  if (L.tail.c) { c.fillStyle = L.tail.c; c.globalAlpha = 0.9; c.fill(tail); }
  c.globalAlpha = 0.35; c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = Math.max(0.5, u * 0.004);
  for (let i = 0; i < 7; i++) { const t = i / 6; c.beginPath(); c.moveTo(tx, cy + (t - 0.5) * bh * 2); c.lineTo(tx + tlen * (0.8 + 0.2 * (1 - Math.abs(t - 0.5) * 2)), cy + (t - 0.5) * sp2 * 2 * 0.95); c.stroke(); }
  c.restore();
  for (const f of pelvs) { c.fillStyle = L.pelv?.c ?? finCol; c.globalAlpha = 0.85; c.fill(f); c.globalAlpha = 1; }

  // — corps
  const g = c.createLinearGradient(0, topY(L.belly), 0, botY(L.belly));
  g.addColorStop(0, topCol); g.addColorStop(0.45, midCol); g.addColorStop(1, dead ? '#cfcfc8' : L.cols.low);
  c.save(); c.fillStyle = g; c.fill(bodyPath); c.clip(bodyPath);
  for (const pat of L.pat ?? []) drawPattern(c, pat, { u, hh, cy, X, topY, botY, rng, L, finCol, dead });
  // brillance
  const shine = c.createLinearGradient(0, topY(L.belly), 0, cy);
  shine.addColorStop(0, 'rgba(255,255,255,0.28)'); shine.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = shine; c.fillRect(x0, topY(L.belly), u, cy - topY(L.belly));
  const sh = c.createLinearGradient(0, cy, 0, botY(L.belly)); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,10,30,0.22)');
  c.fillStyle = sh; c.fillRect(x0, cy, u, botY(L.belly) - cy);
  // écailles fines
  c.globalAlpha = 0.07; c.strokeStyle = '#000'; c.lineWidth = Math.max(0.5, u * 0.004);
  for (let i = 0; i < 12; i++) { const t = 0.12 + i * 0.07; c.beginPath(); c.arc(X(t), cy, hh * 0.55, -0.9, 0.9); c.stroke(); }
  c.restore();
  if (L.pat?.some((p) => p.t === 'bars' && p.o === 'full')) {
    c.save(); c.clip(fins[0] ?? new Path2D()); const bp = L.pat.find((p) => p.t === 'bars')!; c.fillStyle = bp.c; c.globalAlpha = 0.5;
    for (const xx of bp.xs!) c.fillRect(X(xx) - u * (bp.w ?? 0.06) / 2, 0, u * (bp.w ?? 0.06), H);
    c.restore();
    if (fins[1]) { c.save(); c.clip(fins[1]); c.fillStyle = bp.c; c.globalAlpha = 0.5; for (const xx of bp.xs!) c.fillRect(X(xx) - u * (bp.w ?? 0.06) / 2, 0, u * (bp.w ?? 0.06), H); c.restore(); }
  }
  c.strokeStyle = 'rgba(0,15,30,0.42)'; c.lineWidth = Math.max(0.6, u * 0.006); c.stroke(bodyPath);
  // pectorale
  if (!dead) {
    c.save(); c.globalAlpha = 0.45; c.fillStyle = 'rgba(235,245,255,0.8)';
    c.beginPath(); c.moveTo(X(0.27), cy + hh * 0.02); c.quadraticCurveTo(X(0.36), cy - hh * 0.12, X(0.43), cy + hh * 0.12); c.quadraticCurveTo(X(0.34), cy + hh * 0.1, X(0.27), cy + hh * 0.02); c.fill(); c.restore();
  }
  // barbillons / mâchoire
  if (L.barbels) { c.strokeStyle = 'rgba(70,55,35,0.8)'; c.lineWidth = Math.max(0.8, u * 0.008); c.beginPath(); c.moveTo(X(0.005), cy + hh * 0.12); c.lineTo(X(-0.04), cy + hh * 0.28); c.moveTo(X(0.01), cy + hh * 0.16); c.lineTo(X(-0.03), cy + hh * 0.34); c.stroke(); }
  if (L.jaw) { c.fillStyle = 'rgba(30,20,20,0.6)'; c.beginPath(); c.moveTo(X(0), cy + hh * 0.04); c.lineTo(X(0.12), cy + hh * 0.1); c.lineTo(X(0.01), cy + hh * 0.13); c.fill(); c.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 4; i++) c.fillRect(X(0.01 + i * 0.022), cy + hh * 0.07, u * 0.008, hh * 0.04); }
  // œil
  const er = Math.max(1.6, u * 0.022 + hh * 0.05);
  const ex = X(0.13 + L.head * 0.02), ey = cy - hh * 0.09;
  if (dead) { c.strokeStyle = '#222'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(ex - er, ey - er); c.lineTo(ex + er, ey + er); c.moveTo(ex + er, ey - er); c.lineTo(ex - er, ey + er); c.stroke(); }
  else {
    c.fillStyle = 'rgba(245,250,255,0.95)'; c.beginPath(); c.arc(ex, ey, er * 1.12, 0, 7); c.fill();
    c.fillStyle = L.cols.eye ?? '#0b1016'; c.beginPath(); c.arc(ex + er * 0.12, ey, er * 0.82, 0, 7); c.fill();
    c.fillStyle = '#05080c'; c.beginPath(); c.arc(ex + er * 0.18, ey, er * 0.5, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.arc(ex - er * 0.15, ey - er * 0.3, er * 0.24, 0, 7); c.fill();
  }
  void tint;
  return { cv, w: W, h: H, u, x0, cy };
}

interface PC { u: number; hh: number; cy: number; X: (t: number) => number; topY: (t: number) => number; botY: (t: number) => number; rng: () => number; L: SpeciesDef['look']; finCol: string; dead: boolean }
function drawPattern(c: CanvasRenderingContext2D, p: NonNullable<SpeciesDef['look']['pat']>[number], k: PC) {
  const { u, hh, cy, X, topY, botY, rng } = k;
  if (k.dead && p.t !== 'spots') return;
  switch (p.t) {
    case 'hstripe': {
      const a = p.a ?? 0.1, b = p.b ?? 0.9, y = cy + (p.y ?? 0) * hh, w = (p.w ?? 0.1) * hh * 2.2;
      c.save(); c.lineCap = 'round';
      c.strokeStyle = p.c; c.globalAlpha = 0.28; c.lineWidth = w * 2.2; c.beginPath(); c.moveTo(X(a), y); c.lineTo(X(b), y); c.stroke();
      c.globalAlpha = 0.95; c.lineWidth = w; c.beginPath(); c.moveTo(X(a), y); c.lineTo(X(b), y); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = w * 0.3; c.beginPath(); c.moveTo(X(a), y - w * 0.15); c.lineTo(X(b), y - w * 0.15); c.stroke(); c.restore(); break;
    }
    case 'rear': {
      const a = p.a ?? 0.5, y0 = cy + (p.y ?? 0) * hh;
      const gr = c.createLinearGradient(X(a - 0.03), 0, X(a + 0.1), 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, p.c);
      c.fillStyle = gr; c.fillRect(X(a - 0.03), y0, u * (1.1 - a), botY(0.5) - y0 + hh); break;
    }
    case 'bars': {
      const w = (p.w ?? 0.06) * u;
      for (const xx of p.xs ?? []) {
        if (p.o === 'edge') { c.fillStyle = '#16100c'; c.fillRect(X(xx) - w * 0.8, topY(0.5) - hh, w * 1.6, hh * 3); c.fillStyle = p.c; c.fillRect(X(xx) - w * 0.5, topY(0.5) - hh, w, hh * 3); }
        else { const gr = c.createLinearGradient(X(xx) - w / 2, 0, X(xx) + w / 2, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, p.c); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = p.o === 'soft' ? 0.5 : 0.92; c.fillStyle = p.o === 'soft' ? gr : p.c; c.fillRect(X(xx) - w / 2, topY(0.5) - hh, w, hh * 3); c.globalAlpha = 1; }
      }
      break;
    }
    case 'spots': {
      c.fillStyle = p.c;
      for (let i = 0; i < (p.n ?? 6); i++) { const t = (p.a ?? 0.2) + rng() * ((p.b ?? 0.9) - (p.a ?? 0.2)); const yy = cy + (rng() - 0.45) * hh * 0.8; c.beginPath(); c.arc(X(t), yy, (p.r ?? 0.02) * u * (0.7 + rng() * 0.6), 0, 7); c.fill(); }
      break;
    }
    case 'patch': {
      const px = X(p.x ?? 0.6), py = cy + (p.y ?? 0) * hh, r = (p.r ?? 0.15) * u;
      if (p.o === 'palette') {
        c.fillStyle = p.c; c.beginPath(); c.moveTo(X(0.3), cy - hh * 0.05); c.bezierCurveTo(X(0.45), cy - hh * 0.5, X(0.8), cy - hh * 0.3, X(0.98), cy - hh * 0.05); c.bezierCurveTo(X(0.8), cy + hh * 0.05, X(0.7), cy + hh * 0.35, X(0.55), cy + hh * 0.1); c.bezierCurveTo(X(0.45), cy + hh * 0.3, X(0.35), cy + hh * 0.2, X(0.3), cy - hh * 0.05); c.fill();
      } else { c.fillStyle = p.c; c.beginPath(); c.moveTo(px - r * 0.6, py - r * 0.8); c.lineTo(px + r * 1.0, py - r * 0.2); c.lineTo(px - r * 0.2, py + r * 0.9); c.closePath(); c.fill(); }
      break;
    }
    case 'ocelli': {
      const px = X(p.x ?? 0.8), py = cy + (p.y ?? 0) * hh, r = (p.r ?? 0.08) * u;
      c.fillStyle = p.c; c.beginPath(); c.arc(px, py, r * 1.3, 0, 7); c.fill(); c.fillStyle = '#17120c'; c.beginPath(); c.arc(px, py, r * 0.7, 0, 7); c.fill(); break;
    }
  }
}
const tintCache = new Map<string, HTMLCanvasElement>();
function tinted(frame: AtlasFrame, hue: number, id: string): HTMLCanvasElement {
  const hb = Math.round(hue * 12);
  const key = `${id}|${frame.x}|${frame.y}|${hb}`;
  const hit = tintCache.get(key); if (hit) return hit;
  const cv = document.createElement('canvas'); cv.width = frame.w; cv.height = frame.h;
  const c = cv.getContext('2d')!;
  c.drawImage(frame.image, frame.x, frame.y, frame.w, frame.h, 0, 0, frame.w, frame.h);
  const image = c.getImageData(0, 0, frame.w, frame.h), pixels = image.data;
  // Palette indices remain stable on disk. Shift saturated colour roles only;
  // preserve white bands, eyes, outlines and metallic neutral highlights.
  const a = (hb / 12 - .5) * (id === 'guppy' ? .6 : .14), cs = Math.cos(a), sn = Math.sin(a);
  for (let i = 0; i < pixels.length; i += 4) {
    if (!pixels[i + 3]) continue;
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
    if (Math.max(r, g, b) - Math.min(r, g, b) < 36 || Math.max(r, g, b) < 65) continue;
    const yy = .299 * r + .587 * g + .114 * b;
    const ii = .596 * r - .274 * g - .322 * b, qq = .211 * r - .523 * g + .312 * b;
    const u = ii * cs - qq * sn, v = ii * sn + qq * cs;
    pixels[i] = yy + .956 * u + .621 * v; pixels[i + 1] = yy - .272 * u - .647 * v; pixels[i + 2] = yy - 1.106 * u + 1.703 * v;
  }
  c.putImageData(image, 0, 0); tintCache.set(key, cv);
  if (tintCache.size > 240) tintCache.delete(tintCache.keys().next().value!);
  return cv;
}

export function drawFishSprite(ctx: CanvasRenderingContext2D, s: Sprite, x: number, y: number, scale: number, flip: boolean, pitch: number, phase: number, amp: number, alpha = 1, dead = false, ich = 0) {
  if (s.atlas) {
    const { id, variant, hue } = s.atlas;
    const n = dead ? 0 : Math.floor(phase / (Math.PI * 2) * 6);
    const frame = getFrame('fish', id, variant + (dead ? '-dead' : ''), n);
    if (frame) {
      const transform = ctx.getTransform();
      const k = Math.max(1, Math.round(scale * Math.hypot(transform.a, transform.b)));
      ctx.save();
      // Draw in art-pixel coordinates, snapping both placement and scale. The
      // atlas already contains the belly-up pose; never flip it a second time.
      ctx.setTransform(1, 0, 0, 1, Math.round(transform.a * x + transform.c * y + transform.e), Math.round(transform.b * x + transform.d * y + transform.f));
      ctx.scale(flip ? -k : k, k); ctx.globalAlpha *= alpha; ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tinted(frame, hue, id), -frame.cx, -frame.cy);
      if (ich > 0 && !dead) {
        const spots = getFrame('fish', id, variant + '-sick', n);
        if (spots) { ctx.globalAlpha *= Math.max(.25, Math.min(1, ich)); ctx.drawImage(spots.image, spots.x, spots.y, spots.w, spots.h, -spots.cx, -spots.cy, spots.w, spots.h); }
      }
      ctx.restore(); return;
    }
  }
  const N = 9;
  ctx.save();
  ctx.translate(x, y); if (flip) ctx.scale(-1, 1);
  ctx.rotate(dead ? Math.PI : (flip ? -pitch : pitch)); ctx.scale(scale, dead ? -scale : scale);
  ctx.globalAlpha = alpha;
  const sw = s.w / N;
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N;
    const sx = i * sw;
    const rel = Math.max(0, (sx + sw / 2 - s.x0) / (s.w - s.x0));
    const off = amp * Math.sin(phase - rel * 3.0) * rel * rel * s.u * 0.1;
    ctx.drawImage(s.cv, sx, 0, sw + 0.6, s.h, sx - s.x0 - s.u * 0.5 + 0 - 0, off - s.cy, sw + 0.6, s.h);
    void t;
  }
  ctx.restore();
}
