import * as THREE from 'three';
import type { PlacedItem, Tank } from '../core/types';
import { hardById, substrateById, PLANTS, type PlantDef } from '../data/materials';
import { floorAt } from '../sim/tank';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { fbm, ridged, rng, clamp, lerp, merge, smooth } from './util';
import { patch } from './shading';
import { applySoil } from './soil3d';

const C = (s: string) => new THREE.Color(s);

/** Sol : champ de hauteurs relié à la pente réelle du bac (floorAt), grains et buttes. */
export function buildSubstrate(t: Tank, L: number, D: number, rocks: PlacedItem[]): THREE.Mesh {
  const sub = t.substrate; const def = substrateById(sub?.def ?? 'quartz');
  const NX = 220, NZ = 100; const g = new THREE.PlaneGeometry(L, D, NX, NZ); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position; const colors = new Float32Array(p.count * 3);
  const pal = def.grain.map(C);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); const zn = (z + D / 2) / D;       // 0 fond → 1 avant
    let h = floorAt(t, 1 - zn);
    const dune = fbm(x * 0.045, z * 0.06, 3.3, 3) * 1.1 + fbm(x * 0.2, z * 0.2, 9.1, 2) * 0.22;
    h += dune;
    for (const r of rocks) { const d = Math.hypot((x - (r.x - L / 2)) / 18, (z - (-D / 2 + r.z * D)) / 12); if (d < 1.9) h += (1.9 - d) * 0.7; }
    p.setY(i, h);
    const n = fbm(x * 0.9, z * 0.9, 1.7, 3) * 0.5 + 0.5; const m = clamp(n * 2 - 0.5, 0, 2);
    const c = m < 1 ? pal[0].clone().lerp(pal[1], m) : pal[1].clone().lerp(pal[2], m - 1);
    const sp = (Math.sin(x * 11.3) * Math.cos(z * 9.7)) > 0.85 ? 0.12 : 0; c.offsetHSL(0, 0, sp + (fbm(x * 3, z * 3, 5, 2)) * 0.05);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3)); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, bumpMap: grainTex(), bumpScale: 1.4 });
  patch(m); const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.castShadow = false;
  applySoil(m, g, def.id, L, D);
  // jupe pleine jusqu'au fond du bac (le sol est un volume, pas une feuille)
  const sp: number[] = [], sc: number[] = [], si: number[] = []; const px = g.attributes.position; const cl = g.attributes.color;
  const edge = (ids: number[]) => { const b = sp.length / 3; for (const i of ids) { sp.push(px.getX(i), px.getY(i), px.getZ(i), px.getX(i), 0, px.getZ(i)); const q = fbm(px.getX(i) * 0.25, 0, px.getZ(i) * 0.25, 2) * 0.04; const r = pal[0].r * 0.8 + q, gg = pal[0].g * 0.8 + q, bb = pal[0].b * 0.8 + q; sc.push(r, gg, bb, r * 0.55, gg * 0.55, bb * 0.55); } for (let k = 0; k < ids.length - 1; k++) { const a = b + k * 2; si.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } };
  const row = (z: number) => Array.from({ length: NX + 1 }, (_, i) => z * (NX + 1) + i); const colm = (x: number) => Array.from({ length: NZ + 1 }, (_, j) => j * (NX + 1) + x);
  edge(row(0)); edge(row(NZ)); edge(colm(0)); edge(colm(NX));
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3)); sg.setIndex(si); sg.computeVertexNormals();
  const skirtMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }); skirtMat.color.setScalar(0.62); const skirt = new THREE.Mesh(sg, skirtMat); skirt.receiveShadow = false; skirt.scale.set(0.99, 1, 0.985); mesh.add(skirt); return mesh;
}
let _grain: THREE.Texture | null = null;
function grainTex() {
  if (_grain) return _grain; const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d')!; const im = x.createImageData(512, 512); const r = rng(5);
  for (let i = 0; i < 512 * 512; i++) { const v = 90 + r() * 120 | 0; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 7); return (_grain = t);
}

