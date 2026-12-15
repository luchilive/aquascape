// Vignettes de la boutique : rendus des propres modèles 3D du jeu (poissons, plantes, roches, racines), pas des photographies.
// Un rendu hors écran par article, mis en cache pour la session. Aucun fichier à télécharger en plus de ceux du jeu.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { loadGLB, glbTemplate, GLB_FILES, glbLoader } from './glbfish';
import { decorForThumb } from './glbdecor';

const W = 240, H = 160;
export interface Thumbs { /** Balise à insérer dans la page ; l'image arrive dès qu'elle est prête (remplace les éléments `data-th`). */ html(kind: 'fish' | 'plant' | 'hard' | 'tool', id: string): string }

export function makeThumbs(renderer: THREE.WebGLRenderer): Thumbs {
  const cache = new Map<string, string | null>(); const pending = new Map<string, Promise<void>>();
  const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight(0xffffff, 0x8aa3aa, 3.2)); const key = new THREE.DirectionalLight(0xffffff, 3.6); key.position.set(-2, 3, 4); scene.add(key);
  const cam = new THREE.PerspectiveCamera(28, W / H, 0.01, 1000);
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace;
  const out = document.createElement('canvas'); out.width = W; out.height = H; const octx = out.getContext('2d')!;
  const px = new Uint8Array(W * H * 4);

  function snap(obj: THREE.Object3D, fish: boolean): string {
    const holder = new THREE.Group(); holder.add(obj); if (fish) holder.rotation.y = Math.PI / 2; scene.add(holder);   // poisson : +Z (glTF) → +X, vu de profil
    holder.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(holder); const c = box.getCenter(new THREE.Vector3()); const sz = box.getSize(new THREE.Vector3());
    const fov = cam.fov * Math.PI / 180; const fitH = (sz.y * 1.18) / (2 * Math.tan(fov / 2)), fitW = (sz.x * 1.18) / (2 * Math.tan(fov / 2) * cam.aspect);
    const d = Math.max(fitH, fitW) + sz.z / 2; cam.position.set(c.x, c.y + sz.y * 0.05, c.z + d); cam.lookAt(c); cam.updateProjectionMatrix();
    const prev = renderer.getRenderTarget(), prevClear = renderer.getClearAlpha(), pc = new THREE.Color(); renderer.getClearColor(pc);
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam);
    renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
    renderer.setRenderTarget(prev); renderer.setClearColor(pc, prevClear); scene.remove(holder);
    const img = octx.createImageData(W, H);
    for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);   // le tampon est à l'envers
    octx.putImageData(img, 0, 0); return out.toDataURL('image/png');
  }
  const put = (k: string, url: string | null) => { cache.set(k, url); for (const el of Array.from(document.querySelectorAll<HTMLElement>('[data-th]'))) if (el.dataset.th === k) { if (url) el.outerHTML = tag(url); else el.remove(); } };   // sans modèle 3D : pas de vignette, pas de trou
  const tag = (url: string) => `<img class="th" src="${url}" alt="" width="${W / 2}" height="${H / 2}">`;

  async function build(kind: 'fish' | 'plant' | 'hard' | 'tool', id: string): Promise<string | null> {
    if (kind === 'tool') {   // outil (+Z = longueur, +Y = haut) : posé en diagonale pour montrer sa longueur
      const ld = glbLoader(); if (!ld) return null; const g = await ld.loadAsync(`${import.meta.env.BASE_URL || '/'}models/${id}/${id}_lod0.glb`);
      const o = g.scene; o.rotation.set(0.25, -0.75, 0); return snap(o, false);
    }
    if (kind === 'fish') {
      const gid = GLB_FILES[id] ? id : GLB_FILES[id + '-m'] ? id + '-m' : GLB_FILES[id + '-f'] ? id + '-f' : null; if (!gid) return null;
      await loadGLB(gid, 0); const t = glbTemplate(gid); if (!t) return null;
      const obj = SkeletonUtils.clone(t); return snap(obj, true);   // pose de repos : suffisante pour une vignette
    }
    const r = await decorForThumb(kind, id); if (!r) return null;
    r.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && r.noVertexColors) { const mm = (m.material as THREE.MeshStandardMaterial).clone(); mm.vertexColors = false; m.material = mm; } });
    return snap(r.scene, false);
  }
  return {
    html(kind, id) {
      const k = `${kind}:${id}`; const hit = cache.get(k);
      if (hit) return tag(hit);
      if (hit === undefined && !pending.has(k)) pending.set(k, build(kind, id).then((u) => put(k, u), () => put(k, null)));
      return `<div class="th" data-th="${k}"></div>`;
    },
  };
}
