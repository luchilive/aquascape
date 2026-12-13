// Bulleurs en 3D : diffuseur posé au fond + filet de bulles qui monte jusqu'à la surface. Purement visuel (l'effet sur le bac vient de sim/flow.ts : agitation de surface).
// Le nombre de bulles suit le débit d'air de l'appareil ; rien n'est dessiné si l'appareil est arrêté, en panne ou sans courant.
import * as THREE from 'three';
import type { Tank } from '../core/types';
import { eqById } from '../data/equipment';
import { waterHeight } from '../sim/tank';

const MAXB = 900;
export function makeAir3D(root: THREE.Object3D, L: number, Dp: number, getTank: () => Tank) {
  const pos = new Float32Array(MAXB * 3); const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const cv = document.createElement('canvas'); cv.width = cv.height = 32; const cx = cv.getContext('2d')!;
  const gr = cx.createRadialGradient(16, 16, 2, 16, 16, 15); gr.addColorStop(0, 'rgba(255,255,255,.05)'); gr.addColorStop(0.7, 'rgba(255,255,255,.25)'); gr.addColorStop(0.88, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 32, 32);
  const mat = new THREE.PointsMaterial({ size: 0.9, sizeAttenuation: true, map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, opacity: 0.9, color: 0xeaf8ff });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 8; geo.setDrawRange(0, 0); root.add(pts);
  const stones = new Map<string, THREE.Object3D>();
  interface Src { uid: string; x: number; y: number; z: number; len: number; n: number; seed: number }
  let srcs: Src[] = []; let sig = '';
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8a8f92, roughness: 0.95 });

  function rebuild(t: Tank) {
    srcs = []; const live = new Set<string>();
    if (t.filled && (t.outage ?? 0) <= 0) for (const it of t.items) {
      if (it.kind !== 'equip') continue; const d = eqById(it.def); if (d.kind !== 'air') continue;
      const st = it.eq; if (!st || !st.on || st.broken === 'dead') continue;
      live.add(it.uid); const len = d.id === 'airbar' ? 60 : d.id === 'air300' ? 8 : 0;
      srcs.push({ uid: it.uid, x: it.x - L / 2, y: it.y, z: -Dp / 2 + it.z * Dp, len, n: Math.round(Math.min(220, 14 + (d.air ?? 100) / 5) * (st.power ?? 1)), seed: it.seed });
      if (!stones.has(it.uid)) {
        const m = d.id === 'airbar' ? new THREE.Mesh(new THREE.BoxGeometry(60, 1.2, 1.2), stoneMat) : new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, 2.2, 14), stoneMat);
        root.add(m); stones.set(it.uid, m);
      }
      const m = stones.get(it.uid)!; m.position.set(it.x - L / 2, it.y + 1.1, -Dp / 2 + it.z * Dp);
    }
    for (const [u, m] of stones) if (!live.has(u)) { root.remove(m); stones.delete(u); }
    // une pierre éteinte reste visible : on la garde quand même si l'appareil existe, mais arrêté
    for (const it of t.items) if (it.kind === 'equip' && eqById(it.def).kind === 'air' && !stones.has(it.uid) && it.eq) {
      const d = eqById(it.def); const m = d.id === 'airbar' ? new THREE.Mesh(new THREE.BoxGeometry(60, 1.2, 1.2), stoneMat) : new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, 2.2, 14), stoneMat);
      m.position.set(it.x - L / 2, it.y + 1.1, -Dp / 2 + it.z * Dp); root.add(m); stones.set(it.uid, m);
    }
  }
  return {
    update(T: number) {
      const t = getTank();
      const s = t.items.map((i) => i.kind === 'equip' && eqById(i.def).kind === 'air' ? `${i.uid}${i.x | 0}${i.y | 0}${i.z}${i.eq?.on ? 1 : 0}${i.eq?.broken ?? ''}${i.eq?.power ?? 1}` : '').join('|') + (t.filled ? 'F' : 'E') + ((t.outage ?? 0) > 0 ? 'O' : '');
      if (s !== sig) { sig = s; rebuild(t); }
      if (!srcs.length) { geo.setDrawRange(0, 0); return; }
      const wh = waterHeight(t); let k = 0;
      for (const sr of srcs) for (let i = 0; i < sr.n && k < MAXB; i++, k++) {
        const ph = ((i * 0.6180339 + sr.seed * 0.001) % 1), sp = 0.16 + 0.06 * ((i * 7) % 5) / 5;   // période de montée ≈ 6 s (aspect visuel, pas une mesure)
        const p = (T * sp + ph) % 1; const y = sr.y + 2 + p * Math.max(1, wh - sr.y - 2);
        const spread = sr.len > 0 ? ((i * 0.37 + sr.seed) % 1 - 0.5) * sr.len : (((i * 0.37) % 1) - 0.5) * 2.2;
        const wob = Math.sin(T * 2.3 + i * 1.7) * (0.25 + 0.5 * p);
        pos[k * 3] = sr.x + spread + wob; pos[k * 3 + 1] = y; pos[k * 3 + 2] = sr.z + Math.cos(T * 1.9 + i) * 0.2 * (0.3 + p);
      }
      geo.setDrawRange(0, k); (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    },
  };
}