/** Roche : icosphère très subdivisée, déformée par du bruit crêté, strates colorées. */
export function buildRock(it: PlacedItem): THREE.Mesh {
  const h = hardById(it.def); const s = h.sizes[it.size]; const seed = it.seed * 13.7 + 1;
  const g0 = new THREE.IcosahedronGeometry(1, 6); g0.deleteAttribute('normal'); g0.deleteAttribute('uv'); const g = mergeVertices(g0, 1e-4); const p = g.attributes.position; const cols = new Float32Array(p.count * 3); const pal = h.pal.map(C);
  const dragon = it.def === 'dragon', lava = it.def === 'lava';
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l;
    const big = fbm(x * 1.4 + seed, y * 1.4, z * 1.4, 3);
    let r = 0.78 + big * 0.5;
    r += (ridged(x * 2.6 + seed, y * 2.6, z * 2.6, 4) - 0.5) * 0.45;
    if (dragon) r -= Math.pow(smooth(0.62, 0.9, ridged(x * 5 + seed, y * 5, z * 5, 2)), 2) * 0.14;
    if (lava) r += (fbm(x * 9, y * 9, z * 9 + seed, 2)) * 0.1;
    r += fbm(x * 14, y * 14 + seed, z * 14, 2) * 0.03;
    const yy = y < -0.15 ? y * 0.25 : y;   // base aplatie
    p.setXYZ(i, x * r * s.w / 2, (yy * r * 0.9 + 0.12) * s.h / 1.0, z * r * s.d / 2);
    const band = fbm(x * 1.2, y * 5 + seed, z * 1.2, 2) * 0.5 + 0.5; const cc = band < 0.5 ? pal[0].clone().lerp(pal[1], band * 2) : pal[1].clone().lerp(pal[2], (band - 0.5) * 2);
    cc.offsetHSL(0, 0, (r - 0.8) * 0.18 + fbm(x * 12, y * 12, z * 12, 2) * 0.06);
    cols.set([cc.r, cc.g, cc.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.02, flatShading: false });
  patch(m); const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; return mesh;
}

