// Nourrissage dans la vue 3D : bouton + sélection de la nourriture en stock, particules rendues depuis la simulation (tank.food).
import * as THREE from 'three';
import type { Game, Tank } from '../core/types';
import { FOODS } from '../data/equipment';
import { feedParticles } from '../sim/game';
import { loadModel, getModel } from './modeles';

const COL: Record<string, number> = { flakes: 0xe9b36a, micro: 0xc98b57, pellets: 0x9c6a3f, frozen: 0xd9705f, wafer: 0x6f8f4a, nori: 0x2f6b3a };
const MAX = 320;
/** Aliments dessinés avec le modèle 3D de Codex (échelle : largeur du modèle = 1 cm ; paramètres de conception). Les autres (micro, nori) restent des points. */
const MODEL: Record<string, { id: string; scale: number }> = { pellets: { id: 'food_pellet', scale: 0.55 }, wafer: { id: 'food_wafer', scale: 1.6 }, flakes: { id: 'food_flake_cluster', scale: 0.9 }, frozen: { id: 'food_frozen_cube', scale: 0.8 } };
const POOL = 90;

/** Nombre de particules lâchées : proportionnel au nombre de poissons vivants — paramètre de conception (les conséquences d'un excès viennent de la simulation). */
export function dose(food: { mass: number }, live: number): number {
  return food.mass <= 1.5 ? Math.min(40, Math.max(4, live)) : Math.min(12, Math.max(2, Math.round(live * 0.4)));
}

export function makeNourrir(getG: () => Game, getTank: () => Tank, root: THREE.Object3D, L: number, Dp: number, onChange: () => void) {
  const pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3), siz = new Float32Array(MAX);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const cv = document.createElement('canvas'); cv.width = cv.height = 32; const cx = cv.getContext('2d')!;
  const gr = cx.createRadialGradient(16, 16, 1, 16, 16, 15); gr.addColorStop(0, '#fff'); gr.addColorStop(0.7, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 32, 32);
  const mat = new THREE.PointsMaterial({ size: 2.6, sizeAttenuation: true, map: new THREE.CanvasTexture(cv), vertexColors: true, transparent: true, depthWrite: false, alphaTest: 0.05 });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 6; geo.setDrawRange(0, 0); root.add(pts); void siz;

  for (const m of Object.values(MODEL)) loadModel(m.id);
  const pools = new Map<string, THREE.Object3D[]>(); const grp = new THREE.Group(); grp.name = 'aliments'; root.add(grp);
  const poolFor = (kind: string): THREE.Object3D[] | null => { let p = pools.get(kind); if (p) return p; const m = MODEL[kind]; const src = m && getModel(m.id); if (!src) return null; p = []; for (let i = 0; i < POOL; i++) { const o = src.clone(true); o.scale.setScalar(m.scale); o.visible = false; grp.add(o); p.push(o); } pools.set(kind, p); return p; };

  const sel = document.createElement('select'); sel.id = 'feedsel'; sel.title = 'Nourriture à donner';
  const btn = document.createElement('button'); btn.id = 'feedbtn'; btn.textContent = 'Nourrir'; btn.title = 'Nourrir les poissons (N)';
  const msg = document.createElement('span'); msg.id = 'feedmsg';
  const wrap = document.createElement('span'); wrap.id = 'feedwrap'; wrap.append(btn, sel, msg);
  document.getElementById('top')?.append(wrap);
  let msgT = 0; const say = (s: string) => { msg.textContent = s; clearTimeout(msgT); msgT = window.setTimeout(() => { msg.textContent = ''; }, 3500); };

  let lastKey = '';
  function refresh() {
    const g = getG(), t = getTank(); const live = t.fish.filter((f) => f.state !== 'dead').length;
    wrap.style.display = t.filled && live > 0 ? '' : 'none';
    const have = FOODS.filter((f) => (g.inv[f.id] ?? 0) > 0);
    const key = have.map((f) => f.id + Math.floor((g.inv[f.id] ?? 0) * 10)).join(',');
    if (key === lastKey) return; lastKey = key; const cur = sel.value;
    sel.innerHTML = (have.length ? have : FOODS.slice(0, 1)).map((f) => `<option value="${f.id}">${f.fr} (${Math.floor((g.inv[f.id] ?? 0) * 10) / 10} kg)</option>`).join('');
    if (cur && have.some((f) => f.id === cur)) sel.value = cur;
  }
  function feed() {
    const g = getG(), t = getTank(); const live = t.fish.filter((f) => f.state !== 'dead').length;
    if (!t.filled || !live) return say('Rien à nourrir.');
    const f = FOODS.find((x) => x.id === sel.value) ?? FOODS[0];
    if ((g.inv[f.id] ?? 0) <= 0) return say(`Plus de ${f.fr.toLowerCase()} : à acheter dans Internet › Produits.`);
    const n = feedParticles(g, t, f.id, L / 2 + (Math.random() - 0.5) * L * 0.3, dose(f, live));
    say(n ? `${f.fr} : ${n} part. distribuées.` : 'Rien n’a été distribué.'); lastKey = ''; refresh(); if (n) onChange();
  }
  btn.onclick = feed;

  function update() {
    refresh(); const t = getTank(); let k = 0; const used = new Map<string, number>(); const seenPools = new Set<THREE.Object3D[]>();
    for (let i = 0; i < Math.min(MAX, t.food.length); i++) {
      const p = t.food[i]; const px = p.x - L / 2, pz = -Dp / 2 + p.z * Dp; const pool = poolFor(p.kind); const n = used.get(p.kind) ?? 0;
      if (pool && n < POOL) { const o = pool[n]; used.set(p.kind, n + 1); seenPools.add(pool); o.visible = true; o.position.set(px, p.y + (p.landed ? 0.2 : 0), pz); o.rotation.set(p.landed ? 0 : p.id * 0.7, p.id * 1.3, p.landed ? 0 : p.id * 0.4); continue; }
      pos[k * 3] = px; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = pz;
      const c = COL[p.kind] ?? 0xddc08a; col[k * 3] = ((c >> 16) & 255) / 255; col[k * 3 + 1] = ((c >> 8) & 255) / 255; col[k * 3 + 2] = (c & 255) / 255; k++;
    }
    for (const [kind, pool] of pools) for (let j = used.get(kind) ?? 0; j < pool.length; j++) pool[j].visible = false;
    geo.setDrawRange(0, k); geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  }
  return { feed, update, el: wrap };
}
