import type { EquipState } from '../core/types';
import type { EqDef } from '../data/equipment';

type C = CanvasRenderingContext2D;
function rrect(c: C, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
const metal = (c: C, x: number, y: number, w: number, a = '#8e98a3', b = '#3c444d') => { const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, b); g.addColorStop(0.3, a); g.addColorStop(0.55, '#d6dde3'); g.addColorStop(1, b); return g; };

/** Objets dans l'eau / au bord : (x,y) = point d'ancrage écran, ppc = px par cm. */
export function drawInTank(c: C, def: EqDef, st: EquipState, rot: number, x: number, y: number, ppc: number, time: number) {
  const broken = st.broken === 'dead';
  c.save(); c.translate(x, y);
  switch (def.kind) {
    case 'heater': {
      const len = def.h * ppc, wd = Math.max(5, def.w * ppc * 1.4);
      c.rotate((rot - 90) * Math.PI / 180);
      c.globalAlpha = 0.95;
      const g = c.createLinearGradient(-wd / 2, 0, wd / 2, 0); g.addColorStop(0, 'rgba(210,225,235,0.55)'); g.addColorStop(0.5, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(150,170,190,0.5)');
      rrect(c, -wd / 2, -len / 2, wd, len, wd / 2); c.fillStyle = g; c.fill();
      c.strokeStyle = st.duty ? 'rgba(255,90,40,0.95)' : 'rgba(110,60,50,0.7)'; c.lineWidth = Math.max(1, wd * 0.18); c.beginPath(); c.moveTo(0, -len * 0.42); c.lineTo(0, len * 0.42); c.stroke();
      if (st.duty && !broken) { c.shadowColor = '#ff6030'; c.shadowBlur = wd * 2; c.stroke(); c.shadowBlur = 0; }
      c.fillStyle = '#16191d'; rrect(c, -wd * 0.62, -len / 2 - wd * 0.35, wd * 1.24, wd * 0.9, 2); c.fill();
      c.fillStyle = st.broken ? '#e22' : st.duty ? '#ff7a2a' : '#2a8'; c.beginPath(); c.arc(0, -len / 2 - wd * 0.05, Math.max(1.2, wd * 0.12), 0, 7); c.fill();
      break;
    }
    case 'pump': {
      const r = Math.max(7, def.w * ppc * 0.5);
      c.rotate(-rot * Math.PI / 180);
      c.fillStyle = metal(c, -r, 0, 2 * r, '#2a3036', '#0d1013'); c.beginPath(); c.ellipse(0, 0, r, r * 0.78, 0, 0, 7); c.fill();
      c.fillStyle = '#12161a'; rrect(c, r * 0.4, -r * 0.62, r * 0.9, r * 1.24, r * 0.3); c.fill();
      c.strokeStyle = 'rgba(160,175,190,0.7)'; c.lineWidth = Math.max(1, r * 0.1);
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(r * 0.48, i * r * 0.22); c.lineTo(r * 1.22, i * r * 0.22); c.stroke(); }
      if (st.on && !broken) { const a = (time / 40) % 6.28; c.strokeStyle = 'rgba(230,240,255,0.4)'; c.beginPath(); c.arc(r * 0.9, 0, r * 0.35, a, a + 2.4); c.stroke(); }
      c.fillStyle = '#e9ecef'; c.beginPath(); c.arc(-r * 0.15, 0, r * 0.32, 0, 7); c.fill();
      break;
    }
    case 'probe': {
      const len = def.h * ppc;
      c.strokeStyle = 'rgba(30,34,40,0.9)'; c.lineWidth = Math.max(2, def.w * ppc * 0.5); c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -len * 0.35); c.lineTo(0, len * 0.5); c.stroke();
      c.strokeStyle = '#5ad'; c.lineWidth = Math.max(1, def.w * ppc * 0.2); c.beginPath(); c.moveTo(0, len * 0.28); c.lineTo(0, len * 0.5); c.stroke();
      c.strokeStyle = 'rgba(15,15,15,0.8)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -len * 0.35); c.bezierCurveTo(-ppc * 3, -len, ppc * 2, -len * 1.4, 0, -len * 2.2); c.stroke();
      break;
    }
    case 'co2': {
      const r = Math.max(6, def.w * ppc * 0.55);
      c.fillStyle = 'rgba(190,215,235,0.35)'; c.strokeStyle = 'rgba(230,240,250,0.7)'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke();
      c.beginPath(); c.arc(0, 0, r * 0.5, 0, 7); c.stroke();
      c.strokeStyle = 'rgba(20,20,20,0.7)'; c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(ppc * 2, -r * 3, -ppc * 2, -r * 5, 0, -r * 8); c.stroke();
      break;
    }
    case 'filter': { // éponge (sol) ou sortie / aspiration
      if (def.id === 'sponge') {
        const w = def.w * ppc, h = def.h * ppc;
        const g = c.createLinearGradient(-w / 2, 0, w / 2, 0); g.addColorStop(0, '#1d2a30'); g.addColorStop(0.5, '#3a4a50'); g.addColorStop(1, '#1d2a30');
        rrect(c, -w / 2, -h, w, h * 0.7, w * 0.3); c.fillStyle = g; c.fill();
        c.fillStyle = 'rgba(0,0,0,0.4)'; for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(((i * 37) % 100 / 100 - 0.5) * w * 0.8, -h * 0.9 + ((i * 53) % 100) / 100 * h * 0.55, 1.2 + (i % 3), 0, 7); c.fill(); }
        c.fillStyle = '#d8dde0'; rrect(c, -w * 0.12, -h - h * 0.12, w * 0.24, h * 0.5, 2); c.fill();
      }
      break;
    }
    case 'feeder': {
      const w = def.w * ppc, h = def.h * ppc;
      c.fillStyle = '#e8eaec'; rrect(c, -w / 2, -h * 0.9, w, h * 0.9, 4); c.fill(); c.fillStyle = '#2a8fb0'; rrect(c, -w * 0.4, -h * 0.82, w * 0.8, h * 0.22, 3); c.fill();
      c.fillStyle = 'rgba(30,40,50,0.8)'; c.fillRect(-w * 0.22, 0, w * 0.44, h * 0.12);
      c.fillStyle = (st.stock ?? 0) > 0 ? '#3c8' : '#c33'; c.beginPath(); c.arc(w * 0.3, -h * 0.4, 1.8, 0, 7); c.fill();
      break;
    }
    case 'ato': {
      const w = def.w * ppc, h = def.h * ppc;
      c.fillStyle = '#d7e6ef'; rrect(c, -w / 2, -h, w, h * 0.8, 4); c.fill();
      c.fillStyle = '#4aa3d8'; const lvl = Math.max(0.05, (st.stock ?? 0) / 20); rrect(c, -w * 0.4, -h * 0.22 - (h * 0.5) * lvl, w * 0.8, (h * 0.5) * lvl, 2); c.fill();
      c.strokeStyle = '#223'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(w * 0.3, 0); c.lineTo(w * 0.3, h * 0.9); c.stroke();
      c.fillStyle = '#e8eef2'; c.fillRect(w * 0.22, h * 0.9, w * 0.16, h * 0.3);
      break;
    }
    case 'skimmer': case 'uv': break;
    default: break;
  }
  c.restore();
}

