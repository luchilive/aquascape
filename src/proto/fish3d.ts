import * as THREE from 'three';
import type { Look, Pattern, SpeciesDef } from '../data/species';
import { clamp, lerp, rng, smooth } from './util';
import { patch } from './shading';

/** Poisson 3D généré à partir des données d'espèce (Look) : corps lofté, nageoires à rayons animées séparément. */
const RING = 44, SEG = 64;
const col = (c: string) => new THREE.Color(c.startsWith('rgba') ? `rgb(${c.slice(5, -1).split(',').slice(0, 3).join(',')})` : c);

function profile(u: number, look: Look) {
  const b = clamp(look.belly, 0.25, 0.65); const Hm = look.hgt * 0.5; const ped = look.flat ? 0.3 : 0.26 + (look.hgt > 0.6 ? 0.04 : 0);
  let h: number;
  if (u < b) { const s = u / b; h = Math.pow(Math.sin(s * Math.PI / 2), 0.5 + 0.55 * (1 - look.head) * 0.0 + 0.5 * look.head); }
  else { const s = (u - b) / (1 - b); h = ped + (1 - ped) * Math.pow(Math.cos(s * Math.PI / 2), 1.25); }
  const total = h * Hm * 2; const top = total * look.back; const bot = total * (1 - look.back) * (look.flat ? 0.45 : 1);
  return { top, bot };
}

function patMask(p: Pattern, u: number, yl: number, L: number, seed: number): number {
  const a = p.a ?? 0, b = p.b ?? 1;
  switch (p.t) {
    case 'hstripe': return smooth(a - 0.02, a + 0.06, u) * (1 - smooth(b - 0.06, b + 0.02, u)) * (1 - smooth((p.w ?? 0.08) * 0.2, (p.w ?? 0.08) * 0.34, Math.abs(yl - (p.y ?? 0))));
    case 'rear': return smooth(a - 0.03, a + 0.08, u) * (1 - smooth(-0.012, 0.004, yl));
    case 'front': return 1 - smooth(a - 0.05, a + 0.05, u);
    case 'bars': { let m = 0; for (const x of p.xs ?? []) m = Math.max(m, 1 - smooth((p.w ?? 0.05) * 0.4, (p.w ?? 0.05) * 0.8, Math.abs(u - x))); return m * (p.o === 'soft' ? 0.55 : 1); }
    case 'patch': return 1 - smooth((p.r ?? 0.1) * 0.55, (p.r ?? 0.1) * 1.1, Math.hypot(u - (p.x ?? 0.5), (yl - (p.y ?? 0)) * 1.2));
    case 'spots': { const r = rng(seed); let m = 0; for (let i = 0; i < (p.n ?? 6); i++) { const su = lerp(a, b, r()), sy = (r() - 0.5) * 0.5; m = Math.max(m, 1 - smooth((p.r ?? 0.03) * 0.5, (p.r ?? 0.03) * 1.1, Math.hypot(u - su, (yl - sy)))); } return m; }
    default: return 0;
  }
}

export interface FishGeo { body: THREE.BufferGeometry; fins: THREE.BufferGeometry; L: number }

