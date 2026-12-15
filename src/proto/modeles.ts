// Chargeur de petits modèles GLB de la campagne 3 (œufs, nids, algues, aliments) avec les trois niveaux de détail, et textures KTX2 de salissures.
// Un modèle absent ne casse rien : `get` renvoie null et l'appelant garde son rendu de repli.
import * as THREE from 'three';
import { glbLoader, ktx2 } from './glbfish';
import { patch } from './shading';

const base = import.meta.env.BASE_URL || '/';
const tpl = new Map<string, THREE.Object3D>(); const pending = new Set<string>();

/** Chemin d'un modèle de la campagne 3 : `models/<id>/<id>_lod<N>.glb` (sauf les juvéniles). */
/** Les objets « organiques » de la série 43 (déchets, feuilles, mues, coquilles, squelettes) ont un préfixe de fichier `organic_`. */
const ORGANIC = /^(feces_|leaf_|exuvia_|shell_empty_|skeleton_|plant_debris)/;
export const modelPath = (id: string, lod = 0) => `models/${id}/${ORGANIC.test(id) ? 'organic_' : ''}${id}_lod${lod}.glb`;

export function loadModel(id: string, lod = 0): void {
  const k = id + ':' + lod; const l = glbLoader(); if (!l || tpl.has(k) || pending.has(k)) return; pending.add(k);
  l.load(base + modelPath(id, lod), (g) => { g.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.frustumCulled = false; const mt = m.material as THREE.MeshStandardMaterial; patch(mt, { caustics: true, fogScale: 0.35 }); } }); tpl.set(k, g.scene); pending.delete(k); },
    undefined, (e) => { console.warn('Modèle indisponible :', k, e); pending.delete(k); });
}
export const getModel = (id: string, lod = 0): THREE.Object3D | null => tpl.get(id + ':' + lod) ?? null;
/** Première géométrie + matériau du modèle (pour un rendu instancié) ; null si non chargé ou sans maillage. */
export function firstMesh(id: string, lod = 0): THREE.Mesh | null {
  const g = getModel(id, lod); if (!g) return null; let r: THREE.Mesh | null = null; g.traverse((o) => { if (!r && (o as THREE.Mesh).isMesh) r = o as THREE.Mesh; }); return r;
}

/** Décalages d'UV des trois stades d'œuf (atlas 256², cellules fraîche / embryon / œillé) donnés par les manifestes de Codex. */
export const STAGE_UV: [number, number][] = [[0, 0], [0.5, 0], [0, 0.5]];
const staged = new Map<string, THREE.Object3D>();
/** Copie du modèle dont les matériaux pointent la cellule d'atlas du stade (0 frais, 1 embryon, 2 œillé). Les copies partagent géométrie et matériaux. */
export function stagedModel(id: string, stage: number, lod = 0): THREE.Object3D | null {
  const k = `${id}:${lod}:${stage}`; let p = staged.get(k);
  if (!p) {
    const src = getModel(id, lod); if (!src) return null; p = src.clone(true); const cache = new Map<THREE.Material, THREE.Material>();
    p.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const s = m.material as THREE.MeshStandardMaterial; let c = cache.get(s) as THREE.MeshStandardMaterial | undefined;
      if (!c) { c = s.clone(); if (c.map) { c.map = c.map.clone(); c.map.offset.set(STAGE_UV[stage][0], STAGE_UV[stage][1]); c.map.needsUpdate = true; } cache.set(s, c); } m.material = c; });
    staged.set(k, p);
  }
  return p.clone(true);
}
/** Stade d'œuf d'après le temps restant avant l'éclosion (tiers de la durée d'incubation — paramètre de conception). */
export const eggStage = (t: number, t0: number) => { const f = t0 > 0 ? t / t0 : 0; return f > 0.66 ? 0 : f > 0.33 ? 1 : 2; };

const texCache = new Map<string, THREE.Texture>();
/** Texture KTX2 de salissure (tuilable) ; null tant qu'elle n'est pas chargée. */
export function grimeTexture(id: string): THREE.Texture | null {
  const have = texCache.get(id); if (have) return have; const k = ktx2(); if (!k || pending.has('tex:' + id)) return null; pending.add('tex:' + id);
  k.load(`${base}models/${id}/${id}_baseColor.ktx2`, (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; texCache.set(id, t); }, undefined, (e) => console.warn('Texture indisponible :', id, e));
  return null;
}
