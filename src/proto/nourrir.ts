// Nourrissage dans la vue 3D : bouton + sélection de la nourriture en stock, particules rendues depuis la simulation (tank.food).
import * as THREE from 'three';
import type { Game, Tank } from '../core/types';
import { FOODS } from '../data/equipment';
import { feedParticles } from '../sim/game';

const COL: Record<string, number> = { flakes: 0xe9b36a, micro: 0xc98b57, pellets: 0x9c6a3f, frozen: 0xd9705f, wafer: 0x6f8f4a, nori: 0x2f6b3a };
const MAX = 320;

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
    refresh(); const t = getTank(); const k = Math.min(MAX, t.food.length);
    for (let i = 0; i < k; i++) {
      const p = t.food[i]; pos[i * 3] = p.x - L / 2; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = -Dp / 2 + p.z * Dp;
      const c = COL[p.kind] ?? 0xddc08a; col[i * 3] = ((c >> 16) & 255) / 255; col[i * 3 + 1] = ((c >> 8) & 255) / 255; col[i * 3 + 2] = (c & 255) / 255;
    }
    geo.setDrawRange(0, k); geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  }
  return { feed, update, el: wrap };
}
