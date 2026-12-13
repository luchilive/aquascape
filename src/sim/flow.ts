import type { Tank } from '../core/types';
import { clamp } from '../core/util';
import type { Derived } from './tank';
import { hardById } from '../data/materials';

export const FX = 28, FY = 14;
export interface FlowField {
  vx: Float32Array; vy: Float32Array; sp: Float32Array; // cm/s par cellule
  turnover: number; avg: number; stagnant: number; agitation: number; jets: Jet[]; flowL: number;
}
export interface Jet { x: number; y: number; ang: number; q: number; v0: number }

function jetsOf(t: Tank, D: Derived, water: number): Jet[] {
  const out: Jet[] = [];
  for (const { item, def, st } of D.eq) {
    if (!st.on || st.broken === 'dead' || (t.outage ?? 0) > 0) continue;
    const k = (1 - 0.65 * st.clog) * (1 - 0.15 * st.wear);
    if (def.kind === 'filter') {
      const q = (def.flow ?? 0) * k * (def.id === 'sump' ? 1 : 1);
      // sortie du filtre près de la surface, orientée vers l'autre côté
      out.push({ x: item.x, y: Math.min(water - 6, D.innerH - 8), ang: item.rot, q, v0: q * 277.8 / 3600 / 3.2 });
    } else if (def.kind === 'pump') {
      const q = (def.flow ?? 0) * (st.power ?? 1);
      out.push({ x: item.x, y: item.y, ang: item.rot, q, v0: q * 277.8 / 3600 / 9 });
    }
  }
  return out;
}

export function computeFlow(t: Tank, D: Derived): FlowField {
  const water = clamp((t.water.L * 1000 + D.disp * 1000) / (D.innerL * D.innerD), 1, D.innerH);
  const jets = jetsOf(t, D, water);
  const vx = new Float32Array(FX * FY), vy = new Float32Array(FX * FY), sp = new Float32Array(FX * FY);
  const cw = D.innerL / FX, ch = D.innerH / FY;
  const rocks = t.items.filter((i) => i.kind === 'rock' || i.kind === 'wood').map((i) => {
    const h = hardById(i.def); const s = h.sizes[i.size] ?? h.sizes[0];
    return { x: i.x, y: i.y + s.h / 2, rx: s.w / 2, ry: s.h / 2 };
  });
  for (let j = 0; j < FY; j++) for (let i = 0; i < FX; i++) {
    const cx = (i + 0.5) * cw, cy = (j + 0.5) * ch;
    let ux = 0, uy = 0;
    for (const J of jets) {
      for (const mir of [0, 1, 2]) {
        const ox = mir === 0 ? J.x : mir === 1 ? -J.x : 2 * D.innerL - J.x;
        const dirx = mir === 0 ? Math.cos(J.ang * Math.PI / 180) : -Math.cos(J.ang * Math.PI / 180);
        const diry = Math.sin(J.ang * Math.PI / 180);
        const rx = cx - ox, ry = cy - J.y; const r = Math.hypot(rx, ry) + 0.001;
        const along = (rx * dirx + ry * diry);
        if (along <= 0) continue;
        const cosA = along / r; if (cosA < 0.72) continue;
        const prof = Math.exp(-Math.pow(Math.acos(Math.min(1, cosA)) / 0.38, 2));
        const v = J.v0 * 6 / (r + 6) * prof * (mir === 0 ? 1 : 0.55);
        ux += dirx * v; uy += diry * v;
      }
    }
    // obstacles
    for (const R of rocks) {
      const dx = (cx - R.x) / (R.rx + 2), dy = (cy - R.y) / (R.ry + 2);
      if (dx * dx + dy * dy < 1) { ux *= 0.3; uy *= 0.3; }
    }
    const idx = j * FX + i;
    vx[idx] = ux; vy[idx] = uy; sp[idx] = Math.hypot(ux, uy);
  }
  // recirculation diffuse : une partie de l'énergie revient par l'arrière / le bas
  let tot = 0, stag = 0, n = 0;
  const base = Math.min(2.2, jets.reduce((s, j) => s + j.q, 0) / Math.max(1, t.water.L + D.sump) * 0.12);
  for (let k = 0; k < sp.length; k++) {
    sp[k] = sp[k] + base * 0.6; vx[k] *= 1; tot += sp[k]; n++;
    if (sp[k] < 2.0) stag++;
  }
  const flowL = jets.reduce((s, j) => s + j.q, 0);
  // agitation de surface (échanges gazeux)
  let agit = 0;
  for (const J of jets) { if (J.y > Math.max(8, D.innerH - 16)) agit += J.q / Math.max(60, t.water.L) * 0.06; else agit += J.q / Math.max(60, t.water.L) * 0.012; }
  for (const e of D.eq) if (e.st.on && e.st.broken !== 'dead' && (t.outage ?? 0) <= 0 && e.def.kind === 'skimmer') agit += 0.25;
  // bulleurs : agitation de surface proportionnelle au débit d'air rapporté au volume (coefficient = paramètre de conception, à comparer à 0,25 pour un écumeur) ; pas de courant utile
  for (const e of D.eq) if (e.st.on && e.st.broken !== 'dead' && (t.outage ?? 0) <= 0 && e.def.kind === 'air') agit += Math.min(0.5, (e.def.air ?? 0) * (e.st.power ?? 1) * (1 - 0.15 * e.st.wear) / Math.max(60, t.water.L) * 0.25);
  return { vx, vy, sp, turnover: flowL / Math.max(1, t.water.L + D.sump), avg: tot / Math.max(1, n), stagnant: stag / Math.max(1, n), agitation: clamp(agit, 0, 1.6), jets, flowL };
}
export function flowAt(F: FlowField, innerL: number, innerH: number, x: number, y: number): { vx: number; vy: number; sp: number } {
  const i = clamp(Math.floor(x / innerL * FX), 0, FX - 1), j = clamp(Math.floor(y / innerH * FY), 0, FY - 1);
  const k = j * FX + i; return { vx: F.vx[k], vy: F.vy[k], sp: F.sp[k] };
}
