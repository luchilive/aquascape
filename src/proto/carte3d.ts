// Carte de couleurs (vert / jaune / rouge) affichée dans le bac depuis le panneau Matériel : un plan translucide à mi-profondeur, recalculé à la demande.
import * as THREE from 'three';
import type { Tank } from '../core/types';
import { derive } from '../sim/tank';
import { construireCarte, rampe, type Carte, type CarteMode } from '../sim/carte';

export interface Carte3D { set(mode: CarteMode | null): void; readonly mode: CarteMode | null; refresh(): void; legende(): Carte | null }

export function makeCarte3D(root: THREE.Object3D, L: number, getTank: () => Tank): Carte3D {
  const small = document.createElement('canvas'); const cv = document.createElement('canvas'); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = tex.magFilter = THREE.LinearFilter;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); mesh.renderOrder = 20; mesh.visible = false; root.add(mesh);
  let mode: CarteMode | null = null; let last: Carte | null = null;
  function refresh() {
    if (!mode) { mesh.visible = false; return; }
    const t = getTank(); const c = construireCarte(t, mode); last = c; const Hin = derive(t).innerH;
    small.width = c.w; small.height = c.h; const sctx = small.getContext('2d')!; const img = sctx.createImageData(c.w, c.h);
    for (let k = 0; k < c.score.length; k++) { const s = c.score[k]; const o = k * 4; if (Number.isNaN(s)) { img.data[o + 3] = 0; continue; } const [r, g, b] = rampe(s); img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b; img.data[o + 3] = 255; }
    sctx.putImageData(img, 0, 0);
    // agrandi avec lissage : les cellules du moteur (56 × 28) ne doivent pas se voir comme des blocs
    cv.width = c.w * 6; cv.height = c.h * 6; const ctx = cv.getContext('2d')!; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(small, 0, 0, cv.width, cv.height); tex.needsUpdate = true;
    // la grille couvre toute la hauteur intérieure (les cellules hors de l'eau sont transparentes)
    mesh.scale.set(L, Hin, 1); mesh.position.set(0, Hin / 2, 0); mesh.visible = true;
  }
  return { set(m) { mode = m; refresh(); }, get mode() { return mode; }, refresh, legende: () => (mode ? last : null) };
}