/** Racine / bois : tronc courbe + branches, écorce crêtée. */
export function buildWood(it: PlacedItem): THREE.Mesh {
  const h = hardById(it.def); const s = h.sizes[it.size]; const R = rng(it.seed * 31 + 7); const pal = h.pal.map(C);
  const parts: THREE.BufferGeometry[] = [];
  const tube = (pts: THREE.Vector3[], r0: number, r1: number, seed: number, rad = 18, seg = 70) => {
    const cur = new THREE.CatmullRomCurve3(pts); const g = new THREE.TubeGeometry(cur, seg, 1, rad, false); g.toNonIndexed(); const p = g.attributes.position; const n = g.attributes.normal;
    const cols = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const ring = Math.floor(i / (rad + 1)) % (seg + 1); const u = ring / seg; const c = cur.getPoint(u);
      const rr = lerp(r0, r1, Math.pow(u, 0.8));
      const dx = p.getX(i) - c.x, dy = p.getY(i) - c.y, dz = p.getZ(i) - c.z; const dl = Math.hypot(dx, dy, dz) || 1;
      const nx = dx / dl, ny = dy / dl, nz = dz / dl;
      const bark = ridged(nx * 2.2 + seed, u * 9, nz * 2.2, 3) * 0.28 + fbm(nx * 6, u * 22 + seed, nz * 6, 2) * 0.12;
      const flare = 1 + Math.pow(1 - u, 6) * 1.3;
      const rad2 = rr * flare * (1 + bark - 0.1);
      p.setXYZ(i, c.x + nx * rad2, c.y + ny * rad2, c.z + nz * rad2);
      const cc = pal[0].clone().lerp(pal[2], clamp(bark * 1.6, 0, 1)); cc.lerp(pal[1], clamp(0.5 - bark, 0, 0.6)); cols.set([cc.r, cc.g, cc.b], i * 3); void n;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); return g;
  };
  const W = s.w, H = s.h, Dp = s.d;
  const trunkPts: THREE.Vector3[] = []; const n = 6; const dir = R() > 0.5 ? 1 : -1;
  for (let i = 0; i <= n; i++) { const u = i / n; trunkPts.push(new THREE.Vector3(dir * (u - 0.5) * W * 0.9 + Math.sin(u * 5 + it.seed) * W * 0.05, Math.pow(u, 1.3) * H * 0.55 + Math.sin(u * 3.1 + it.seed) * H * 0.08, Math.sin(u * 4 + it.seed * 2) * Dp * 0.18)); }
  parts.push(tube(trunkPts, Math.max(2.2, H * 0.1), Math.max(0.9, H * 0.04), it.seed));
  const nb = 3 + (R() * 3 | 0);
  for (let b = 0; b < nb; b++) {
    const u = 0.15 + R() * 0.7; const idx = u * n; const a = trunkPts[Math.floor(idx)].clone().lerp(trunkPts[Math.min(n, Math.ceil(idx))], idx % 1);
    const pts = [a.clone()]; const ang = R() * 6.28; const len = (0.2 + R() * 0.35) * Math.max(W, H);
    for (let k = 1; k <= 4; k++) pts.push(a.clone().add(new THREE.Vector3(Math.cos(ang) * len * k / 4 * 0.8, (R() * 0.4 + 0.6) * len * k / 4 * 0.9 + Math.sin(k) * 1.5, Math.sin(ang) * len * k / 4 * 0.5)));
    parts.push(tube(pts, Math.max(0.9, H * 0.05), 0.35, it.seed + b * 3, 12, 30));
    if (R() > 0.5) { const e = pts[3]; const p2 = [e.clone()]; const a2 = R() * 6.28; for (let k = 1; k <= 3; k++) p2.push(e.clone().add(new THREE.Vector3(Math.cos(a2) * len * 0.12 * k, len * 0.1 * k, Math.sin(a2) * len * 0.08 * k))); parts.push(tube(p2, 0.4, 0.15, it.seed + b * 9, 8, 14)); }
  }
  const g = merge(parts.map((q) => { const c = q.index ? q : q; c.computeVertexNormals(); return c; })); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });
  patch(m); const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; return mesh;
}