export function drawLightFixture(c: C, def: EqDef, st: EquipState, x: number, y: number, ppc: number, level: number, time: number) {
  const w = (def.len ?? 100) * ppc, h = Math.max(7, 4 * ppc);
  c.save(); c.translate(x, y);
  c.strokeStyle = 'rgba(40,45,50,0.9)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-w * 0.4, -h); c.lineTo(-w * 0.4, -h * 5); c.moveTo(w * 0.4, -h); c.lineTo(w * 0.4, -h * 5); c.stroke();
  const g = c.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#d5dbe0'); g.addColorStop(0.5, '#9aa4ad'); g.addColorStop(1, '#4a525a');
  rrect(c, -w / 2, -h / 2, w, h, 3); c.fillStyle = g; c.fill();
  if (level > 0.02 && st.broken !== 'dead') {
    const spec = def.spectrum === 'marine' ? '120,170,255' : def.spectrum === 'plant' ? '255,150,200' : '255,236,190';
    const lg = c.createLinearGradient(0, h / 2, 0, h * 2.6); lg.addColorStop(0, `rgba(${spec},${0.55 * level})`); lg.addColorStop(1, `rgba(${spec},0)`);
    c.fillStyle = lg; c.fillRect(-w / 2, h / 2, w, h * 2.2);
    c.fillStyle = `rgba(${spec},${0.95 * level})`; rrect(c, -w * 0.46, h * 0.2, w * 0.92, h * 0.18, 2); c.fill();
  }
  void time; c.restore();
}

