import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { glbLoader } from './glbfish';
import { patch } from './shading';
import { eqById } from '../data/equipment';

/** Équipements GLB de Codex (13 déc. 2026, artistiquement non validés par Lucas) : 1 unité = 1 cm, Y haut, +Z façade, pied à Y = 0, centré en X et Z.
 *  Seuls les appareils visibles dans le bac sont dessinés ; ceux rangés dans le meuble (filtres externes, décantation, groupe froid, écumeur, UV, osmoseur) restent invisibles, comme dans la réalité.
 *  Rampes et couvercle sont posés par `syncTop` ; sans rampe installée, la barre procédurale reste. */
const base = import.meta.env.BASE_URL || '/';
export const SHOWN = new Set(['sponge', 'heater100', 'heater300', 'heater500', 'pump2000', 'pump6000', 'wave12000', 'co2', 'probe_ph', 'probe_o2', 'probe_sal', 'feeder', 'ato', 'ato60']);
/** Rampes et couvercle : dessinés au-dessus du bac par `syncTop` (main.ts), à la largeur du bac. */
export const TOP = new Set(['led_fresh100', 'led_marine100', 'led_plant100', 'led_smart100', 'led_smart_marine100', 'lid_glass']);
/** Modèle utilisé par un appareil (l'osmolateur à grande réserve réutilise le modèle de l'osmolateur). */
const MODEL: Record<string, string> = { ato60: 'ato' };
const tpl = new Map<string, THREE.Group>(); const pending = new Set<string>();
export function preloadEquip(ids: string[]) {
  const l = glbLoader(); if (!l) return;
  for (const id of new Set(ids)) {
    if (!(SHOWN.has(id) || TOP.has(id)) || tpl.has(id) || pending.has(id)) continue; pending.add(id);
    const m = MODEL[id] ?? id; l.load(`${base}models/${m}/equipment_${m}_lod0.glb`, (g) => { tpl.set(id, g.scene); pending.delete(id); }, undefined, (e) => { console.warn('GLB équipement indisponible :', id, e); pending.delete(id); });
  }
}
/** Modèle prêt à poser (pied à Y = 0), ou null tant que le fichier n'est pas chargé. `size` : dimensions mesurées (cm), pour caler contre la vitre. */
export function makeEquip(id: string): { obj: THREE.Object3D; size: THREE.Vector3 } | null {
  const t = tpl.get(id); if (!t) return null;
  const root = SkeletonUtils.clone(t); const box = new THREE.Box3().setFromObject(root); const size = box.getSize(new THREE.Vector3());
  const cache = new Map<THREE.Material, THREE.Material>();
  root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return; m.frustumCulled = false;
    const src = m.material as THREE.MeshPhysicalMaterial; let c = cache.get(src);
    if (!c) { c = src.clone(); if (!(src.transmission > 0)) patch(c, { caustics: true, fogScale: 0.35 }); cache.set(src, c); }   // le verre garde son matériau d'origine
    m.material = c;
  });
  const g = new THREE.Group(); g.add(root); return { obj: g, size };
}
/** Hauteur du pied par rapport à la hauteur `y` du moteur : le moteur donne le centre des appareils muraux, le sol pour le filtre à mousse, le bord du bac pour le distributeur. */
export function baseOffset(id: string, h: number): number {
  const p = eqById(id).place;
  return p === 'wall' ? -h / 2 : id === 'ato' || id === 'ato60' ? -4 : 0;
}