/** Géométrie normalisée à L = 1 (échelle appliquée à l'objet). Museau en +X, queue en −X. */
export function buildFishGeometry(sp: SpeciesDef, seed = 1): FishGeo {
  const look = sp.look; const L = 1;
  const pos: number[] = [], nor: number[] = [], colr: number[] = [], idx: number[] = [], glow: number[] = [];
  const cTop = col(look.cols.top), cMid = col(look.cols.mid), cLow = col(look.cols.low);
  const rowTop: number[] = [], rowBot: number[] = [];
  const wfac = look.hgt > 0.6 ? 0.2 : look.flat ? 0.62 : 0.5;
  for (let i = 0; i <= SEG; i++) {
    const u = i / SEG; const { top, bot } = profile(u, look); rowTop.push(top); rowBot.push(bot);
    // Museau : ne tombe pas à zéro d'un coup
    const x = 0.5 - u;
    const W = ((top + bot) * 0.5) * wfac + 0.0015;
    const cy = 0;
    for (let j = 0; j <= RING; j++) {
      const th = (j / RING) * Math.PI * 2; const s = Math.sin(th), c = Math.cos(th);
      const e = 0.8; const cs = Math.sign(c) * Math.pow(Math.abs(c), e), ss = Math.sign(s) * Math.pow(Math.abs(s), e);
      const r = s > 0 ? top : bot;
      const y = cy + ss * Math.max(r, 0.0005) * 1.0; const z = cs * Math.max(W, 0.0015);
      pos.push(x, y, z);
      // normale approximative
      const ny = ss / Math.max(r, 0.001), nz = cs / Math.max(W, 0.001); const nl = Math.hypot(ny, nz) || 1; nor.push(0, ny / nl, nz / nl);
      const yl = y; const t = clamp((y + bot - cy * 0) / Math.max(top + bot, 1e-4) * 1.0 + 0.0, 0, 1);
      const tt = clamp((y - (-bot)) / Math.max(top + bot, 1e-4), 0, 1);
      const base = tt > 0.5 ? cMid.clone().lerp(cTop, smooth(0.5, 0.82, tt)) : cLow.clone().lerp(cMid, smooth(0.12, 0.5, tt));
      let g = 0;
      for (const p of look.pat ?? []) {
        const m = patMask(p, u, yl, L, seed + 7) * (p.t === 'hstripe' || p.t === 'rear' || p.t === 'patch' || p.t === 'spots' ? smooth(0.1, 0.5, Math.abs(c)) : 1);
        if (m > 0.001) { const pc = col(p.c); base.lerp(pc, clamp(m, 0, 1)); if (p.t === 'hstripe' || p.t === 'rear') { const lum = pc.r * 0.3 + pc.g * 0.59 + pc.b * 0.11; if (lum > 0.35) g = Math.max(g, m * 0.85); } }
      }
      glow.push(g); colr.push(base.r, base.g, base.b);
    }
  }
  for (let i = 0; i < SEG; i++) for (let j = 0; j < RING; j++) {
    const a = i * (RING + 1) + j, b = a + 1, c = a + RING + 1, d = c + 1; idx.push(a, c, b, b, c, d);
  }
  // yeux
  const eyeC = look.cols.eye ? col(look.cols.eye) : new THREE.Color('#d8dde0');
  const addSphere = (cx: number, cy: number, cz: number, r: number, color: THREE.Color, gl = 0) => {
    const g = new THREE.IcosahedronGeometry(r, 2); const base = pos.length / 3;
    const p = g.attributes.position, n = g.attributes.normal;
    for (let k = 0; k < p.count; k++) { pos.push(cx + p.getX(k), cy + p.getY(k), cz + p.getZ(k)); nor.push(n.getX(k), n.getY(k), n.getZ(k)); colr.push(color.r, color.g, color.b); glow.push(gl); }
    if (g.index) { const ix = g.index; for (let k = 0; k < ix.count; k++) idx.push(ix.getX(k) + base); } else for (let k = 0; k < p.count; k++) idx.push(base + k);
  };
  const eu = 0.1, ei = Math.round(eu * SEG); const eh = (rowTop[ei] + rowBot[ei]);
  const er = clamp(eh * 0.2, 0.012, 0.05);
  for (const sd of [1, -1]) {
    const W = ((rowTop[ei] + rowBot[ei]) * 0.5) * wfac; const cy = eh * 0.1;
    addSphere(0.5 - eu, cy, sd * (W * 0.7), er, eyeC); addSphere(0.5 - eu + er * 0.28, cy, sd * (W * 0.7 + er * 0.5), er * 0.62, new THREE.Color('#050608'));
  }
  const body = new THREE.BufferGeometry();
  body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); body.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  body.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); body.setAttribute('aGlow', new THREE.Float32BufferAttribute(glow, 1)); body.setIndex(idx);
  // barbillons
  // ── nageoires ──
  const fp: number[] = [], fc: number[] = [], fa: number[] = [], ft: number[] = [], fs: number[] = [], fi: number[] = [], fray: number[] = [];
  const fcol = col(look.cols.fin); const fa0 = look.cols.fin.startsWith('rgba') ? parseFloat(look.cols.fin.split(',')[3]) : 0.6;
  const grid = (type: number, side: number, N: number, M: number, f: (i: number, j: number) => [number, number, number], tint: THREE.Color, alpha: number) => {
    const base = fp.length / 3;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
      const p = f(i / N, j / M); fp.push(p[0], p[1], p[2]); fc.push(tint.r, tint.g, tint.b); fa.push(j / M); ft.push(type); fs.push(side); fray.push(i / N * 14);
      fi.push(alpha);
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = base + i * (M + 1) + j, b = a + 1, c = a + M + 1, d = c + 1; fidx.push(a, c, b, b, c, d); }
  };
  const fidx: number[] = [];
  const bodyAt = (u: number) => { const k = clamp(Math.round(u * SEG), 0, SEG); return { top: rowTop[k], bot: rowBot[k] }; };
  const finTint = (c?: string) => (c ? col(c) : fcol);
  if (look.dors) {
    const d = look.dors; const tint = finTint(d.c);
    grid(0, 0, 18, 6, (s, m) => { const u = lerp(d.a, d.b, s); const { top } = bodyAt(u); const sail = d.sail ? 1 : 0;
      const hh = d.h * (sail ? (0.45 + 0.55 * Math.pow(1 - s, 0.7)) : (0.5 + 0.5 * Math.sin(Math.PI * clamp(s * 0.85 + 0.12, 0, 1)))) * (0.2 + 0.0) * 5 * 0.2 * 5 * 0.2;
      const hmax = d.h * (sail ? (0.5 + 0.5 * Math.pow(1 - s, 0.6)) : (0.55 + 0.45 * Math.sin(Math.PI * clamp(s * 0.9 + 0.08, 0, 1))));
      return [0.5 - u - m * hmax * 0.45, top * 0.85 + m * hmax * (0.9 + 0.0 * hh), 0]; }, tint, fa0);
  }
  if (look.anal) {
    const d = look.anal; const tint = finTint(d.c);
    grid(1, 0, 18, 6, (s, m) => { const u = lerp(d.a, d.b, s); const { bot } = bodyAt(u);
      const hmax = d.h * (0.6 + 0.4 * Math.sin(Math.PI * clamp(s * 0.9 + 0.08, 0, 1)));
      return [0.5 - u - m * hmax * 0.4, -bot * 0.85 - m * hmax, 0]; }, tint, fa0);
  }
  if (look.pelv) {
    const d = look.pelv; const tint = finTint(d.c);
    for (const sd of [1, -1]) grid(2, sd, 8, 5, (s, m) => { const u = d.a + s * 0.04; const { bot } = bodyAt(u); const len = d.h * (d.long ? 1.1 : 0.75);
      return [0.5 - u - m * len * 0.8, -bot - m * len * 0.55 * (1 - s * 0.4), sd * (0.01 + m * 0.012)]; }, tint, fa0);
  }
  { // pectorales
    const u0 = 0.27; const { top, bot } = bodyAt(u0); const wy = (top - bot) * 0.5 - (top + bot) * 0.16; const wz = ((top + bot) * 0.5) * wfac;
    const plen = clamp(look.hgt * 0.34, 0.05, 0.17);
    for (const sd of [1, -1]) grid(3, sd, 6, 5, (s, m) => [0.5 - u0 - m * plen * 0.95 - s * 0.01, wy - (s - 0.5) * plen * 0.45 * m, sd * (wz * 0.9 + m * plen * 0.25)], finTint(), fa0 * 0.9);
  }
  { // caudale
    const t = look.tail; const { top, bot } = bodyAt(1); const ped = top + bot; const len = Math.max(0.12, t.len) * 1.0; const span = Math.max(ped * 1.1, t.span * look.hgt * 2.2 + ped); const cy = 0;
    const ext = (a: number) => t.type === 'fork' ? 0.4 + 0.6 * a : t.type === 'lyre' ? 0.3 + 0.7 * Math.pow(a, 1.4) : t.type === 'round' ? 0.55 + 0.45 * Math.sqrt(Math.max(0, 1 - a * a)) : t.type === 'fan' ? 0.8 + 0.2 * (1 - a * a) : 0.95;
    grid(4, 0, 12, 10, (s, m) => { const j = (m - 0.5) * 2; const a = Math.abs(j); return [-0.5 - s * len * ext(a), cy + j * lerp(ped * 0.5, span * 0.5, Math.pow(s, 0.7)), 0]; }, finTint(t.c), fa0);
  }
  const fins = new THREE.BufferGeometry();
  fins.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fins.setAttribute('color', new THREE.Float32BufferAttribute(fc, 3));
  fins.setAttribute('aFin', new THREE.Float32BufferAttribute(fa, 1)); fins.setAttribute('aType', new THREE.Float32BufferAttribute(ft, 1)); fins.setAttribute('aSide', new THREE.Float32BufferAttribute(fs, 1));
  fins.setAttribute('aAlpha', new THREE.Float32BufferAttribute(fi, 1)); fins.setAttribute('aRay', new THREE.Float32BufferAttribute(fray, 1));
  fins.setIndex(fidx); fins.computeVertexNormals();
  body.computeBoundingSphere(); fins.computeBoundingSphere();
  return { body, fins, L };
}

