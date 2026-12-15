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
  let node: THREE.Object3D | null = null; let want = 'defaut'; let token = 0;
  async function set(id: string) {
    want = id; const my = ++token; const def = MEUBLES.find((m) => m.id === id);
    if (node) { root.remove(node); node = null; }
    if (!def?.model) { box.visible = true; return; }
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
      root.add(g); node = g; box.visible = false;
    } catch (e) { console.warn('meuble', id, e); box.visible = true; }
  }
  return { set, get current() { return want; } };
}
