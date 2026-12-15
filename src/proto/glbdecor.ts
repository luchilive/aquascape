import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { glbLoader, shareSkeleton } from './glbfish';
import { patch } from './shading';

/** Plantes et décors GLB (lot 1 de Codex), avec repli procédural tant qu'ils ne sont pas chargés. 1 unité = 1 cm. */
const base = import.meta.env.BASE_URL || '/';
const PLANT_FILE: Record<string, string> = {
  vallisneria: 'plant_vallisneria-spiralis', crypto: 'plant_cryptocoryne-wendtii', sword: 'plant_echinodorus-grisebachii',
  anubias: 'plant_anubias-barteri-nana', javafern: 'plant_microsorum-pteropus',
  // Groupe 9 de Codex : COLOR_0 y est un masque (poids de flexion), pas une couleur -> vertexColors désactivé (voir MASK_COLOR0).
  ludwigia: 'plant_ludwigia-repens', cabomba: 'plant_cabomba-caroliniana', rotala: 'plant_rotala-rotundifolia',
  eleocharis: 'plant_eleocharis-parvula', chaeto: 'plant_chaetomorpha-linum', caulerpa: 'plant_caulerpa-prolifera',
};
// Campagne 3 (pack B) : dossier = plant_<id> ; l'attribut COLOR_0 y est aussi un masque d'animation, pas une couleur.
const NEW_PLANTS = ['bucephalandra', 'taxiphyllum_barbieri', 'vesicularia_montagnei', 'monte_carlo', 'hemianthus_callitrichoides', 'glossostigma', 'staurogyne_repens', 'alternanthera_reineckii', 'limnophila_sessiliflora', 'ceratophyllum_demersum', 'riccia_fluitans', 'nymphaea_lotus', 'salvinia_natans', 'lemna_minor'];
const PLANT_DIR: Record<string, string> = {};
for (const id of NEW_PLANTS) { PLANT_FILE[id] = `plant_${id}`; PLANT_DIR[id] = `plant_${id}`; }
PLANT_FILE.javafern_trident = 'variant_javafern_trident'; PLANT_DIR.javafern_trident = 'variant_javafern_trident';
const plantDir = (id: string) => PLANT_DIR[id] ?? id;
const MASK_COLOR0 = new Set(['ludwigia', 'cabomba', 'rotala', 'eleocharis', 'chaeto', 'caulerpa', ...NEW_PLANTS, 'javafern_trident']);
const STAGES = ['young', 'mature', 'dense'] as const;
/** Roches et bois GLB de Codex (lot décors-sols) : préfixe de fichier et nombre de tailles livrées ; la taille demandée est ramenée à la plus grande disponible. */
const PROP_FILE: Record<string, string> = {
  seiryu: 'rock_seiryu', mopani: 'wood_mopani', dragon: 'rock_dragon', limestone: 'rock_limestone', lava: 'rock_lava', slate: 'rock_slate',
  liverock: 'rock_liverock', dryrock: 'rock_dryrock', mangrove: 'wood_mangrove', driftwood: 'wood_driftwood',
};
const PROP_SIZES: Record<string, number> = { seiryu: 3, mopani: 3, dragon: 3, limestone: 3, lava: 3, liverock: 3, slate: 2, dryrock: 2, mangrove: 2, driftwood: 2 };
/** Formes livrées par Codex pour chaque matière (0 à 2) : chaque pièce posée en reçoit une selon sa graine, pour que deux roches du même type ne se ressemblent pas. */
export const PROP_FORMS = 3;
export const propForm = (seed: number) => Math.floor((((seed * 7.31) % 1) + 1) % 1 * PROP_FORMS);
const propFile = (def: string, size: number, form: number) => `models/${def}/${PROP_FILE[def]}_${form}_${Math.min(size + 1, PROP_SIZES[def] ?? 3)}_lod0.glb`;

interface Tpl { scene: THREE.Group; clip?: THREE.AnimationClip; }
const tpl = new Map<string, Tpl>();
const pending = new Set<string>();
const mixers: THREE.AnimationMixer[] = [];

