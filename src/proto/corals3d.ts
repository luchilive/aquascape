import * as THREE from 'three';
import { glbLoader } from './glbfish';
import { patch } from './shading';
import { attachCoralShader, growthStages } from './coralshader';
import type { Coral } from '../core/types';
import { coralById } from '../data/corals';

/** Coraux GLB (lots Montipora / Acropora puis Sarcophyton / Xenia / Zoanthus de Codex ; les coraux mous passent par la branche « soft » du shader, choisie par `softCoralKind` dans les extras du matériau, clé de cache distincte). Une colonie = un groupe qui contient au plus 2 stades en fondu tramé.
 *  Les valeurs d'état (ouverture, blanchiment, perte de tissu) viennent du moteur ; leur traduction visuelle est une convention de rendu, pas un modèle biologique. */
const base = import.meta.env.BASE_URL || '/';
export const CORAL_MODELS = new Set(['montipora', 'acropora', 'sarcophyton', 'xenia', 'zoanthus']);
const STAGES = ['young', 'mature', 'dense'] as const;
const tpl = new Map<string, { scene: THREE.Group; span: number }>();
const pending = new Set<string>();
const file = (id: string, st: string, lod: number) => `models/${id}/coral_${id}_${st}_lod${lod}.glb`;

export function preloadCorals(ids: string[]) {
  const l = glbLoader(); if (!l) return;
  for (const id of new Set(ids)) if (CORAL_MODELS.has(id)) for (const st of STAGES) for (const lod of [0, 1]) {
    const key = `${id}:${st}:${lod}`; if (tpl.has(key) || pending.has(key)) continue; pending.add(key);
    l.load(base + file(id, st, lod), (g) => { const b = new THREE.Box3().setFromObject(g.scene), s = b.getSize(new THREE.Vector3()); tpl.set(key, { scene: g.scene, span: Math.max(s.x, s.y, s.z) }); pending.delete(key); },
      undefined, (e) => { console.warn('Corail GLB indisponible :', key, e); pending.delete(key); });
  }
}
const ready = (id: string) => STAGES.every((st) => tpl.has(`${id}:${st}:0`));

export interface CoralView { group: THREE.Group; update(c: Coral, time: number, dist: number, flow: number): void; }
/** Vue 3D d'une colonie ; null tant que les modèles ne sont pas chargés (rien n'est affiché à la place : pas de corail procédural). */
export function makeCoralView(c: Coral): CoralView | null {
  if (!CORAL_MODELS.has(c.def) || !ready(c.def)) return null;
  const def = coralById(c.def); const start = def.startCm / def.adultCm;
  const group = new THREE.Group(); group.rotation.y = (c.seed % 628) / 100;
  let cur = ''; let parts: { mesh: THREE.Object3D; mat: THREE.MeshStandardMaterial; ctl: ReturnType<typeof attachCoralShader>; span: number }[] = [];
  const build = (names: string[], lod: number) => {
    for (const p of parts) group.remove(p.mesh); parts = [];
    for (const st of names) {
      const t = tpl.get(`${c.def}:${st}:${lod}`) ?? tpl.get(`${c.def}:${st}:0`)!; const root = t.scene.clone(true); let mat!: THREE.MeshStandardMaterial; let ctl!: ReturnType<typeof attachCoralShader>;
      root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true;
        if (!mat) { mat = (m.material as THREE.MeshStandardMaterial).clone(); ctl = attachCoralShader(mat); const K0 = mat.customProgramCacheKey(); const A = mat.onBeforeCompile; patch(mat, { caustics: true, fogScale: 0.1 }); const B = mat.onBeforeCompile; mat.onBeforeCompile = (sh, r) => { A(sh, r); B(sh, r); }; mat.customProgramCacheKey = () => K0 + '+patch'; mat.needsUpdate = true; }
        m.material = mat; });
      group.add(root); parts.push({ mesh: root, mat, ctl, span: t.span });
    }
  };
  return {
    group,
    update(co, time, dist, flow) {
      const growth = Math.min(1, Math.max(0, (co.size - start) / Math.max(0.05, 1 - start)));
      const gs = growthStages(growth); const lod = dist > 140 ? 1 : 0; const key = gs.map((s) => s.stage).join('+') + ':' + lod;
      if (key !== cur) { cur = key; build(gs.map((s) => s.stage), lod); }
      // Taille visée = envergure courante de la colonie (cm) ; chaque stade est remis à cette envergure pour que le fondu ne « saute » pas.
      const target = Math.max(2, co.size * def.adultCm);
      // Perte de tissu : convention graphique, nulle tant que la santé reste > 0,6 ; colonie morte = squelette nu.
      const loss = co.dead ? 1 : co.health >= 0.6 ? 0 : Math.min(0.95, ((0.6 - co.health) / 0.6) * 0.95);
      parts.forEach((p, i) => { const g = gs[i]; p.mesh.scale.setScalar(target / p.span); p.ctl.set({ polypOpen: co.dead ? 0 : co.open, bleach: Math.min(1, co.bleach), tissueLoss: loss, flow: Math.min(1, flow), time, variation: (((co.seed % 97) / 97) - 0.5) * 0.08, fade: g.weight, fadeSide: g.fadeSide }); });
    },
  };
}
