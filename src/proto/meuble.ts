import * as THREE from 'three';
import { glbLoader } from './glbfish';
import { patch } from './shading';

/** Meubles de la campagne 3 (pack D4). Le meuble de base est le caisson brun du monde ; les trois modèles de Codex le remplacent à la demande.
 *  Les kits fournis (100 cm par défaut) sont redimensionnés à la largeur du bac avec `fitCabinet` (livré par Codex), puis ajustés au bac par une mise à l'échelle
 *  en largeur, en profondeur et en hauteur : paramètre de conception (les modèles sont prévus pour 60 à 150 cm de large et 54 cm de profondeur). */
export const MEUBLES: { id: string; label: string; sub: string; model?: string }[] = [
  { id: 'defaut', label: 'Caisson brun', sub: 'meuble simple d’origine' },
  { id: 'chene', label: 'Chêne', sub: 'deux portes, poignées inox', model: 'env_cabinet_chene' },
  { id: 'blanc', label: 'Blanc moderne', sub: 'façade lisse', model: 'env_cabinet_blanc_moderne' },
  { id: 'acier', label: 'Acier', sub: 'caisson métallique', model: 'env_cabinet_acier' },
];

interface CabManifest { widths: number[]; layout: Record<string, { p: number[]; rule: string }> }
/** Port de `fitCabinet` (campagne3-cadre/D4/fit.js) : place les éléments de contrôle selon la largeur choisie parmi celles du manifeste. */
export function fitCabinet(scene: THREE.Object3D, manifest: CabManifest, width: number, angle = 0) {
  if (!manifest.widths.includes(width)) throw new Error('Largeur hors gamme');
  for (const [name, v] of Object.entries(manifest.layout)) {
    const obj = scene.getObjectByName(name); if (!obj) throw new Error(name);
    const f = (width - 5.92) / 94.08;
    obj.position.fromArray(v.p);
    if (v.rule === 'right') obj.position.x += width - 100;
    if (v.rule === 'edge') obj.position.x *= f;
    obj.scale.x = v.rule === 'span' ? width / 100 : v.rule === 'leaf' ? f : 1;
    if (name === 'door_l' || name === 'door_r') obj.rotation.y = (name === 'door_l' ? -1 : 1) * angle * Math.PI / 180;
  }
  scene.updateMatrixWorld(true);
}
/** Plus petite largeur du manifeste couvrant `need` cm (sinon la plus grande). */
export const pickWidth = (widths: number[], need: number) => widths.find((w) => w >= need) ?? widths[widths.length - 1];

const DEPTH = 56.7, HEIGHT = 80, DOOR_ANGLE = 0;
export function makeMeuble(root: THREE.Object3D, box: THREE.Mesh, L: number, Dp: number, base: string) {
  let node: THREE.Object3D | null = null; let want = 'defaut'; let token = 0; let suspended = false;
  const refresh = () => { box.visible = !suspended && !node; if (node) node.visible = !suspended; };
  async function set(id: string) {
    want = id; const my = ++token; const def = MEUBLES.find((m) => m.id === id);
    if (node) { root.remove(node); node = null; }
    if (!def?.model) { refresh(); return; }
    const ld = glbLoader(); if (!ld) return;
    try {
      const man = (await (await fetch(`${base}models/${def.model}/manifest.json`)).json()) as CabManifest;
      const gltf = await ld.loadAsync(`${base}models/${def.model}/${def.model}_lod0.glb`);
      if (my !== token || want !== id) return;
      const sc = gltf.scene; const w = pickWidth(man.widths, L + 8); fitCabinet(sc, man, w, DOOR_ANGLE);
      sc.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true; const mm = m.material as THREE.MeshStandardMaterial; patch(mm); });
      const g = new THREE.Group(); g.add(sc);
      g.scale.set((L + 8) / w, 72 / HEIGHT, (Dp + 8) / DEPTH);   // même emprise et même hauteur que le caisson d'origine
      g.position.set(-(L + 8) / 2, -73.2, -(Dp + 8) / 2);
      root.add(g); node = g; refresh();
    } catch (e) { console.warn('meuble', id, e); refresh(); }
  }
  /** Pièce de Codex active : elle apporte son propre meuble, le caisson et le meuble choisi sont masqués. */
  const suspend = (on: boolean) => { suspended = on; refresh(); };
  return { set, suspend, get current() { return want; } };
}

/** Pièces de la campagne 3 (pack Intérieurs) : salon et fishroom. Elles remplacent le mur et le bureau du monde ; le bac du jeu est posé sur le premier emplacement `tankSlots`
 *  (x, y, z, largeur, hauteur, profondeur en cm). La pièce est mise à l'échelle uniforme du bac (largeur du bac / largeur de l'emplacement) : paramètre de conception.
 *  Les autres emplacements de la fishroom restent vides (le jeu n'affiche qu'un bac à la fois). */
export const PIECES: { id: string; label: string; sub: string; model?: string }[] = [
  { id: 'aucune', label: 'Atelier sombre', sub: 'mur et bureau d’origine' },
  { id: 'salon', label: 'Salon', sub: 'le bac sur un meuble en chêne', model: 'env_room_salon' },
  { id: 'fishroom', label: 'Fishroom', sub: 'racks, six emplacements de bacs', model: 'env_room_fishroom' },
];
export function makePiece(root: THREE.Object3D, hide: { wall: THREE.Object3D; desk: THREE.Object3D }, L: number, base: string, onRoom: (on: boolean) => void) {
  let node: THREE.Object3D | null = null; let want = 'aucune'; let token = 0;
  async function set(id: string) {
    want = id; const my = ++token; const def = PIECES.find((m) => m.id === id);
    if (node) { root.remove(node); node = null; }
    hide.wall.visible = hide.desk.visible = true; onRoom(false);
    if (!def?.model) return;
    const ld = glbLoader(); if (!ld) return;
    try {
      const man = (await (await fetch(`${base}models/${def.model}/manifest.json`)).json()) as { tankSlots: number[][] };
      const gltf = await ld.loadAsync(`${base}models/${def.model}/${def.model}_lod0.glb`);
      if (my !== token || want !== id) return;
      const [sx, sy, sz, sw, , sd] = man.tankSlots[0]; const k = L / sw;
      const sc = gltf.scene; sc.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const c = o.name.startsWith('ceiling') || o.name.startsWith('shell'); m.castShadow = !c; m.receiveShadow = true; if (c) m.castShadow = false; });   // pas de brouillard d'eau (patch) : la pièce est hors du bac
      const g = new THREE.Group(); g.add(sc); g.scale.setScalar(k);
      g.position.set(-(sx + sw / 2) * k, -1.5 - sy * k, -(sz + sd / 2) * k);   // le fond du bac (y = 0) repose sur le dessus du meuble
      root.add(g); node = g; hide.wall.visible = hide.desk.visible = false; onRoom(true);
    } catch (e) { console.warn('pièce', id, e); }
  }
  return { set, get current() { return want; } };
}
