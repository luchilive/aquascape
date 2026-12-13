import * as THREE from 'three';
import { glbLoader } from './glbfish';
import { patch } from './shading';
import type { World } from './world';

/**
 * Fonds 3D de Codex (lot G « fonds-3d ») : trois décors derrière la vitre arrière du bac.
 * Seuls les plans éloigné et médian sont utilisés (le plan proche déborde de 2,4 m vers l'observateur, il traverserait le bac).
 * Les plans partagent une origine commune et ne sont jamais recentrés séparément ; ils sont rognés aux limites du bac (hauteur, largeur)
 * pour que rien ne dépasse au-dessus de l'eau ou sur les côtés. Purement décoratif : aucune collision, aucune entité de simulation.
 */
export const FONDS: [string, string][] = [['none', 'Peint'], ['amazon', 'Amazonien'], ['japan', 'Japonais'], ['reef', 'Récif']];
const LAYERS = ['far', 'middle'] as const;
const base = import.meta.env.BASE_URL || '/';
const KEY = 'aquascape.fond';
const MIDDLE_FRONT = -21;   // z (cm) du bord avant du plan médian dans la composition : il est posé contre la vitre arrière

export function initialFond(): string {
  const q = new URLSearchParams(location.search).get('fond');
  const v = q ?? (() => { try { return localStorage.getItem(KEY); } catch { return null; } })();
  return FONDS.some(([id]) => id === v) ? v! : 'none';
}

export function makeFonds(world: World) {
  const { L, H, D } = world.dims;
  const cache = new Map<string, THREE.Group>();
  const holder = new THREE.Group(); holder.userData.glass = true; world.root.add(holder);
  const clip = [new THREE.Plane(new THREE.Vector3(0, -1, 0), H), new THREE.Plane(new THREE.Vector3(1, 0, 0), L / 2), new THREE.Plane(new THREE.Vector3(-1, 0, 0), L / 2)];
  const k = Math.max(1, (L * 1.02) / 240);   // la composition fait 240 cm de large
  const wallZ0 = world.wall.position.z; let current = 'none'; let want = 'none';

  // le moteur rallume `back.visible` à chaque mise en eau : on rend le fond peint transparent au lieu de le masquer
  const hideBack = (on: boolean) => { const m = world.back.material as THREE.ShaderMaterial; m.colorWrite = !on; m.depthWrite = !on; };

  function build(id: string): Promise<THREE.Group | null> {
    const hit = cache.get(id); if (hit) return Promise.resolve(hit);
    const ld = glbLoader(); if (!ld) return Promise.resolve(null);
    const g = new THREE.Group(); g.name = 'fond_' + id;
    return Promise.all(LAYERS.map((l) => new Promise<void>((res) => ld.load(`${base}models/background_${id}/background_${id}_${l}_lod0.glb`, (gl) => {
      gl.scene.traverse((o) => {
        const m = o as THREE.Mesh; if (!m.isMesh) return; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true;
        const c = (m.material as THREE.MeshStandardMaterial).clone(); patch(c); c.clippingPlanes = clip; c.clipShadows = true; m.material = c;
      });
      g.add(gl.scene); res();
    }, undefined, () => res())))).then(() => { if (!g.children.length) return null; cache.set(id, g); return g; });
  }

  async function set(id: string) {
    want = id; try { localStorage.setItem(KEY, id); } catch { /* stockage indisponible */ }
    if (id === 'none') { holder.clear(); current = 'none'; hideBack(false); world.wall.position.z = wallZ0; return; }
    const g = await build(id); if (want !== id) return;   // un autre choix est arrivé entre-temps
    if (!g) { console.warn('Fond 3D indisponible, repli sur le fond peint :', id); return; }
    holder.clear(); holder.add(g); current = id;
    holder.scale.setScalar(k); holder.position.set(0, 0, -D / 2 - MIDDLE_FRONT * k);   // bord avant du plan médian contre la vitre arrière
    hideBack(true); world.wall.position.z = -D / 2 - 135 * k - 20;          // le mur de la pièce recule derrière le plan éloigné
  }
  return { set, get current() { return current; } };
}
