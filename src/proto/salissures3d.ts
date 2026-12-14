// Salissures visibles (campagne 3, textures de Codex) : superpositions tuilables sur les vitres, le sol et la ligne d'eau, pilotées par l'état simulé du bac.
// Opacités = PARAMÈTRES DE CONCEPTION (aucune loi mesurée) ; l'état vient de la simulation (algues, diatomées, cyanobactéries, détritus du fond, calcium, temps depuis le dernier changement d'eau).
import * as THREE from 'three';
import type { Tank } from '../core/types';
import { waterHeight } from '../sim/tank';
import { grimeTexture } from './modeles';

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export interface GrimeLevels { greenSpots: number; diatom: number; biofilm: number; cyano: number; mulm: number; limescale: number }
/** Intensités 0..1 de chaque dépôt pour un bac donné (testable sans rendu). */
export function grimeLevels(t: Tank, L: number, Dp: number): GrimeLevels {
  if (!t.filled) return { greenSpots: 0, diatom: 0, biofilm: 0, cyano: 0, mulm: 0, limescale: 0 };
  const algae = clamp01(t.bio.algaeG), diatom = clamp01(t.bio.diatom ?? 0), cyano = clamp01(t.bio.cyano ?? 0);
  const daysSinceWC = Math.max(0, (t.gameH - t.lastWC) / 24);
  return {
    greenSpots: algae, diatom, biofilm: 0.45 * Math.max(algae, diatom),
    cyano, mulm: clamp01(t.bio.detS / (L * Dp * 2.5)),   // ≈ 2,5 mg de détritus par cm² de fond = fond bien couvert (paramètre de conception)
    limescale: clamp01((t.water.ca - 60) / 160) * clamp01(daysSinceWC / 60),   // ligne d'eau : plus de calcium dissous et plus de jours sans changement d'eau → plus de dépôt
  };
}

export function makeSalissures3D(root: THREE.Object3D, L: number, Dp: number, H: number, getTank: () => Tank) {
  const grp = new THREE.Group(); grp.name = 'salissures'; root.add(grp);
  interface Layer { id: string; mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; key: keyof GrimeLevels; gain: number; tile: number }
  const layers: Layer[] = [];
  const mk = (id: string, key: keyof GrimeLevels, w: number, h: number, pos: THREE.Vector3, rotY: number, rotX: number, tileCm: number, gain = 1, order = 6) => {
    const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide, fog: false, color: 0x9aa8a0 });
    // Le niveau (0..1) règle la COUVERTURE : un seuil sur l'alpha de la texture fait grandir les taches au lieu de voiler uniformément toute la vitre.
    const uLevel = { value: 0 }; const uMax = { value: gain }; mat.userData.uLevel = uLevel;
    mat.onBeforeCompile = (sh) => { sh.uniforms.uLevel = uLevel; sh.uniforms.uMax = uMax; sh.fragmentShader = 'uniform float uLevel; uniform float uMax;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  { float a0 = diffuseColor.a; float th = 1.0 - uLevel; diffuseColor.a = smoothstep(th, th + 0.18, a0) * uMax * clamp(uLevel * 2.0, 0.0, 1.0); }'); };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.copy(pos); m.rotation.set(rotX, rotY, 0); m.renderOrder = order; m.visible = false; m.userData.glass = true; grp.add(m);
    layers.push({ id, mesh: m, mat, key, gain, tile: tileCm }); (m.userData as { w: number; h: number }).w = w; (m.userData as { h: number }).h = h;
  };
  const e = 0.12;   // les plans sont posés juste à l'intérieur des vitres
  const faces: [string, THREE.Vector3, number, number, number][] = [
    ['front', new THREE.Vector3(0, H / 2, Dp / 2 - e), 0, L, H], ['back', new THREE.Vector3(0, H / 2, -Dp / 2 + e), Math.PI, L, H],
    ['left', new THREE.Vector3(-L / 2 + e, H / 2, 0), Math.PI / 2, Dp, H], ['right', new THREE.Vector3(L / 2 - e, H / 2, 0), -Math.PI / 2, Dp, H],
  ];
  for (const [, p, ry, w, h] of faces) { mk('grime_green_spot_glass', 'greenSpots', w, h, p, ry, 0, 24, 0.8); mk('grime_diatom_brown', 'diatom', w, h, p.clone().add(new THREE.Vector3(0, 0, 0.02)), ry, 0, 30, 0.5); mk('grime_biofilm', 'biofilm', w, h, p.clone().add(new THREE.Vector3(0, 0, 0.04)), ry, 0, 40, 0.3); }
  const floorP = new THREE.Vector3(0, 0.25, 0);
  mk('grime_mulm_substrate', 'mulm', L, Dp, floorP, 0, -Math.PI / 2, 30, 0.9, 4); mk('grime_cyano_sheet', 'cyano', L, Dp, floorP.clone().setY(0.35), 0, -Math.PI / 2, 40, 0.85, 4);
  const band: Layer[] = [];
  for (const [, p, ry, w] of faces) { mk('grime_limescale', 'limescale', w, 8, p.clone().setY(H), ry, 0, 30, 0.8); band.push(layers[layers.length - 1]); }

  const sets = new Map<Layer, string>(); let acc = 0;
  function apply(l: Layer, v: number, wh: number) {
    const tex = grimeTexture(l.id); const lv = clamp01(v); l.mesh.visible = lv > 0.03 && !!tex; (l.mat.userData.uLevel as { value: number }).value = lv;
    if (tex && sets.get(l) !== 'ok') {
      const t = tex.clone(); t.needsUpdate = true; const u = l.mesh.userData as { w: number; h: number }; t.repeat.set(Math.max(1, u.w / l.tile), Math.max(1, u.h / l.tile)); l.mat.map = t; l.mat.needsUpdate = true; sets.set(l, 'ok');
    }
    if (band.includes(l)) l.mesh.position.y = Math.max(4, wh - 2);   // la bande suit la ligne d'eau
  }
  return { update(dt: number) {
    acc += dt; if (acc < 0.5) return; acc = 0; const t = getTank(); const lv = grimeLevels(t, L, Dp); const wh = t.filled ? waterHeight(t) : H;
    for (const l of layers) apply(l, lv[l.key], wh);
  } };
}
