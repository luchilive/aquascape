import * as THREE from 'three';
import { glbLoader } from './glbfish';

/** Sols de Codex (lot décors-sols) : chaque sol est livré en tuiles de 32 cm avec ses cartes (couleur, relief, rugosité/occlusion).
 *  On reprend ces cartes pour habiller le champ de hauteurs du jeu (qui garde la pente, les buttes et la jupe) : elles remplacent la texture de grain procédurale. */
const base = import.meta.env.BASE_URL || '/';
export const SOIL_IDS = new Set(['quartz', 'gravel', 'aquasoil', 'aragonite', 'coral']);
/** Côté d'une tuile livrée (cm). */
export const SOIL_TILE_CM = 32;

interface Maps { map: THREE.Texture; normalMap: THREE.Texture; orm: THREE.Texture; }
const cache = new Map<string, Promise<Maps | null>>();

function loadMaps(id: string): Promise<Maps | null> {
  let p = cache.get(id); if (p) return p;
  const l = glbLoader();
  if (!l) return Promise.resolve(null);
  p = new Promise<Maps | null>((res) => {
    l.load(`${base}models/${id}/substrate_${id}_0_lod0.glb`, (g) => {
      let m: THREE.MeshStandardMaterial | null = null;
      g.scene.traverse((o) => { const me = o as THREE.Mesh; if (me.isMesh && !m) m = me.material as THREE.MeshStandardMaterial; });
      const mm = m as THREE.MeshStandardMaterial | null;
      if (!mm || !mm.map || !mm.normalMap || !mm.roughnessMap) { res(null); return; }
      res({ map: mm.map, normalMap: mm.normalMap, orm: mm.roughnessMap });
    }, undefined, (e) => { console.warn('GLB sol indisponible, repli procédural :', id, e); res(null); });
  });
  cache.set(id, p); return p;
}

/** Applique les cartes du sol dès qu'elles sont chargées ; tant que ce n'est pas fait (ou si elles manquent), le sol garde son rendu procédural. */
export function applySoil(mat: THREE.MeshStandardMaterial, geo: THREE.BufferGeometry, id: string, L: number, D: number) {
  if (!SOIL_IDS.has(id)) return;
  void loadMaps(id).then((mp) => {
    if (!mp) return;
    const rep = (t: THREE.Texture) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(L / SOIL_TILE_CM, D / SOIL_TILE_CM); c.anisotropy = 4; c.needsUpdate = true; return c; };
    mat.map = rep(mp.map); mat.normalMap = rep(mp.normalMap); mat.normalScale.set(1, 1);
    const orm = rep(mp.orm); mat.roughnessMap = orm; mat.aoMap = orm; mat.aoMapIntensity = 0.8; mat.roughness = 1; mat.bumpMap = null;
    // Les couleurs de sommet ne portent plus que la variation à grande échelle (teinte atténuée) : la couleur vient de la texture de Codex.
    const col = geo.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < col.count; i++) {
      const r = col.getX(i), g = col.getY(i), b = col.getZ(i); const mx = Math.max(r, g, b, 1e-4);
      col.setXYZ(i, 0.78 + 0.22 * (r / mx) * Math.min(1.3, mx * 1.6), 0.78 + 0.22 * (g / mx) * Math.min(1.3, mx * 1.6), 0.78 + 0.22 * (b / mx) * Math.min(1.3, mx * 1.6));
    }
    col.needsUpdate = true; mat.needsUpdate = true;
  });
}