function load(key: string, path: string) {
  const l = glbLoader(); if (!l || tpl.has(key) || pending.has(key)) return;
  pending.add(key);
  l.load(base + path, (g) => { tpl.set(key, { scene: g.scene, clip: g.animations[0] }); pending.delete(key); }, undefined, (e) => { console.warn('GLB décor indisponible, repli procédural :', key, e); pending.delete(key); });
}
/** Précharge tout ce que le bac utilise (appel idempotent). */
export function preloadDecor(plants: string[], props: { def: string; size: number; seed: number }[]) {
  for (const id of new Set(plants)) { const f = PLANT_FILE[id]; if (f) for (const st of STAGES) load(`${id}:${st}`, `models/${plantDir(id)}/${f}_${st}_lod0.glb`); }
  for (const p of props) { const f = PROP_FILE[p.def]; if (f) { const fm = propForm(p.seed); load(`${p.def}:${p.size}:${fm}`, propFile(p.def, p.size, fm)); } }
}
const finish = (root: THREE.Object3D, noVertexColors = false) => {
  const cache = new Map<THREE.Material, THREE.Material>();
  root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true;
    const src = m.material as THREE.MeshStandardMaterial; let c = cache.get(src) as THREE.MeshStandardMaterial | undefined;
    if (!c) { c = src.clone(); if (noVertexColors) c.vertexColors = false; patch(c); cache.set(src, c); } m.material = c;
  });
};
/** Plante GLB au stade correspondant à sa hauteur ; null tant que les fichiers ne sont pas là. */
export function makeGLBPlant(id: string, startH: number, maxH: number, H: number, seed: number): THREE.Object3D | null {
  if (!PLANT_FILE[id]) return null;
  const f = (H - startH) / Math.max(1, maxH - startH); const st = f < 0.33 ? 'young' : f < 0.75 ? 'mature' : 'dense';
  const t = tpl.get(`${id}:${st}`); if (!t) return null;
  const hSt = st === 'young' ? startH : st === 'dense' ? maxH : (startH + maxH) / 2;
  const root = SkeletonUtils.clone(t.scene); shareSkeleton(root); finish(root, MASK_COLOR0.has(id));
  const grp = new THREE.Group(); grp.add(root);
  const k = Math.min(1.3, Math.max(0.75, H / hSt)); grp.scale.setScalar(k * (0.94 + ((seed * 7.3) % 1) * 0.12));
  if (t.clip) { const mx = new THREE.AnimationMixer(root); const a = mx.clipAction(t.clip); a.time = (seed * 3.7) % t.clip.duration; a.play(); mixers.push(mx); }
  return grp;
}
/** Roche / racine GLB (forme choisie par la graine, taille 0-2 du jeu = 1-3 du fichier). */
export function makeGLBProp(def: string, size: number, seed: number): THREE.Object3D | null {
  const t = tpl.get(`${def}:${size}:${propForm(seed)}`); if (!t) return null;
  const root = SkeletonUtils.clone(t.scene); finish(root); const grp = new THREE.Group(); grp.add(root); return grp;
}
/** Modèle de vignette (boutique) : plante au stade adulte, ou roche / racine (forme 0, taille moyenne) ; null si le fichier manque. `noVertexColors` = masque de flexion, pas une couleur. */
export async function decorForThumb(kind: 'plant' | 'hard', id: string): Promise<{ scene: THREE.Object3D; noVertexColors: boolean } | null> {
  const l = glbLoader(); if (!l) return null;
  const path = kind === 'plant' ? (PLANT_FILE[id] ? `models/${plantDir(id)}/${PLANT_FILE[id]}_mature_lod0.glb` : null) : (PROP_FILE[id] ? propFile(id, 1, 0) : null);
  if (!path) return null;
  try { const g = await l.loadAsync(base + path); return { scene: g.scene, noVertexColors: kind === 'plant' && MASK_COLOR0.has(id) }; } catch { return null; }
}
export const updateDecor = (dt: number) => { for (const m of mixers) m.update(dt); };