export interface FishInstance { group: THREE.Group; body: THREE.Mesh; fins: THREE.Mesh; mats: THREE.Material[]; u: { uL: { value: number }; uSwim: { value: number }; uPhase: { value: number }; uOmega: { value: number } } }

const cache = new Map<string, FishGeo>();
export function makeFish(sp: SpeciesDef, seed: number): FishInstance {
  let g = cache.get(sp.id); if (!g) { g = buildFishGeometry(sp, 11); cache.set(sp.id, g); }
  const u = { uL: { value: 1 }, uSwim: { value: 0.5 }, uPhase: { value: seed * 6.28 }, uOmega: { value: 7 } };
  const bm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.12, envMapIntensity: 0.7 });
  bm.userData.fishU = u;
  patch(bm, { sway: 'fish' });
  const bp = bm.onBeforeCompile;
  bm.onBeforeCompile = (sh, r) => {
    bp.call(bm, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vGlow * (1.1 + 0.4*sin(uTime*1.4 + vWP.x*0.3));\n { float fr = pow(1.0 - abs(dot(normalize(vWN), normalize(cameraPosition - vWP))), 3.0); totalEmissiveRadiance += vec3(0.25,0.35,0.5)*fr*0.18; }');
  };
  bm.customProgramCacheKey = () => 'fishbody';
  const fm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.0, side: THREE.DoubleSide, transparent: true, depthWrite: false, envMapIntensity: 0.5 });
  fm.userData.fishU = u;
  patch(fm, { sway: 'fish' });
  const fp = fm.onBeforeCompile;
  fm.onBeforeCompile = (sh, r) => {
    fp.call(fm, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aAlpha; attribute float aRay; varying float vA; varying float vRay; varying float vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = aAlpha; vRay = aRay; vF = aFin;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA; varying float vRay; varying float vF;').replace('#include <color_fragment>', '#include <color_fragment>\n float rays = 0.72 + 0.28*abs(sin(vRay*3.14159)); diffuseColor.a = vA*rays*(1.0 - 0.55*smoothstep(0.55,1.0,vF)) * (0.4 + 0.6*smoothstep(0.0,0.25,vF));');
  };
  fm.customProgramCacheKey = () => 'fishfin';
  const body = new THREE.Mesh(g.body, bm), fins = new THREE.Mesh(g.fins, fm);
  body.castShadow = true; fins.renderOrder = 2; body.frustumCulled = false; fins.frustumCulled = false;
  const group = new THREE.Group(); group.add(body, fins);
  return { group, body, fins, mats: [bm, fm], u };
}