// ───────── plantes ─────────
interface Rib { geo: THREE.BufferGeometry }
function ribbon(spine: (u: number) => THREE.Vector3, width: (u: number) => number, nSeg: number, c0: THREE.Color, c1: THREE.Color, phase: number, opt: { crease?: number; wavy?: number; face?: THREE.Vector3; midrib?: boolean } = {}): THREE.BufferGeometry {
  const pos: number[] = [], col: number[] = [], sw: number[] = [], ph: number[] = [], idx: number[] = [], uv: number[] = [];
  const side = opt.face ?? new THREE.Vector3(1, 0, 0); const W = 3;
  for (let i = 0; i <= nSeg; i++) {
    const u = i / nSeg; const c = spine(u); const c2 = spine(Math.min(1, u + 0.02)); const c1b = spine(Math.max(0, u - 0.02)); const tan = c2.clone().sub(c1b).normalize();
    const sd = side.clone().sub(tan.clone().multiplyScalar(side.dot(tan))).normalize(); const nrm = new THREE.Vector3().crossVectors(tan, sd).normalize();
    const w = width(u);
    for (let j = 0; j <= W; j++) {
      const k = j / W * 2 - 1; const crease = (opt.crease ?? 0) * Math.abs(k) * w * 0.6; const wav = (opt.wavy ?? 0) * Math.sin(u * 22 + k * 2) * w * 0.3 * Math.abs(k);
      const p = c.clone().addScaledVector(sd, k * w).addScaledVector(nrm, crease + wav);
      pos.push(p.x, p.y, p.z); const cc = c0.clone().lerp(c1, Math.pow(u, 0.8)); if (opt.midrib && Math.abs(k) < 0.14) cc.offsetHSL(0, -0.08, 0.1);
      cc.offsetHSL(0, 0, Math.abs(k) * -0.04); col.push(cc.r, cc.g, cc.b); sw.push(u); ph.push(phase); uv.push(k, u);
    }
  }
  for (let i = 0; i < nSeg; i++) for (let j = 0; j < W; j++) { const a = i * (W + 1) + j, b = a + 1, c = a + W + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aSway', new THREE.Float32BufferAttribute(sw, 1)); g.setAttribute('aPhase', new THREE.Float32BufferAttribute(ph, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

let _plantMat: THREE.MeshStandardMaterial | null = null;
function plantMat() {
  if (_plantMat) return _plantMat;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, side: THREE.DoubleSide });
  patch(m, { sway: 'blade' }); const bc = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { bc.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb*0.07*(1.0-gl_FragCoord.z*0.0);'); };
  return (_plantMat = m);
}

export function buildPlant(it: PlacedItem, def: PlantDef): THREE.Mesh {
  const R = rng(it.seed * 17 + 3); const c0 = C(def.c[0]), c1 = C(def.c[1]); const H = Math.max(def.startH, def.maxH * (it.bio ?? 0.7) * 0.9);
  const parts: THREE.BufferGeometry[] = []; const up = new THREE.Vector3(0, 1, 0);
  const leafWidth = (w: number, shape = 1) => (u: number) => w * Math.pow(Math.sin(Math.PI * clamp(u * 0.92 + 0.04, 0, 1)), shape) * (u < 0.1 ? u * 10 : 1);
  if (def.type === 'grass') {
    const n = 22;
    for (let i = 0; i < n; i++) {
      const bx = (R() - 0.5) * 9, bz = (R() - 0.5) * 6; const len = H * (0.55 + R() * 0.55); const ang = R() * 6.28; const lean = 0.08 + R() * 0.2; const twist = R() * 6;
      parts.push(ribbon((u) => new THREE.Vector3(bx + Math.cos(ang) * (u * u) * len * lean + Math.sin(u * 4 + twist) * 0.6 * u, u * len, bz + Math.sin(ang) * (u * u) * len * lean), (u) => 0.36 * (1 - 0.7 * u) * (u < 0.04 ? 0.5 : 1), 18, c0, c1, R() * 6.28, { face: new THREE.Vector3(Math.cos(ang + 1.2), 0, Math.sin(ang + 1.2)) , crease: 0.2 }));
    }
  } else if (def.type === 'rosette') {
    const n = def.id === 'sword' ? 11 : 12; const wide = def.id === 'sword' ? 3.3 : 1.7; const wavy = def.id === 'crypto' ? 0.9 : 0.15;
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.28 + R() * 0.4; const rr = 0.4 + R() * 1.2; const len = H * (0.6 + R() * 0.5); const arch = 0.35 + R() * 0.55; const pet = len * 0.45;
      const dirv = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      parts.push(ribbon((u) => { const rise = u < 0.4 ? u / 0.4 * pet : pet; const out = Math.pow(u, 1.4) * len * arch; const yy = u < 0.45 ? u * len * 0.95 : len * 0.43 + (u - 0.45) * len * 0.5 - Math.pow(u - 0.45, 2) * len * 0.6 * arch;
        void rise; return new THREE.Vector3(dirv.x * (rr + out), yy, dirv.z * (rr + out)); },
        (u) => u < 0.42 ? 0.18 : wide * Math.pow(Math.sin(Math.PI * clamp((u - 0.42) / 0.58, 0, 1)), 0.7), 22, c0, c1, R() * 6.28, { face: new THREE.Vector3(-dirv.z, 0, dirv.x), crease: 0.5, wavy, midrib: true }));
    }
  } else if (def.type === 'epiphyte') {
    const fern = def.id === 'javafern'; const n = fern ? 9 : 7;
    for (let i = 0; i < n; i++) {
      const a = R() * 6.28; const len = H * (0.55 + R() * 0.5); const dirv = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)); const arch = 0.2 + R() * 0.3; const x0 = (R() - 0.5) * 6;
      parts.push(ribbon((u) => new THREE.Vector3(x0 + dirv.x * Math.pow(u, 1.5) * len * arch, 1 + u * len, dirv.z * Math.pow(u, 1.5) * len * arch), fern ? (u) => 0.12 + 1.0 * Math.pow(Math.sin(Math.PI * clamp(u * 0.9 + 0.05, 0, 1)), 0.9) * (u < 0.15 ? u / 0.15 : 1) : (u) => u < 0.5 ? 0.12 : 2.3 * Math.sin(Math.PI * clamp((u - 0.5) / 0.5, 0, 1) * 0.92 + 0.15), 16, c0, c1, R() * 6.28, { face: new THREE.Vector3(-dirv.z, 0, dirv.x), crease: 0.4, midrib: true }));
    }
  } else if (def.type === 'stem') {
    const nStem = 7; const rotala = def.id === 'rotala'; const cab = def.id === 'cabomba';
    for (let s = 0; s < nStem; s++) {
      const bx = (R() - 0.5) * 12, bz = (R() - 0.5) * 7; const len = H * (0.5 + R() * 0.55); const ang = R() * 6.28; const bend = 0.1 + R() * 0.28;
      const spine = (u: number) => new THREE.Vector3(bx + Math.cos(ang) * u * u * len * bend, u * len, bz + Math.sin(ang) * u * u * len * bend);
      parts.push(ribbon(spine, () => 0.22, 14, C('#5a7a3a'), C('#7a9a4a'), R() * 6, { face: new THREE.Vector3(1, 0, 0) }), ribbon(spine, () => 0.22, 14, C('#5a7a3a'), C('#7a9a4a'), R() * 6, { face: new THREE.Vector3(0, 0, 1) }));
      const nodes = Math.floor(len / (cab ? 1.8 : rotala ? 1.1 : 1.6));
      for (let k = 2; k < nodes; k++) {
        const u = k / nodes; const sp = spine(u); const t = clamp(u, 0.05, 1); const ls = (cab ? 5.5 : rotala ? 2.0 : 4.6) * (0.55 + 0.45 * Math.min(1, (1 - u) * 1.8 + 0.4));
        for (let q = 0; q < 2; q++) {
          const a = k * 1.7 + q * Math.PI; const dv = new THREE.Vector3(Math.cos(a), 0.45 + 0.2 * u, Math.sin(a)).normalize();
          if (cab) { for (let f = -2; f <= 2; f++) { const dd = dv.clone().applyAxisAngle(up, f * 0.28).multiplyScalar(ls); parts.push(ribbon((v) => sp.clone().addScaledVector(dd, v).add(new THREE.Vector3(0, -v * v * 0.8, 0)), (v) => 0.06 * (1 - v * 0.5), 5, c0, c1, R() * 6.28, { face: up })); } }
          else parts.push(ribbon((v) => sp.clone().addScaledVector(dv, v * ls).add(new THREE.Vector3(0, -v * v * ls * 0.12, 0)), (v) => (rotala ? 0.62 : 1.25) * Math.sin(Math.PI * clamp(v * 0.9 + 0.05, 0, 1)) , 7, t > 0.7 ? c1 : c0, c1, R() * 6.28, { face: dv.clone().cross(up).normalize(), crease: 0.3, midrib: true }));
        }
      }
    }
  } else { // carpet
    const n = 160;
    for (let i = 0; i < n; i++) { const bx = (R() - 0.5) * 16, bz = (R() - 0.5) * 9; const len = H * (0.5 + R() * 0.5); const a = R() * 6.28; parts.push(ribbon((u) => new THREE.Vector3(bx + Math.cos(a) * u * u * len * 0.4, u * len, bz + Math.sin(a) * u * u * len * 0.4), (u) => 0.07 * (1 - u * 0.8), 4, c0, c1, R() * 6.28, { face: new THREE.Vector3(Math.cos(a), 0, Math.sin(a)) })); }
  }
  const mesh = new THREE.Mesh(merge(parts), plantMat()); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; return mesh;
}

export function plantDef(id: string) { return PLANTS.find((p) => p.id === id); }
