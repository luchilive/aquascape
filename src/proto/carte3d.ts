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
  // flèches blanches : d'où part chaque jet de pompe ou de filtre et dans quelle direction il souffle (le moteur calcule le courant dans le plan de face)
  const arrows: THREE.ArrowHelper[] = [];
  function jets(t: Tank) {
    const J = mode === 'brassage' ? derive(t).flow.jets : [];
    while (arrows.length < J.length) { const a = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 10, 0xffffff, 4, 3); for (const m of [a.line, a.cone]) { const mt = m.material as THREE.Material; mt.depthTest = false; mt.transparent = true; mt.opacity = 0.95; m.renderOrder = 30; }   // transparentes : sinon la roche ou l'eau les recouvre
      root.add(a); arrows.push(a); }
    arrows.forEach((a, k) => { const j = J[k]; a.visible = !!j; if (!j) return; const r = j.ang * Math.PI / 180; a.position.set(j.x - L / 2, j.y, 1); a.setDirection(new THREE.Vector3(Math.cos(r), Math.sin(r), 0)); a.setLength(Math.min(40, 10 + j.q / 300), 4, 3); });
  }
  function refresh() {
    if (!mode) { mesh.visible = false; jets(getTank()); return; }
    const t = getTank(); jets(t); const c = construireCarte(t, mode); last = c; const Hin = derive(t).innerH;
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
