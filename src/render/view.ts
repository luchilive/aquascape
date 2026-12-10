import type { Fish, Game, PlacedItem, Tank } from '../core/types';
import { clamp, lerp, mulberry32 } from '../core/util';
import { eqById, foodById } from '../data/equipment';
import { hardById, plantById, substrateById } from '../data/materials';
import { speciesById } from '../data/species';
import { worldEvents } from '../sim/behave';
import { FX, FY, flowAt } from '../sim/flow';
import { fishMass } from '../sim/fish';
import { ambientLit, lamps, lampLevel } from '../sim/step';
import { derive, itemSize, waterHeight, floorAt } from '../sim/tank';
import { drawCabinetUnit, drawHose, drawInTank, drawLightFixture } from './equipdraw';
import { drawFishSprite, spriteFor } from './fishsprite';
import { drawPlant, hardSprite } from './props';
import { drawHardscapeAtlas } from './atlas-props';

export type Mode = 'view' | 'feed' | 'edit';
interface Rect { uid: string; x0: number; y0: number; x1: number; y1: number; z: number }
interface Bubble { x: number; y: number; z: number; r: number; v: number; ph: number }
interface Mote { x: number; y: number; z: number; s: number; ph: number }
interface Ripple { x: number; t: number; s: number }
const mixHex = (a: number[], b: number[], t: number) => `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;

export class TankView {
  canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D;
  W = 0; H = 0; dpr = 1; pixel = 3; pixelOverride = 0; pixelBias = 0;
  zoom = 4; camX = 80; camY = 40;
  mode: Mode = 'view'; tech = false; contemplation = false; overview = false;
  /** Mode fond d'écran « l'écran est l'aquarium » : la vue est recadrée à l'intérieur de la vitre (ni cadre, ni meuble, ni marge). */
  cover = false;
  selected: string | null = null;
  feeding = false; feedX = 0; pointerX = -1; pointerY = -1;
  topInset = 64; bottomInset = 120;
  onTapFish: (f: Fish, sx: number, sy: number) => void = () => {};
  onSelect: (uid: string | null) => void = () => {};
  onMoved: () => void = () => {};
  onWorld: (type: string) => void = () => {};
  moveItem: (uid: string, x: number, y: number, z: number) => void = () => {};
  rects: Rect[] = []; fishRects: { f: Fish; x: number; y: number; r: number }[] = [];
  private bg: HTMLCanvasElement | null = null;
  partCounts() { return { bubbles: this.bubbles.length, motes: this.motes.length, ripples: this.ripples.length }; }
  private bubbles: Bubble[] = []; private motes: Mote[] = []; private ripples: Ripple[] = [];
  private phase = new WeakMap<Fish, { ph: number; flip: boolean; pitch: number }>();
  private pointers = new Map<number, { x: number; y: number }>();
  private dragItem: { uid: string; lastX: number; lastY: number } | null = null;
  private downAt = { x: 0, y: 0, t: 0, moved: 0 };
  private pinch = { d: 0, z: 0 };
  private patterns = new Map<string, CanvasPattern>();
  private tankId = '';
  private lastRender = 0; fps = 60; private lowQ = false; private slow = 0;
  autoPan = 0; private autoDir = 1;
  quality: 'auto' | 'high' | 'low' = 'auto';

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.bindEvents();
  }
  resize() {
    // Pixel art : le bac est rendu en basse résolution (1 pixel d'art = `px` pixels CSS) puis agrandi sans lissage.
    const cw = this.canvas.clientWidth; const px = this.pixelOverride || Math.max(2, Math.min(8, (this.quality === 'low' ? 4 : cw >= 2400 ? 6 : cw >= 1300 ? 4 : 3) + this.pixelBias));
    const dpr = 1 / px; this.pixel = px;
    this.dpr = dpr; this.W = this.canvas.clientWidth; this.H = this.canvas.clientHeight;
    this.canvas.width = Math.round(this.W * dpr); this.canvas.height = Math.round(this.H * dpr);
    this.bg = null;
  }
  // ───────── caméra
  limits(t: Tank) {
    const D = derive(t); const lift0 = 0.16 * D.innerD;
    const fitW = this.W / (D.innerL + 14), fitH = (this.H - this.topInset - this.bottomInset) / (D.innerH + lift0 + 16);
    return { min: Math.min(fitW, fitH * 1.2), max: 16, fit: Math.min(fitW, fitH), lift0, D };
  }
  reset(t: Tank, overview = false) {
    const { min, max, fit, lift0, D } = this.limits(t);
    const portrait = this.H > this.W;
    const z0 = overview ? Math.min(min, fit) : (portrait ? Math.max(min, Math.min(fit * 1.7, (this.H - this.topInset - this.bottomInset) * 0.78 / (D.innerH + lift0))) : fit * 0.98);
    this.zoom = clamp(z0, min, max);
    this.camX = D.innerL / 2;
    const ymid = (D.innerH + lift0) * 0.45;
    const regionCenter = (this.topInset + (this.H - this.bottomInset)) / 2;
    this.camY = ymid - (this.H / 2 - regionCenter) / this.zoom;
    this.overview = overview; this.clampCam(t);
  }
  /** Zoom et centre qui remplissent tout l'écran avec l'intérieur du bac (recadrage, comme si l'écran était la vitre). */
  coverFit(t: Tank) {
    const { D, lift0 } = this.limits(t); const top = D.innerH + lift0 * 0.5;
    this.zoom = Math.min(16, Math.max(this.W / D.innerL, this.H / top));
    this.camX = D.innerL / 2; this.camY = top / 2; this.clampCam(t);
  }
  clampCam(t: Tank) {
    const { min, max, lift0, D } = this.limits(t);
    if (this.cover) {
      this.zoom = clamp(Math.max(this.zoom, this.W / D.innerL, this.H / (D.innerH + lift0 * 0.5)), min, 16);
      const vw = this.W / this.zoom, vh = this.H / this.zoom, top = D.innerH + lift0 * 0.5;
      this.camX = vw >= D.innerL ? D.innerL / 2 : clamp(this.camX, vw / 2, D.innerL - vw / 2);
      this.camY = vh >= top ? top / 2 : clamp(this.camY, vh / 2, top - vh / 2); return;
    }
    this.zoom = clamp(this.zoom, min, max);
    const vw = this.W / this.zoom, vh = this.H / this.zoom;
    const x0 = -6, x1 = D.innerL + 6;
    this.camX = vw >= x1 - x0 ? D.innerL / 2 : clamp(this.camX, x0 + vw / 2, x1 - vw / 2);
    const y0 = -(D.innerH * 0.55) - 12, y1 = D.innerH + lift0 + 26;
    this.camY = vh >= y1 - y0 ? (y0 + y1) / 2 : clamp(this.camY, y0 + vh / 2 - this.bottomInset / this.zoom * 0.5, y1 - vh / 2 + this.topInset / this.zoom * 0.5);
  }
  private bindEvents() {
    const cv = this.canvas;
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', (e) => this.down(e));
    cv.addEventListener('pointermove', (e) => this.move(e));
    const up = (e: PointerEvent) => this.up(e);
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') this.pointerX = -1; });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); if (!this.cur) return; const f = Math.exp(-e.deltaY * 0.0015); this.zoomAt(e.offsetX, e.offsetY, f); }, { passive: false });
  }
  private cur: Tank | null = null;
  private zoomAt(sx: number, sy: number, f: number) {
    const t = this.cur!; const wx = this.camX + (sx - this.W / 2) / this.zoom, wy = this.camY - (sy - this.H / 2) / this.zoom;
    this.zoom *= f; const { min, max } = this.limits(t); this.zoom = clamp(this.zoom, min, max);
    this.camX = wx - (sx - this.W / 2) / this.zoom; this.camY = wy + (sy - this.H / 2) / this.zoom; this.clampCam(t);
  }
  worldX(sx: number) { return this.camX + (sx - this.W / 2) / this.zoom; }
  private down(e: PointerEvent) {
    if (!this.cur) return; this.canvas.setPointerCapture(e.pointerId);
    const p = { x: e.offsetX, y: e.offsetY }; this.pointers.set(e.pointerId, p);
    this.pointerX = p.x; this.pointerY = p.y;
    this.downAt = { x: p.x, y: p.y, t: performance.now(), moved: 0 };
    if (this.pointers.size === 2) { const [a, b] = [...this.pointers.values()]; this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: this.zoom }; this.dragItem = null; this.feeding = false; return; }
    if (this.mode === 'feed') { this.feeding = true; this.feedX = this.worldX(p.x); return; }
    if (this.mode === 'edit') { const h = this.hit(p.x, p.y); if (h) { this.selected = h; this.onSelect(h); this.dragItem = { uid: h, lastX: p.x, lastY: p.y }; } }
  }
  private move(e: PointerEvent) {
    if (!this.cur) return; const p = this.pointers.get(e.pointerId);
    this.pointerX = e.offsetX; this.pointerY = e.offsetY;
    if (!p) return;
    const dx = e.offsetX - p.x, dy = e.offsetY - p.y; p.x = e.offsetX; p.y = e.offsetY;
    this.downAt.moved += Math.abs(dx) + Math.abs(dy);
    const t = this.cur;
    if (this.pointers.size >= 2) {
      const [a, b] = [...this.pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (this.pinch.d > 0) { this.zoom = this.pinch.z; this.zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / this.pinch.d); this.pinch = { d, z: this.zoom }; }
      this.camX -= dx / 2 / this.zoom; this.camY += dy / 2 / this.zoom; this.clampCam(t); return;
    }
    if (this.mode === 'feed' && this.feeding) { this.feedX = this.worldX(p.x); return; }
    if (this.dragItem) {
      const it = t.items.find((i) => i.uid === this.dragItem!.uid); if (!it) return;
      const D = derive(t); const lift0 = 0.16 * D.innerD; const ds = this.ds(it.z);
      const nx = it.x + dx / (this.zoom * ds);
      let ny = it.y, nz = it.z;
      const floorBound = it.kind !== 'equip' || ['floor'].includes(eqById(it.def).place);
      if (floorBound) nz = clamp(it.z + dy / (this.zoom * lift0), 0, 1); else ny = it.y - dy / (this.zoom);
      this.moveItem(it.uid, nx, ny, nz); this.onMoved(); return;
    }
    this.camX -= dx / this.zoom; this.camY += dy / this.zoom; this.clampCam(t); this.overview = false;
  }
  private up(e: PointerEvent) {
    const p = this.pointers.get(e.pointerId); this.pointers.delete(e.pointerId);
    if (this.pointers.size < 2) this.pinch.d = 0;
    if (!p) return;
    const quick = performance.now() - this.downAt.t < 450 && this.downAt.moved < 10;
    this.feeding = false; this.dragItem = null;
    if (quick && this.cur) {
      if (this.mode === 'feed') { this.feedX = this.worldX(p.x); this.feedTap = true; return; }
      const fh = this.fishRects.filter((r) => Math.hypot(r.x - p.x, r.y - p.y) < r.r + 10).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      if (this.mode !== 'edit' && fh) { this.onTapFish(fh.f, p.x, p.y); return; }
      const h = this.hit(p.x, p.y);
      if (this.mode === 'edit') { this.selected = h; this.onSelect(h); }
    }
  }
  feedTap = false;
  private hit(sx: number, sy: number): string | null {
    const rs = [...this.rects].sort((a, b) => b.z - a.z);
    for (const r of rs) if (sx >= r.x0 - 6 && sx <= r.x1 + 6 && sy >= r.y0 - 6 && sy <= r.y1 + 6) return r.uid;
    return null;
  }
  // ───────── projection
  ds(z: number) { return 0.9 + 0.22 * z; }
  private lift = 0;
  px(x: number) { return this.W / 2 + (x - this.camX) * this.zoom; }
  py(y: number, z: number) { return this.H / 2 - (y + (1 - z) * this.lift - this.camY) * this.zoom; }

  private makeBg() {
    const cv = document.createElement('canvas'); cv.width = Math.max(2, Math.round(this.W / 2)); cv.height = Math.max(2, Math.round(this.H / 2));
    const c = cv.getContext('2d')!; const W = cv.width, H = cv.height;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#031826'); g.addColorStop(1, '#01070d'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const r = mulberry32(42);
    for (let i = 0; i < 26; i++) {
      const x = r() * W, y = H * (0.25 + r() * 0.8), s = 28 + r() * 90, a = (r() - 0.5) * 1.4;
      c.save(); c.translate(x, y); c.rotate(a); c.scale(0.35, 1);
      const rg = c.createRadialGradient(0, 0, 0, 0, 0, s); const gl = r() < 0.6 ? '30,120,80' : '20,90,110';
      rg.addColorStop(0, `rgba(${gl},0.30)`); rg.addColorStop(1, `rgba(${gl},0)`); c.fillStyle = rg; c.beginPath(); c.arc(0, 0, s, 0, 7); c.fill(); c.restore();
    }
    this.bg = cv;
  }
  private pattern(key: string, make: () => HTMLCanvasElement): CanvasPattern {
    let p = this.patterns.get(key); if (!p) { p = this.ctx.createPattern(make(), 'repeat')!; this.patterns.set(key, p); } return p;
  }
  private grainCanvas(cols: string[], dark = 1): HTMLCanvasElement {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d')!;
    c.fillStyle = cols[0]; c.fillRect(0, 0, 128, 128); const r = mulberry32(7);
    for (let i = 0; i < 900; i++) { c.fillStyle = cols[Math.floor(r() * cols.length)]; const s = 1 + r() * 2.6; c.globalAlpha = 0.45 + r() * 0.5; c.beginPath(); c.ellipse(r() * 128, r() * 128, s, s * 0.75, r() * 3, 0, 7); c.fill(); }
    c.globalAlpha = 1; if (dark < 1) { c.fillStyle = `rgba(0,0,0,${1 - dark})`; c.fillRect(0, 0, 128, 128); }
    return cv;
  }

  render(g: Game, t: Tank, now: number, dt: number, hour: number) {
    const c = this.ctx; this.cur = t;
    if (t.id !== this.tankId) { this.tankId = t.id; this.reset(t); this.bubbles = []; this.ripples = []; this.motes = []; }
    // qualité adaptative
    const fpsNow = 1 / Math.max(0.001, dt); this.fps = lerp(this.fps, fpsNow, 0.05);
    if (this.quality === 'auto') { if (this.fps < 28) this.slow++; else this.slow = Math.max(0, this.slow - 1); this.lowQ = this.slow > 90; } else this.lowQ = this.quality === 'low';
    const D = derive(t); const w = t.water;
    this.lift = 0.16 * D.innerD;
    const sc = this.zoom, W = this.W, H = this.H;
    if (this.contemplation && this.zoom > this.limits(t).min * 1.15) { this.camX += this.autoDir * dt * 2.2 / 1; const vw = W / this.zoom; if (this.camX > D.innerL - vw / 2) this.autoDir = -1; if (this.camX < vw / 2) this.autoDir = 1; this.clampCam(t); }
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.imageSmoothingEnabled = false;
    if (!this.bg) this.makeBg();
    c.drawImage(this.bg!, 0, 0, W, H);
    this.rects = []; this.fishRects = [];
    const L = this.px(0), R = this.px(D.innerL);
    const wh = t.filled ? waterHeight(t) : 0;
    const top = this.py(D.innerH, 1), bot = this.py(0, 1), backBot = this.py(0, 0), backTop = this.py(D.innerH, 0);
    const glassPx = Math.max(4, t.dims.glass / 10 * sc);
    const lit = ambientLit(t, hour);
    const time = now;

    // — meuble technique
    this.drawCabinet(c, t, D, L, R, bot, sc, time);

    // — fond de l'aquarium (verre arrière)
    const bgGrad = c.createLinearGradient(0, backTop, 0, backBot);
    bgGrad.addColorStop(0, '#0a1a24'); bgGrad.addColorStop(1, '#050e15');
    c.fillStyle = bgGrad; c.fillRect(L, backTop, R - L, backBot - backTop);
    if (t.filled) {
      const surfB = this.py(wh, 0), surfF = this.py(wh, 1);
      const wc = t.waterType === 'salt' ? [[10, 120, 175], [3, 36, 84]] : [[14, 118, 140], [4, 44, 66]];
      const gTop = c.createLinearGradient(0, surfB, 0, backBot);
      let c0 = mixHex(wc[0], [110, 80, 30], clamp(w.tannin * 0.9, 0, 0.55)), c1 = mixHex(wc[1], [50, 36, 12], clamp(w.tannin * 0.8, 0, 0.5));
      gTop.addColorStop(0, c0); gTop.addColorStop(1, c1);
      c.fillStyle = gTop; c.fillRect(L, surfB, R - L, bot - surfB);
      if (w.tannin > 0.05) { c.fillStyle = `rgba(150,95,25,${clamp(w.tannin * 0.35, 0, 0.35)})`; c.fillRect(L, surfB, R - L, bot - surfB); }
      if (t.bio.algaeW > 0.04) { c.fillStyle = `rgba(60,150,30,${t.bio.algaeW * 0.55})`; c.fillRect(L, surfB, R - L, bot - surfB); }
      void surfF;
      this.drawRays(c, t, D, hour, time, wh, sc);
    }
    // — substrat
    this.drawSubstrate(c, t, D, L, R, sc);
    if (!t.filled) { this.drawItems(c, t, D, hour, time, 0, 1, true, 0); this.drawFrame(c, t, D, L, R, top, bot, backTop, glassPx, 0, lit, true, time); this.drawOverlays(c, t, D, hour, time); return; }

    // — bandes de profondeur
    const bands: [number, number, number][] = [[0, 0.34, 0.2], [0.34, 0.67, 0.1], [0.67, 1.01, 0]];
    const flowSp = (x: number, y: number) => flowAt(D.flow, D.innerL, D.innerH, x, y).sp;
    void flowSp;
    this.drawParticlesBack(c, t, D, dt, now, wh, sc);
    for (const [z0, z1, fog] of bands) {
      this.drawItems(c, t, D, hour, time, z0, z1, false, wh);
      this.drawFishBand(c, t, D, z0, z1, dt, now, lit);
      if (fog > 0) { c.fillStyle = t.waterType === 'salt' ? `rgba(4,60,110,${fog})` : `rgba(6,70,92,${fog})`; c.fillRect(L, this.py(wh, 0), R - L, bot - this.py(wh, 0)); }
    }
    this.drawFood(c, t, D, sc);
    this.drawParticlesFront(c, t, D, dt, now, wh, sc, hour);
    // — nuit
    const night = clamp(1 - lit, 0, 1);
    if (night > 0.02) { c.fillStyle = `rgba(2,10,34,${night * 0.55})`; c.fillRect(L, backTop, R - L, bot - backTop); }
    this.drawSurface(c, t, D, L, R, wh, sc, time, lit);
    this.drawFrame(c, t, D, L, R, top, bot, backTop, glassPx, wh, lit, false, time);
    this.drawOverlays(c, t, D, hour, time);
    void lampLevel;
  }

  // ───────── éléments
  private drawCabinet(c: CanvasRenderingContext2D, t: Tank, D: ReturnType<typeof derive>, L: number, R: number, bot: number, sc: number, time: number) {
    if (!t.cabinet) return;
    const ch = D.innerH * 0.4 * sc, pad = Math.max(6, 3 * sc);
    const y0 = bot + glassPx(t, sc) * 0.2 + pad * 0.4;
    c.fillStyle = '#10161b'; c.fillRect(L - pad, y0 - 2, R - L + 2 * pad, ch + pad);
    const wood = c.createLinearGradient(L - pad, 0, R + pad, 0); wood.addColorStop(0, '#2b2218'); wood.addColorStop(0.5, '#3a2d1f'); wood.addColorStop(1, '#2b2218');
    c.fillStyle = wood; c.fillRect(L - pad, y0, pad * 1.1, ch + pad * 0.8); c.fillRect(R - pad * 0.1, y0, pad * 1.1, ch + pad * 0.8);
    c.fillStyle = '#0a0f13'; c.fillRect(L + pad * 1.0, y0 + 2, R - L - pad * 1.9, ch - 2);
    { const x0 = L + pad * 1.0, w0 = R - L - pad * 1.9, step = Math.max(8, 9 * this.pixel); c.fillStyle = 'rgba(70,52,34,0.35)'; for (let x = x0 + step; x < x0 + w0; x += step) c.fillRect(x, y0 + 2, Math.max(2, this.pixel * 0.8), ch - 2); c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x0, y0 + 2, w0, Math.max(3, this.pixel * 2)); }
    c.fillStyle = wood; c.fillRect(L - pad, y0 + ch, R - L + 2 * pad, pad * 0.8);
    const floor = y0 + ch - 2;
    const units = t.items.filter((i) => i.kind === 'equip' && eqById(i.def).place === 'cabinet');
    const n = units.length; const span = R - L - pad * 3;
    let slotX = L + pad * 2.2;
    units.forEach((it) => {
      const def = eqById(it.def); const w = def.w * sc * 0.55 * (def.id === 'sump' ? 1.4 : 1); const cx = slotX + w / 2; slotX += w + pad * 1.2;
      const sizeScale = Math.min(1, span / Math.max(1, n * (def.w * sc * 0.7)));
      c.save(); c.translate(cx, floor); c.scale(sizeScale, sizeScale); c.translate(-cx, -floor);
      drawCabinetUnit(c, def, it.eq!, cx, floor, sc * 0.55, time);
      c.restore();
      const hh = Math.min(def.h * sc * 0.55, ch * 0.9);
      this.rects.push({ uid: it.uid, x0: cx - w / 2, x1: cx + w / 2, y0: floor - hh, y1: floor, z: 0 });
      if (def.kind === 'filter' || def.kind === 'chiller' || def.kind === 'uv') {
        const sx = this.px(it.x), surfY = this.py(Math.max(10, waterHeight(t) - 6), 0.1), inY = this.py(8, 0.1);
        drawHose(c, cx - 3, floor - hh, sx, surfY, sc * 0.5, 'rgba(18,22,28,0.95)', 0.8);
        if (def.kind === 'filter') drawHose(c, cx + 6, floor - hh, sx + 14 * sc, inY, sc * 0.5, 'rgba(18,22,28,0.95)', 0.6);
      }
      if (it.uid === this.selected) { c.strokeStyle = '#7ff'; c.setLineDash([6, 4]); c.lineWidth = 2; c.strokeRect(cx - w / 2 - 4, floor - hh - 4, w + 8, hh + 8); c.setLineDash([]); }
    });
  }

  private drawSubstrate(c: CanvasRenderingContext2D, t: Tank, D: ReturnType<typeof derive>, L: number, R: number, sc: number) {
    const df = D.floorDf, db = D.floorDb;
    const yF0 = this.py(0, 1), yF = this.py(df, 1), yB = this.py(db, 0), yB0 = this.py(0, 0);
    if (!t.substrate) {
      const gg = c.createLinearGradient(0, yB0, 0, yF0); gg.addColorStop(0, 'rgba(30,50,60,0.9)'); gg.addColorStop(1, 'rgba(120,150,160,0.35)');
      c.fillStyle = gg; c.fillRect(L, yB0, R - L, yF0 - yB0); return;
    }
    const sd = substrateById(t.substrate.def);
    const pat = this.pattern(sd.id, () => this.grainCanvas(sd.grain));
    const patD = this.pattern(sd.id + 'd', () => this.grainCanvas(sd.grain, 0.55));
    c.save();
    c.fillStyle = patD; c.fillRect(L, yB, R - L, yF - yB);       // surface (plus sombre au fond)
    const sg = c.createLinearGradient(0, yB, 0, yF); sg.addColorStop(0, 'rgba(0,10,20,0.55)'); sg.addColorStop(1, 'rgba(0,10,20,0.05)'); c.fillStyle = sg; c.fillRect(L, yB, R - L, yF - yB);
    c.fillStyle = pat; c.fillRect(L, yF, R - L, yF0 - yF);          // coupe avant
    const sg2 = c.createLinearGradient(0, yF, 0, yF0); sg2.addColorStop(0, 'rgba(255,255,255,0.08)'); sg2.addColorStop(1, 'rgba(0,0,0,0.35)'); c.fillStyle = sg2; c.fillRect(L, yF, R - L, yF0 - yF);
    // crête ondulée
    c.strokeStyle = 'rgba(255,255,255,0.14)'; c.lineWidth = 1; c.beginPath(); for (let x = 0; x <= D.innerL; x += 3) { const y = yF + Math.sin(x * 0.37) * 0.8 + Math.sin(x * 0.11) * 1.2; x ? c.lineTo(this.px(x), y) : c.moveTo(this.px(x), y); } c.stroke();
    // saletés
    const dirt = clamp(t.bio.detS / (Math.max(50, t.water.L) * 7), 0, 1);
    if (dirt > 0.03) { c.fillStyle = `rgba(80,55,28,${dirt * 0.55})`; c.fillRect(L, yB, R - L, yF - yB); const r = mulberry32(3); for (let i = 0; i < 90 * dirt; i++) { c.fillStyle = `rgba(95,70,35,${0.2 + dirt * 0.4})`; c.beginPath(); c.arc(L + r() * (R - L), yB + r() * (yF - yB), 1 + r() * 2, 0, 7); c.fill(); } }
    c.restore();
    void sc;
  }

  private itemsSorted(t: Tank) { return [...t.items].sort((a, b) => a.z - b.z); }
  private drawItems(c: CanvasRenderingContext2D, t: Tank, D: ReturnType<typeof derive>, hour: number, time: number, z0: number, z1: number, dry: boolean, wh: number) {
    const sc = this.zoom;
    const Lm = lamps(t, hour);
    for (const it of this.itemsSorted(t)) {
      if (it.z < z0 || it.z >= z1) {
        // les équipements « top / rim / cabinet » sont rangés dans la bande avant
        if (!(it.kind === 'equip' && z0 === 0.67 && ['top', 'rim'].includes(eqById(it.def).place))) { if (!(it.kind === 'equip' && eqById(it.def).place === 'top' && z0 === 0.67)) continue; }
      }
      if (it.kind === 'equip') {
        const def = eqById(it.def); if (def.place === 'cabinet') continue;
        if (def.place === 'top' && !(z0 === 0.67)) continue;
        if (def.place === 'rim' && !(z0 === 0.67)) continue;
        if (def.place !== 'top' && def.place !== 'rim' && (it.z < z0 || it.z >= z1)) continue;
      }
      const ds = this.ds(it.z); const ppc = sc * ds;
      const sx = this.px(it.x);
      if (it.kind === 'rock' || it.kind === 'wood') {
        const h = hardById(it.def); const s = h.sizes[it.size] ?? h.sizes[0];
        const bw = s.w * ppc, bh = s.h * ppc; const sy = this.py(it.y, it.z);
        const shadowW = bw * 0.55; c.fillStyle = 'rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(sx, sy, shadowW, Math.max(3, bh * 0.07), 0, 0, 7); c.fill();
        // atlas Blender pixelisé si disponible ; sinon rendu procédural historique
        if (!drawHardscapeAtlas(c, it.def, it.size, it.seed, sx, sy, ppc, it.flip)) {
          const sp = hardSprite(it, ppc * this.dpr);
          c.save(); c.translate(sx, sy); if (it.flip) c.scale(-1, 1);
          c.drawImage(sp.cv, -bw / 2 - 4 * ppc / Math.max(2, ppc), -bh - 3, bw + 8 * ppc / Math.max(2, ppc), bh + 6);
          c.restore();
        }
        if (t.filled && t.bio.algaeG > 0.2) { c.fillStyle = `rgba(70,150,40,${(t.bio.algaeG - 0.2) * 0.3})`; c.fillRect(sx - bw / 2, sy - bh, bw, bh); }
        this.rects.push({ uid: it.uid, x0: sx - bw / 2, x1: sx + bw / 2, y0: sy - bh, y1: sy, z: it.z });
        if (it.uid === this.selected && this.mode === 'edit') this.sel(c, sx - bw / 2, sy - bh, bw, bh);
      } else if (it.kind === 'plant') {
        const p = plantById(it.def); const sy = this.py(it.y, it.z);
        const par = Lm.length ? 1 : 0.35;
        const fl = t.filled ? flowAt(D.flow, D.innerL, D.innerH, it.x, it.y + 12).sp : 0;
        if (!t.filled && false) continue;
        drawPlant(c, it, p, sx, sy, ppc, time, fl, par);
        const hh = p.maxH * clamp(it.bio ?? 0.3, 0.05, 1.25) * ppc; const ww = Math.max(20, hh * 0.6);
        this.rects.push({ uid: it.uid, x0: sx - ww / 2, x1: sx + ww / 2, y0: sy - hh, y1: sy, z: it.z });
        if (it.uid === this.selected && this.mode === 'edit') this.sel(c, sx - ww / 2, sy - hh, ww, hh);
      } else {
        const def = eqById(it.def); const st = it.eq!; const sy = this.py(it.y, it.z);
        let rw = def.w * ppc, rh = def.h * ppc;
        if (def.kind === 'light') {
          const lvl = lampLevel(st.on_h ?? 8, st.off_h ?? 20, hour) * (st.on ? 1 : 0) * (st.power ?? 1);
          const yy = this.py(D.innerH + 2.5, 1); drawLightFixture(c, def, st, sx, yy, sc, lvl, time); rw = (def.len ?? 100) * sc; rh = 4 * sc;
          this.rects.push({ uid: it.uid, x0: sx - rw / 2, x1: sx + rw / 2, y0: yy - rh, y1: yy + rh, z: 2 });
          if (it.uid === this.selected && this.mode === 'edit') this.sel(c, sx - rw / 2, yy - rh, rw, rh * 2);
          continue;
        }
        if (def.kind === 'filter' && def.id !== 'sponge') {
          // sortie et aspiration visibles dans le bac
          const oy = this.py(Math.max(8, wh - 6), 0.08), iy = this.py(10, 0.08);
          c.strokeStyle = 'rgba(20,24,28,0.95)'; c.lineWidth = Math.max(3, sc * 1.0); c.lineCap = 'round';
          c.beginPath(); c.moveTo(sx, this.py(D.innerH + 4, 0.08)); c.lineTo(sx, oy); c.lineTo(sx + 6 * sc * (it.rot > 90 ? -1 : 1), oy); c.stroke();
          const ix = sx + 14 * sc; c.beginPath(); c.moveTo(ix, this.py(D.innerH + 4, 0.08)); c.lineTo(ix, iy); c.stroke();
          c.fillStyle = 'rgba(40,46,52,0.95)'; c.fillRect(ix - sc * 0.9, iy - 2, sc * 1.8, sc * 6);
          for (let k = 0; k < 4; k++) { c.fillStyle = 'rgba(8,10,12,0.9)'; c.fillRect(ix - sc * 0.9, iy - 2 + k * sc * 1.4, sc * 1.8, 1.2); }
          this.rects.push({ uid: it.uid, x0: sx - 14, x1: ix + 14, y0: this.py(D.innerH, 0.08), y1: iy + sc * 6, z: 0.08 });
          if (it.uid === this.selected && this.mode === 'edit') this.sel(c, sx - 14, oy - 10, ix - sx + 28, iy - oy + 40);
          continue;
        }
        drawInTank(c, def, st, it.rot, sx, sy, ppc, time);
        const box = Math.max(rw, rh, 16);
        this.rects.push({ uid: it.uid, x0: sx - box / 2, x1: sx + box / 2, y0: sy - box * (def.place === 'floor' ? 1 : 0.6), y1: sy + box * 0.5, z: it.z });
        if (it.uid === this.selected && this.mode === 'edit') { this.sel(c, sx - box / 2, sy - box * 0.6, box, box * 1.1); if (def.kind === 'pump') { c.strokeStyle = '#7ff'; c.lineWidth = 2; c.beginPath(); c.moveTo(sx, sy); const a = -it.rot * Math.PI / 180; c.lineTo(sx + Math.cos(a) * box * 1.4, sy + Math.sin(a) * box * 1.4); c.stroke(); } }
        void dry;
      }
    }
  }
  private sel(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
    c.save(); c.strokeStyle = '#7ff'; c.lineWidth = 2; c.setLineDash([7, 5]); c.lineDashOffset = -performance.now() / 60; c.strokeRect(x - 5, y - 5, w + 10, h + 10); c.restore();
  }

  private drawRays(c: CanvasRenderingContext2D, t: Tank, D: ReturnType<typeof derive>, hour: number, time: number, wh: number, sc: number) {
    const Lm = lamps(t, hour); if (!Lm.length) return;
    c.save(); c.globalCompositeOperation = 'lighter';
    const ys = this.py(wh, 0.5), yb = this.py(0, 0.5);
    for (const l of Lm) {
      if (l.level < 0.03) continue;
      const n = this.lowQ ? 3 : 6;
      for (let i = 0; i < n; i++) {
        const fx = (i + 0.5) / n; const x0 = this.px(l.cx - l.half * 0.8 + fx * l.half * 1.6);
        const sway = Math.sin(time / 2600 + i * 1.7 + l.cx) * 14 * sc * 0.1;
        const wTop = (6 + 4 * Math.sin(i * 2.3)) * sc * 0.7, lean = 22 * sc * 0.5 + sway;
        const g = c.createLinearGradient(x0, ys, x0 + lean, yb);
        const a = (0.07 + 0.03 * Math.sin(time / 1700 + i * 2.1)) * l.level;
        g.addColorStop(0, `rgba(190,240,255,${a})`); g.addColorStop(0.55, `rgba(140,210,240,${a * 0.5})`); g.addColorStop(1, 'rgba(100,180,220,0)');
        c.fillStyle = g; c.beginPath(); c.moveTo(x0 - wTop, ys); c.lineTo(x0 + wTop, ys); c.lineTo(x0 + lean + wTop * 4.2, yb); c.lineTo(x0 + lean - wTop * 4.2, yb); c.closePath(); c.fill();
      }
    }
    c.restore();
    void D;
  }

  private fishScreen(f: Fish) { const ds = this.ds(f.z); return { x: this.px(f.x), y: this.py(f.y, f.z), k: this.zoom * ds }; }
  private drawFishBand(c: CanvasRenderingContext2D, t: Tank, D: ReturnType<typeof derive>, z0: number, z1: number, dt: number, now: number, lit: number) {
    const list = t.fish.filter((f) => f.z >= z0 && f.z < z1).sort((a, b) => a.z - b.z);
    for (const f of list) {
      const sp = speciesById(f.sp); const s = this.fishScreen(f);
      if (s.x < -100 || s.x > this.W + 100) continue;
      let st = this.phase.get(f); if (!st) { st = { ph: Math.random() * 6, flip: f.vx < 0, pitch: 0 }; this.phase.set(f, st); }
      const dead = f.state === 'dead';
      const speed = Math.hypot(f.vx, f.vy);
      if (Math.abs(f.vx) > 0.8) st.flip = f.vx < 0;
      st.ph += dt * (4 + Math.min(14, speed / Math.max(1, f.len) * 1.6));
      const tp = clamp(Math.atan2(f.vy, Math.max(2, Math.abs(f.vx))), -0.6, 0.6); st.pitch += (tp - st.pitch) * 0.1;
      const pxLen = Math.max(f.len * s.k * 1.7, this.pixel * 8); // lisibilité pixel art : poissons agrandis, taille minimale en pixels d'art
      if (pxLen < 2) continue;
      const spr = spriteFor(sp, f.hue, f.sex, pxLen * this.dpr, dead);
      const scale = pxLen / spr.u;
      const amp = dead ? 0 : clamp(0.35 + speed / Math.max(1, f.len * 3.5), 0.3, 1.4) * (f.state === 'rest' ? 0.35 : 1);
      const alpha = (0.84 + 0.16 * f.z) * (dead ? 0.85 : 1) * (f.health < 40 ? 0.85 : 1);
      // ombre sur le sol pour poissons proches du fond
      drawFishSprite(c, spr, s.x, s.y, scale, st.flip, st.pitch, st.ph, amp, alpha, dead, f.disease?.id === 'ich' ? f.disease.sev : 0);
      if (f.disease && !dead && (!spr.atlas || f.disease.id !== 'ich')) this.drawSpots(c, f, s, pxLen, st.flip);
      this.fishRects.push({ f, x: s.x, y: s.y, r: Math.max(12, pxLen * 0.55) });
      if (f.state === 'rest' && lit < 0.2 && sp.noct < 0.5) { c.fillStyle = 'rgba(160,200,255,0.5)'; c.font = `${Math.max(9, pxLen * 0.25)}px sans-serif`; c.fillText('z', s.x + pxLen * 0.2, s.y - pxLen * 0.3 + Math.sin(now / 500 + f.id) * 2); }
    }
  }
  private drawSpots(c: CanvasRenderingContext2D, f: Fish, s: { x: number; y: number }, len: number, flip: boolean) {
    const r = mulberry32(f.id * 31); const n = Math.floor(f.disease!.sev * 14) + (f.disease!.id === 'finrot' ? 0 : 1);
    c.save(); c.translate(s.x, s.y); if (flip) c.scale(-1, 1);
    if (f.disease!.id === 'finrot') { c.fillStyle = 'rgba(255,255,255,0.28)'; c.beginPath(); c.ellipse(-len * 0.45, 0, len * 0.14, len * 0.1, 0, 0, 7); c.fill(); }
    else { c.fillStyle = 'rgba(255,255,255,0.92)'; for (let i = 0; i < n; i++) { c.beginPath(); c.arc((r() - 0.5) * len * 0.85, (r() - 0.5) * len * 0.22, Math.max(0.8, len * 0.014), 0, 7); c.fill(); } }
    c.restore();
  }
  private drawFood(c: CanvasRenderingContext2D, t: Tank, D: ReturnType<typeof derive>, sc: number) {
    for (const p of t.food) {
      const fd = foodById(p.kind); const x = this.px(p.x), y = this.py(p.y, p.z); const r = Math.max(1.1, fd.size * 0.06 * sc * this.ds(p.z) * 0.7);
      c.fillStyle = fd.id === 'frozen' ? 'rgba(210,90,80,0.95)' : fd.id === 'flakes' ? 'rgba(230,170,70,0.95)' : fd.id === 'nori' ? 'rgba(30,70,45,0.95)' : fd.id === 'wafer' ? 'rgba(120,90,50,0.95)' : 'rgba(150,100,60,0.95)';
      c.beginPath(); if (fd.id === 'flakes') c.ellipse(x, y, r * 1.5, r * 0.8, p.id % 3, 0, 7); else c.arc(x, y, r, 0, 7); c.fill();
    }
    void D;
  }

  private drawParticlesBack(c: CanvasRenderingContext2D, t: Tank, D: ReturnType<typeof derive>, dt: number, now: number, wh: number, sc: number) {
    const target = this.lowQ ? 25 : 60;
    while (this.motes.length < target) this.motes.push({ x: Math.random() * D.innerL, y: Math.random() * wh, z: Math.random(), s: 0.6 + Math.random() * 1.2, ph: Math.random() * 6 });
    const turb = clamp(t.bio.detW / Math.max(100, t.water.L) / 4, 0, 1) + t.bio.algaeW * 0.6;
    c.save();
    for (const m of this.motes) {
      const f = flowAt(D.flow, D.innerL, D.innerH, m.x, m.y);
      m.x += (f.vx * 0.5 + Math.sin(now / 3000 + m.ph) * 0.8) * dt; m.y += (f.vy * 0.5 - 0.15 + Math.cos(now / 3400 + m.ph) * 0.5) * dt;
      if (m.y < 2 || m.x < 0 || m.x > D.innerL || m.y > wh) { m.x = Math.random() * D.innerL; m.y = Math.random() * wh * 0.9 + 3; }
      if (m.z > 0.5) continue;
      c.fillStyle = `rgba(210,235,245,${0.16 + turb * 0.25})`; c.beginPath(); c.arc(this.px(m.x), this.py(m.y, m.z), m.s * 0.9 * (0.8 + m.z * 0.4), 0, 7); c.fill();
    }
    c.restore(); void sc;
  }
  private drawParticlesFront(c: CanvasRenderingContext2D, t: Tank, D: ReturnType<typeof derive>, dt: number, now: number, wh: number, sc: number, hour: number) {
    const turb = clamp(t.bio.detW / Math.max(100, t.water.L) / 4, 0, 1) + t.bio.algaeW * 0.6;
    for (const m of this.motes) { if (m.z <= 0.5) continue; c.fillStyle = `rgba(215,238,248,${0.2 + turb * 0.3})`; c.beginPath(); c.arc(this.px(m.x), this.py(m.y, m.z), m.s * (0.8 + m.z * 0.6), 0, 7); c.fill(); }
    // émetteurs de bulles
    for (const { item, def, st } of D.eq) {
      if (!st.on || st.broken === 'dead') continue;
      let rate = 0, x = item.x, y = item.y, zz = item.z, tiny = true;
      if (def.kind === 'co2' && (st.stock ?? 0) > 0 && lampLevel(st.on_h ?? 7.5, st.off_h ?? 18.5, hour) > 0.9) { rate = 10 * (st.power ?? 0.4); y = item.y - 2; }
      else if (def.id === 'sponge') { rate = 5; y = floorAt(t, item.z) + 22; tiny = false; }
      else if (def.kind === 'filter') { rate = 1.2; x = item.x + 3; y = Math.max(8, wh - 8); zz = 0.1; }
      else if (def.kind === 'pump') { rate = 0.4; }
      if (rate > 0 && this.bubbles.length < 160 && Math.random() < rate * dt) this.bubbles.push({ x: x + (Math.random() - 0.5) * 2, y, z: zz, r: tiny ? 0.18 + Math.random() * 0.2 : 0.3 + Math.random() * 0.4, v: 8 + Math.random() * 8, ph: Math.random() * 6 });
    }
    for (const ev of worldEvents.splice(0)) {
      this.onWorld(ev.type);
      if (ev.type === 'eat') { for (let i = 0; i < 2; i++) this.bubbles.push({ x: ev.x, y: ev.y, z: ev.z, r: 0.15, v: 10, ph: Math.random() * 6 }); }
      else if (ev.type === 'bite' || ev.type === 'burst') { for (let i = 0; i < 6; i++) this.bubbles.push({ x: ev.x, y: ev.y, z: ev.z, r: 0.2 + Math.random() * 0.3, v: 12 + Math.random() * 12, ph: Math.random() * 6 }); }
    }
    c.save(); c.lineWidth = 1;
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i]; b.y += b.v * dt; b.x += Math.sin(now / 400 + b.ph) * 2.2 * dt;
      if (b.y >= wh - 0.3) { this.ripples.push({ x: b.x, t: now, s: 0.5 }); this.bubbles.splice(i, 1); continue; }
      const x = this.px(b.x), y = this.py(b.y, b.z), r = Math.max(1, b.r * sc * this.ds(b.z));
      c.strokeStyle = 'rgba(220,245,255,0.6)'; c.fillStyle = 'rgba(180,225,245,0.12)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, Math.max(0.5, r * 0.25), 0, 7); c.fill();
    }
    c.restore();
    void D;
  }

  private drawSurface(c: CanvasRenderingContext2D, t: Tank, D: ReturnType<typeof derive>, L: number, R: number, wh: number, sc: number, time: number, lit: number) {
    const yF = this.py(wh, 1), yB = this.py(wh, 0);
    const wave = (x: number, k: number) => Math.sin(x * 0.045 + time / 700 * k) * 1.6 + Math.sin(x * 0.11 - time / 420 * k) * 0.8;
    const agit = D.flow.agitation;
    c.save();
    const sg = c.createLinearGradient(0, yB, 0, yF);
    sg.addColorStop(0, `rgba(170,225,245,${0.28 * (0.5 + lit * 0.5)})`); sg.addColorStop(1, `rgba(120,200,235,${0.5 * (0.5 + lit * 0.5)})`);
    c.fillStyle = sg; c.beginPath(); c.moveTo(L, yB);
    for (let x = 0; x <= D.innerL; x += 4) c.lineTo(this.px(x), yB + wave(x, 1) * (0.5 + agit));
    c.lineTo(R, yF); for (let x = D.innerL; x >= 0; x -= 4) c.lineTo(this.px(x), yF + wave(x + 40, 1.3) * (0.7 + agit) * 1.2);
    c.closePath(); c.fill();
    // éclats lumineux sur la surface
    c.strokeStyle = `rgba(230,250,255,${0.25 * lit})`; c.lineWidth = 1;
    for (let k = 0; k < 6; k++) { c.beginPath(); const yy = lerp(yB, yF, (k + 0.5) / 6); for (let x = 0; x <= D.innerL; x += 5) { const y = yy + Math.sin(x * 0.07 + time / 500 * (1 + k * 0.2) + k) * (1 + agit); x ? c.lineTo(this.px(x), y) : c.moveTo(this.px(x), y); } c.stroke(); }
    // arête avant (ménisque)
    c.strokeStyle = 'rgba(235,252,255,0.75)'; c.lineWidth = 1.6; c.beginPath(); for (let x = 0; x <= D.innerL; x += 4) { const y = yF + wave(x + 40, 1.3) * (0.7 + agit) * 1.2; x ? c.lineTo(this.px(x), y) : c.moveTo(this.px(x), y); } c.stroke();
    // ondes
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i]; const age = (time - r.t) / 1000; if (age > 2.2) { this.ripples.splice(i, 1); continue; }
      c.strokeStyle = `rgba(230,250,255,${0.55 * (1 - age / 2.2)})`; c.lineWidth = 1.2;
      c.beginPath(); c.ellipse(this.px(r.x), lerp(yB, yF, 0.65), (4 + age * 22) * sc * 0.25 * (r.s + 0.5), (1.5 + age * 6) * sc * 0.25 * (r.s + 0.5), 0, 0, 7); c.stroke();
    }
    c.restore();
  }
  addRipple(x: number) { this.ripples.push({ x, t: performance.now(), s: 1 }); }

  private drawFrame(c: CanvasRenderingContext2D, t: Tank, D: ReturnType<typeof derive>, L: number, R: number, top: number, bot: number, backTop: number, glassPx: number, wh: number, lit: number, dry: boolean, time: number) {
    c.save();
    // reflets sur la vitre avant
    const rg = c.createLinearGradient(L, backTop, R, bot); rg.addColorStop(0, 'rgba(255,255,255,0.10)'); rg.addColorStop(0.18, 'rgba(255,255,255,0.0)'); rg.addColorStop(0.55, 'rgba(255,255,255,0.0)'); rg.addColorStop(0.72, 'rgba(255,255,255,0.05)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = rg; c.fillRect(L, backTop, R - L, bot - backTop);
    if (!dry) {
      // film d'algues sur la vitre
      const a = t.bio.algaeG;
      if (a > 0.03) {
        const r = mulberry32(11); c.fillStyle = `rgba(70,140,40,${a * 0.5})`; c.fillRect(L, bot - (bot - backTop) * 0.12 * (0.4 + a), R - L, (bot - backTop) * 0.12 * (0.4 + a));
        c.fillRect(L, backTop, glassPx * 2.6 * a, bot - backTop); c.fillRect(R - glassPx * 2.6 * a, backTop, glassPx * 2.6 * a, bot - backTop);
        for (let i = 0; i < 60 * a; i++) { c.fillStyle = `rgba(80,150,45,${0.12 + a * 0.3})`; c.beginPath(); c.arc(L + r() * (R - L), bot - r() * (bot - backTop) * 0.7 * a - 2, 2 + r() * 6 * a, 0, 7); c.fill(); }
      }
      // air au-dessus de l'eau
      const yb = this.py(wh, 0);
      if (yb > backTop + 2) { c.fillStyle = 'rgba(6,16,24,0.45)'; c.fillRect(L, backTop, R - L, yb - backTop); }
    }
    // cadre
    const frameC = '#05090c';
    c.fillStyle = frameC; c.fillRect(L - glassPx, backTop - glassPx, glassPx, bot - backTop + glassPx * 1.4); c.fillRect(R, backTop - glassPx, glassPx, bot - backTop + glassPx * 1.4);
    c.fillRect(L - glassPx, bot, R - L + 2 * glassPx, glassPx * 1.4); c.fillRect(L - glassPx, backTop - glassPx, R - L + 2 * glassPx, glassPx);
    const edge = c.createLinearGradient(L - glassPx, 0, L, 0); edge.addColorStop(0, 'rgba(150,215,230,0.55)'); edge.addColorStop(1, 'rgba(60,140,160,0.25)');
    c.fillStyle = edge; c.fillRect(L - glassPx, backTop, glassPx, bot - backTop); const edge2 = c.createLinearGradient(R, 0, R + glassPx, 0); edge2.addColorStop(0, 'rgba(60,140,160,0.25)'); edge2.addColorStop(1, 'rgba(150,215,230,0.55)'); c.fillStyle = edge2; c.fillRect(R, backTop, glassPx, bot - backTop);
    c.strokeStyle = 'rgba(180,235,245,0.55)'; c.lineWidth = 1.2; c.strokeRect(L - glassPx + 0.5, backTop - glassPx + 0.5, R - L + 2 * glassPx - 1, bot - backTop + glassPx * 2.4 - 1);
    c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(L + 6, bot - 6, R - L - 12, 2);
    void top; void lit; void time;
    c.restore();
  }

  private drawOverlays(c: CanvasRenderingContext2D, t: Tank, D: ReturnType<typeof derive>, hour: number, time: number) {
    if (this.tech && t.filled) {
      const F = D.flow; const cw = D.innerL / FX, ch = D.innerH / FY;
      c.save();
      for (let j = 0; j < FY; j++) for (let i = 0; i < FX; i++) {
        const k = j * FX + i; const cx = (i + 0.5) * cw, cy = (j + 0.5) * ch;
        const x = this.px(cx), y = this.py(cy, 0.5); const sp = F.sp[k];
        if (sp < 2.0) { c.fillStyle = 'rgba(255,60,50,0.17)'; c.fillRect(this.px(i * cw), this.py((j + 1) * ch, 0.5), cw * this.zoom, ch * this.zoom); }
        const len = Math.min(cw * this.zoom * 0.9, 4 + sp * 0.9 * this.zoom * 0.12);
        const ang = Math.atan2(-F.vy[k], F.vx[k]);
        const mag = Math.hypot(F.vx[k], F.vy[k]);
        if (mag > 0.15) { c.strokeStyle = `rgba(${Math.round(120 + sp * 6)},${Math.round(230 - sp * 3)},255,${clamp(0.25 + sp * 0.04, 0.2, 0.9)})`; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); c.stroke(); c.beginPath(); c.arc(x + Math.cos(ang) * len, y + Math.sin(ang) * len, 1.8, 0, 7); c.fillStyle = c.strokeStyle; c.fill(); }
      }
      c.fillStyle = 'rgba(0,20,30,0.7)'; c.fillRect(8, this.topInset + 4, 214, 58);
      c.fillStyle = '#9ef'; c.font = '600 11px -apple-system, sans-serif';
      c.fillText(`Brassage ×${F.turnover.toFixed(1)}/h · vitesse moy. ${F.avg.toFixed(1)} cm/s`, 14, this.topInset + 20);
      c.fillStyle = F.stagnant > 0.35 ? '#f98' : '#9fc'; c.fillText(`Zones stagnantes : ${(F.stagnant * 100).toFixed(0)} %`, 14, this.topInset + 36);
      c.fillStyle = '#cdd'; c.fillText(`Agitation de surface : ${(F.agitation * 100).toFixed(0)} %`, 14, this.topInset + 52);
      c.restore();
    }
    if (this.mode === 'feed' && this.pointerX >= 0) {
      c.save(); c.strokeStyle = 'rgba(255,230,160,0.8)'; c.lineWidth = 2; c.beginPath(); c.arc(this.pointerX, this.pointerY, this.feeding ? 16 : 22, 0, 7); c.stroke(); c.restore();
    }
    void hour; void time; void itemSize; void fishMass;
  }
}
function glassPx(t: Tank, sc: number) { return Math.max(4, t.dims.glass / 10 * sc); }