/** Appareils du meuble technique. (x, floor) = centre-bas écran. */
export function drawCabinetUnit(c: C, def: EqDef, st: EquipState, x: number, floor: number, ppc: number, time: number) {
  const w = def.w * ppc, h = Math.min(def.h * ppc, 150 * ppc / 3);
  c.save(); c.translate(x, floor);
  const dead = st.broken === 'dead';
  switch (def.kind) {
    case 'filter': {
      if (def.id === 'sump') {
        const sw = def.w * ppc, sh = def.h * ppc * 0.7;
        c.fillStyle = 'rgba(120,170,200,0.22)'; c.strokeStyle = 'rgba(210,235,250,0.65)'; c.lineWidth = 1.5; rrect(c, -sw / 2, -sh, sw, sh, 3); c.fill(); c.stroke();
        c.fillStyle = 'rgba(40,120,180,0.28)'; c.fillRect(-sw / 2 + 2, -sh * 0.72, sw - 4, sh * 0.72 - 2);
        for (let i = 0; i < 3; i++) { c.fillStyle = ['#7a5a46', '#3b6a50', '#9a8a70'][i]; c.fillRect(-sw / 2 + sw * (0.07 + i * 0.22), -sh * 0.55, sw * 0.16, sh * 0.5); }
        c.strokeStyle = 'rgba(220,240,250,0.6)'; c.beginPath(); for (let i = 1; i < 3; i++) { c.moveTo(-sw / 2 + sw * i * 0.25, -sh); c.lineTo(-sw / 2 + sw * i * 0.25, -sh * 0.15); } c.stroke();
        c.fillStyle = '#1c2a33'; rrect(c, sw * 0.28, -sh * 0.55, sw * 0.08, sh * 0.5, 2); c.fill();
        break;
      }
      const g = metal(c, -w / 2, 0, w, '#4c5a66', '#1f272e');
      rrect(c, -w / 2, -h, w, h * 0.92, w * 0.18); c.fillStyle = g; c.fill();
      c.fillStyle = '#c9d2d9'; rrect(c, -w * 0.58, -h * 1.06, w * 1.16, h * 0.14, 3); c.fill();
      c.fillStyle = '#1b2227'; c.fillRect(-w * 0.1, -h * 0.65, w * 0.2, h * 0.08);
      c.fillStyle = dead ? '#c33' : st.clog > 0.6 ? '#e92' : '#3d9'; c.beginPath(); c.arc(0, -h * 0.5, Math.max(1.5, w * 0.04), 0, 7); c.fill();
      break;
    }
    case 'chiller': {
      rrect(c, -w / 2, -h * 0.8, w, h * 0.8, 4); c.fillStyle = '#23303a'; c.fill(); c.strokeStyle = '#7e90a0'; c.lineWidth = 1.5; c.stroke();
      c.strokeStyle = 'rgba(180,210,230,0.6)'; c.lineWidth = Math.max(1, ppc * 0.25); for (let i = 1; i < 7; i++) { c.beginPath(); c.moveTo(-w * 0.4, -h * 0.8 + i * h * 0.1); c.lineTo(w * 0.1, -h * 0.8 + i * h * 0.1); c.stroke(); }
      const a = st.duty ? (time / 30) % 6.28 : 0; c.beginPath(); c.arc(w * 0.22, -h * 0.4, h * 0.2, 0, 7); c.stroke(); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(w * 0.22, -h * 0.4); c.lineTo(w * 0.22 + Math.cos(a + i * 2.09) * h * 0.18, -h * 0.4 + Math.sin(a + i * 2.09) * h * 0.18); c.stroke(); }
      c.fillStyle = st.duty ? '#4cf' : '#456'; c.beginPath(); c.arc(-w * 0.35, -h * 0.12, 2, 0, 7); c.fill();
      break;
    }
    case 'skimmer': {
      const g = c.createLinearGradient(-w / 2, 0, w / 2, 0); g.addColorStop(0, 'rgba(180,205,220,0.35)'); g.addColorStop(0.5, 'rgba(235,245,252,0.5)'); g.addColorStop(1, 'rgba(150,175,195,0.35)');
      rrect(c, -w / 2, -h, w, h, w * 0.18); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(220,240,250,0.7)'; c.lineWidth = 1.2; c.stroke();
      if (st.on && !dead) { c.fillStyle = 'rgba(190,150,90,0.6)'; for (let i = 0; i < 18; i++) { c.beginPath(); c.arc(-w * 0.3 + ((i * 37) % 60) / 100 * w, -h * 0.9 + Math.sin(time / 500 + i) * h * 0.04 + ((i * 53) % 40) / 100 * h * 0.6, 1.4 + (i % 3) * 0.7, 0, 7); c.fill(); } }
      c.fillStyle = '#c7d0d6'; rrect(c, -w * 0.32, -h * 1.12, w * 0.64, h * 0.16, 3); c.fill();
      break;
    }
    case 'uv': {
      rrect(c, -w / 2, -h * 0.45, w * 1.0, h * 0.3, 4); c.fillStyle = '#26323b'; c.fill();
      c.fillStyle = st.on && !dead ? 'rgba(170,110,255,0.85)' : 'rgba(80,80,100,0.6)'; rrect(c, -w * 0.42, -h * 0.4, w * 0.84, h * 0.2, 3); c.fill();
      if (st.on && !dead) { c.shadowColor = '#a070ff'; c.shadowBlur = 12; c.fill(); c.shadowBlur = 0; }
      break;
    }
    case 'ro': {
      for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#d7dde2' : '#b9c4cc'; rrect(c, -w / 2 + i * w * 0.26, -h * 0.9, w * 0.2, h * 0.9, 3); c.fill(); }
      break;
    }
    case 'co2': break;
    default: break;
  }
  c.restore();
}
export function drawHose(c: C, x1: number, y1: number, x2: number, y2: number, ppc: number, col = 'rgba(25,30,36,0.92)', sag = 1) {
  c.save(); c.lineCap = 'round'; c.strokeStyle = col; c.lineWidth = Math.max(2.5, ppc * 1.4);
  c.beginPath(); c.moveTo(x1, y1); c.bezierCurveTo(x1, y1 + (y2 - y1) * 0.4 * sag + ppc * 8, x2, y2 - (y2 - y1) * 0.4 + ppc * 5, x2, y2); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = Math.max(1, ppc * 0.4); c.stroke(); c.restore();
}
