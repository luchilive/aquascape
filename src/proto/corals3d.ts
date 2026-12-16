import * as THREE from 'three';
import { glbLoader } from './glbfish';
import { patch } from './shading';
import { attachCoralShader, growthStages } from './coralshader';
import type { Coral } from '../core/types';
import { coralById } from '../data/corals';

/** Coraux GLB (lots Montipora / Acropora puis Sarcophyton / Xenia / Zoanthus de Codex ; les coraux mous passent par la branche « soft » du shader, choisie par `softCoralKind` dans les extras du matériau, clé de cache distincte). Une colonie = un groupe qui contient au plus 2 stades en fondu tramé.
 *  Les valeurs d'état (ouverture, blanchiment, perte de tissu) viennent du moteur ; leur traduction visuelle est une convention de rendu, pas un modèle biologique. */
const base = import.meta.env.BASE_URL || '/';
export const CORAL_MODELS = new Set(['montipora', 'acropora', 'sarcophyton', 'xenia', 'zoanthus', 'euphyllia', 'goniopora', 'tubastraea', 'cat_discosoma', 'cat_ricordea_yuma', 'cat_clavularia_viridis', 'cat_caulastrea_furcata', 'cat_seriatopora_hystrix']);
const STAGES = ['young', 'mature', 'dense'] as const;
/** Colonies en tapis/touffes (Zoanthus, Xenia) : le modèle est découpé en morceaux (grille 3×3 dans le plan du sol) que le jeu pose séparément sur la surface réelle de la roche,
 *  pour qu'aucun morceau ne flotte au bord d'une pente. Les géométries gardent leurs coordonnées d'origine (le shader en dépend) : seul `mesh.position.y` change. */
export const SPLIT_CORALS = new Set(['xenia', 'zoanthus']);
const SPLIT_GRID = 3;
export function splitGeometry(geo: THREE.BufferGeometry, grid = SPLIT_GRID): { geo: THREE.BufferGeometry; cx: number; cz: number }[] {
  const pos = geo.getAttribute('position'), idx = geo.getIndex(); const tris = idx ? idx.count / 3 : pos.count / 3;
  geo.computeBoundingBox(); const bb = geo.boundingBox!; const sx = Math.max(1e-6, bb.max.x - bb.min.x), sz = Math.max(1e-6, bb.max.z - bb.min.z);
  const vi = (t: number, k: number) => (idx ? idx.getX(t * 3 + k) : t * 3 + k);
  const cells = new Map<number, number[]>();
  for (let t = 0; t < tris; t++) {
    let x = 0, z = 0; for (let k = 0; k < 3; k++) { const v = vi(t, k); x += pos.getX(v) / 3; z += pos.getZ(v) / 3; }
    const cx = Math.min(grid - 1, Math.floor(((x - bb.min.x) / sx) * grid)), cz = Math.min(grid - 1, Math.floor(((z - bb.min.z) / sz) * grid)); const key = cz * grid + cx;
    (cells.get(key) ?? cells.set(key, []).get(key)!).push(t);
  }
  const out: { geo: THREE.BufferGeometry; cx: number; cz: number }[] = [];
  for (const [key, list] of cells) {
    const remap = new Map<number, number>(); const order: number[] = []; const index: number[] = [];
    for (const t of list) for (let k = 0; k < 3; k++) { const v = vi(t, k); let n = remap.get(v); if (n === undefined) { n = order.length; remap.set(v, n); order.push(v); } index.push(n); }
    const g = new THREE.BufferGeometry();
    for (const name of Object.keys(geo.attributes)) {
      const a = geo.getAttribute(name) as THREE.BufferAttribute, arr = new (a.array.constructor as new (n: number) => ArrayLike<number> & { [i: number]: number })(order.length * a.itemSize);
      order.forEach((v, i) => { for (let c = 0; c < a.itemSize; c++) arr[i * a.itemSize + c] = a.array[v * a.itemSize + c]; });
      g.setAttribute(name, new THREE.BufferAttribute(arr as unknown as THREE.TypedArray, a.itemSize, a.normalized));
    }
    g.setIndex(index); g.computeBoundingBox(); g.computeBoundingSphere();
    out.push({ geo: g, cx: bb.min.x + ((key % grid) + 0.5) * sx / grid, cz: bb.min.z + (Math.floor(key / grid) + 0.5) * sz / grid });
  }
  return out;
}
function splitScene(scene: THREE.Group) {
  const meshes: THREE.Mesh[] = []; scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
  for (const m of meshes) {
    const parts = splitGeometry(m.geometry); if (parts.length < 2) continue; const holder = new THREE.Group(); holder.name = 'pieces'; holder.position.copy(m.position); holder.quaternion.copy(m.quaternion); holder.scale.copy(m.scale);
    for (const p of parts) { const sm = new THREE.Mesh(p.geo, m.material); sm.userData.piece = { cx: p.cx, cz: p.cz }; holder.add(sm); }
    m.parent!.add(holder); m.parent!.remove(m);
  }
}
const tpl = new Map<string, { scene: THREE.Group; span: number }>();
const pending = new Set<string>();
const file = (id: string, st: string, lod: number) => `models/${id}/coral_${id}_${st}_lod${lod}.glb`;

export function preloadCorals(ids: string[]) {
  const l = glbLoader(); if (!l) return;
  for (const id of new Set(ids)) if (CORAL_MODELS.has(id)) for (const st of STAGES) for (const lod of [0, 1]) {
    const key = `${id}:${st}:${lod}`; if (tpl.has(key) || pending.has(key)) continue; pending.add(key);
    l.load(base + file(id, st, lod), (g) => { const b = new THREE.Box3().setFromObject(g.scene), s = b.getSize(new THREE.Vector3()); if (SPLIT_CORALS.has(id)) splitScene(g.scene); tpl.set(key, { scene: g.scene, span: Math.max(s.x, s.y, s.z) }); pending.delete(key); },
      undefined, (e) => { console.warn('Corail GLB indisponible :', key, e); pending.delete(key); });
  }
}
const ready = (id: string) => STAGES.every((st) => tpl.has(`${id}:${st}:0`));

/** Hauteur de la surface de la roche (monde) sous (x, z), en partant de `yTop` ; null si la roche n'est pas trouvée. */
export type GroundFn = (x: number, z: number, yTop: number) => number | null;
export interface CoralView { group: THREE.Group; setGround(fn: GroundFn | null): void; update(c: Coral, time: number, dist: number, flow: number): void; }
/** Vue 3D d'une colonie ; null tant que les modèles ne sont pas chargés (rien n'est affiché à la place : pas de corail procédural). */
export function makeCoralView(c: Coral): CoralView | null {
  if (!CORAL_MODELS.has(c.def) || !ready(c.def)) return null;
  const def = coralById(c.def); const start = def.startCm / def.adultCm;
  const group = new THREE.Group(); group.rotation.y = (c.seed % 628) / 100;
  let cur = ''; let ground: GroundFn | null = null; let groundKey = ''; let parts: { mesh: THREE.Object3D; mat: THREE.MeshStandardMaterial; ctl: ReturnType<typeof attachCoralShader>; span: number }[] = [];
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
    setGround(fn) { ground = fn; groundKey = ''; },
    update(co, time, dist, flow) {
      const growth = Math.min(1, Math.max(0, (co.size - start) / Math.max(0.05, 1 - start)));
      const gs = growthStages(growth); const lod = dist > 140 ? 1 : 0; const key = gs.map((s) => s.stage).join('+') + ':' + lod;
      if (key !== cur) { cur = key; build(gs.map((s) => s.stage), lod); }
      // Taille visée = envergure courante de la colonie (cm) ; chaque stade est remis à cette envergure pour que le fondu ne « saute » pas.
      const target = Math.max(2, co.size * def.adultCm);
      // Perte de tissu : convention graphique, nulle tant que la santé reste > 0,6 ; colonie morte = squelette nu.
      const loss = co.dead ? 1 : co.health >= 0.6 ? 0 : Math.min(0.95, ((0.6 - co.health) / 0.6) * 0.95);
      parts.forEach((p, i) => { const g = gs[i]; p.mesh.scale.setScalar(target / p.span); p.ctl.set({ polypOpen: co.dead ? 0 : co.open, bleach: Math.min(1, co.bleach), tissueLoss: loss, flow: Math.min(1, flow), time, variation: (((co.seed % 97) / 97) - 0.5) * 0.08, fade: g.weight, fadeSide: g.fadeSide }); });
      // Pose des morceaux sur la roche : recalculée seulement si la colonie, son stade, sa taille ou sa roche changent.
      if (ground && SPLIT_CORALS.has(co.def)) {
        const gk = `${cur}|${co.rock}|${co.x.toFixed(1)}|${co.y.toFixed(1)}|${co.z.toFixed(3)}|${Math.round(co.size * 40)}|${group.position.x.toFixed(1)}`;
        if (gk !== groundKey) {
          groundKey = gk; group.updateMatrixWorld(true); const limit = target * 0.4, v = new THREE.Vector3();
          for (const p of parts) { const s = p.mesh.scale.x; p.mesh.traverse((o) => { const pc = o.userData.piece; if (!pc) return; o.position.y = 0; p.mesh.updateMatrixWorld(true);
            v.set(pc.cx, 0, pc.cz); p.mesh.localToWorld(v); const gy = ground!(v.x, v.z, group.position.y + target * 0.5 + 4);
            o.position.y = gy == null ? 0 : Math.max(-limit, Math.min(limit, gy - group.position.y)) / s; }); }
        }
      }
    },
  };
}
