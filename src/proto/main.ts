import * as THREE from 'three';
import { observe } from '../sim/symptoms';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { session } from './session';
import { makeNourrir } from './nourrir';
import { makeEffets } from './effets';
import { worldEvents } from '../sim/behave';
import { makeQuetes } from './quetes';
import { CORAL_FLAGS } from '../data/corals';
import { TOP, preloadEquip, makeEquip, baseOffset, SHOWN } from './equip3d';
import { lampColor } from '../sim/lamp';
import { eqById } from '../data/equipment';
import { moveItem, rotateItem, activeTank, simulate, buyFish, save, exportFile, importFile, currentSaveKey, eraseSave } from '../sim/game';
import { writeSave, snapshotBeforeImport, backups, readBackup } from '../core/store';
import { envAt } from '../sim/game';
import { stepMovement } from '../sim/behave';
import { waterHeight, derive } from '../sim/tank';
import { speciesById } from '../data/species';
import { robeDir, robeModel } from '../data/robes';
import { ventre } from './ventre';
import { makeMeuble, makePiece } from './meuble';
import { PLANTS } from '../data/materials';
import { buildWorld } from './world';
import { buildSubstrate, buildRock, buildWood, buildPlant } from './scape';
import { makeFish, type FishInstance } from './fish3d';
import { floorAt } from '../sim/tank';
import { initGLB, loadGLB, makeGLBFish, GLB_FILES, glbKey, type GlbFish } from './glbfish';
import { stadeOf } from './stades';
import { preloadCorals, makeCoralView, type CoralView } from './corals3d';
import { preloadDecor, makeGLBPlant, makeGLBProp, updateDecor } from './glbdecor';
import { Post, MODES } from './post';
import { U } from './shading';
import { clamp, lerp } from './util';
import { makeDashboard } from './dashboard';
import { makePanels } from './panels';
import { makeAtelier } from './atelier';
import { makeEntretien } from './entretien';
import { makeInternet } from './internet';
import { makeThumbs } from './thumbs';
import { makeAir3D } from './air3d';
import { makeVie3D } from './vie3d';
import { makeSalissures3D } from './salissures3d';
import { viewer, startPrimary, startViewer } from './screen2';
import { makeJournal } from './journal';
import { makeVacances } from './vacances';
import { describePerso } from '../sim/persona';
import { makeMateriel } from './materiel';
import { makeCarte3D } from './carte3d';
import { makeFonds, initialFond, FONDS } from './fonds';
import { makeScreens, loadSettings, saveSettings, type Settings } from './screens';
import type { Fish } from '../core/types';

const qp = new URLSearchParams(location.search);
const S0 = loadSettings();
const canvas = document.getElementById('c') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = true;


// ── Simulation réelle (même moteur que le jeu) ──
const g = session.g; const tank = activeTank(g); const D0 = derive(tank);
// ?guppys=N : ajoute N guppys (mâles et femelles) au bac de démonstration, pour juger les deux modèles GLB. Hors démo par défaut : le guppy supporte mal l'eau douce acide de ce bac.
// ?coraux : ouvre la boutique de coraux (outil de test : tant qu'aucun modèle 3D n'existe, elle reste fermée pour le joueur).
CORAL_FLAGS.shop = true; CORAL_FLAGS.modeled = ['montipora', 'acropora', 'sarcophyton', 'xenia', 'zoanthus', 'euphyllia', 'goniopora', 'tubastraea', 'cat_discosoma', 'cat_ricordea_yuma', 'cat_clavularia_viridis', 'cat_caulastrea_furcata', 'cat_seriatopora_hystrix'];   // coraux validés par Lucas le 2026-12-11 : seuls ceux qui ont un modèle 3D sont vendus
const nGuppy = Math.min(24, Math.max(0, +(qp.get('guppys') ?? 0) || 0)); if (nGuppy > 0) buyFish(g, tank, 'guppy', nGuppy, true);
// ?fish=neon:30,discus:4 : peuple le bac de démonstration (mesures de performance, revue des modèles). Outil de test, sans effet sur une partie normale.
for (const part of (qp.get('fish') ?? '').split(',')) { const [sp, n] = part.split(':'); if (sp && +n > 0) buyFish(g, tank, sp, Math.min(200, +n), true); }
const L = D0.innerL, Dp = D0.innerD, H = D0.innerH; const waterY = waterHeight(tank);
const world = buildWorld(renderer, L, H, Dp, waterY);
initGLB(renderer); renderer.localClippingEnabled = true; const meuble = makeMeuble(world.root, world.cab, L, Dp, import.meta.env.BASE_URL || '/'); void meuble.set(S0.meuble); const piece = makePiece(world.root, { wall: world.wall, desk: world.desk }, L, import.meta.env.BASE_URL || '/', (on) => meuble.suspend(on)); void piece.set(S0.piece);
for (const id of Object.keys(GLB_FILES)) void loadGLB(id, 0).then(() => { for (const [k, e] of fishMap) if (stadeOf(e.f, adultKey(e.f)).key === id && !(e.inst as GlbFish).tick) { world.root.remove(e.inst.group); fishMap.delete(k); } });
const scene = world.scene;

// Décor depuis les objets réellement placés dans le bac
const rocks = tank.items.filter((i) => i.kind === 'rock' || i.kind === 'wood');
const sub = buildSubstrate(tank, L, Dp, rocks); world.root.add(sub);
const scapeObjs: THREE.Object3D[] = [sub]; sub.visible = !!tank.substrate;   // sans sol installé : le fond reste nu
const place = (m: THREE.Object3D, it: { x: number; y: number; z: number; rot: number; flip: boolean }, yBase: number) => {
  m.position.set(it.x - L / 2, yBase, -Dp / 2 + it.z * Dp); m.rotation.y = it.rot; if (it.flip) m.scale.x = -1; m.visible = !qp.has('studio'); world.root.add(m); scapeObjs.push(m);
};
const floorY = (x: number, z: number) => { let best = 0; const p = sub.geometry.attributes.position; const NX = 220, NZ = 100; const ix = clamp(Math.round((x / L + 0.5) * NX), 0, NX), iz = clamp(Math.round((z / Dp + 0.5) * NZ), 0, NZ); best = p.getY(iz * (NX + 1) + ix); return best; };
const useGLB = qp.get('glb') !== '0' && (S0 as { models?: string }).models !== 'proc';
const itemMap = new Map<string, THREE.Object3D>();
// Objets du bac → décor 3D. Rappelé chaque seconde : un achat (plante, roche, bois) apparaît en direct.
const posSig = new Map<string, string>();   // dernière position posée par élément (détecte un déplacement)
const glbDecor = new Map<string, THREE.Object3D>();   // uid → version GLB déjà posée (le procédural est remplacé quand elle arrive)
// plantes flottantes (Salvinia, Lemna) : posées à la surface de l'eau, qui suit le niveau du bac
const isFloat = (it: { kind: string; def: string }) => it.kind === 'plant' && PLANTS.find((p) => p.id === it.def)?.type === 'floating';
const surfY = () => (tank.filled ? waterHeight(tank) : H * 0.9) - 0.3;
function syncItems() {
  if (useGLB) preloadDecor(tank.items.filter((i) => i.kind === 'plant').map((i) => i.def), tank.items.filter((i) => i.kind === 'rock' || i.kind === 'wood').map((i) => ({ def: i.def, size: i.size, seed: i.seed })));
  for (const [uid, o] of [...itemMap, ...glbDecor]) if (!tank.items.some((i) => i.uid === uid)) { world.root.remove(o); const k = scapeObjs.indexOf(o); if (k >= 0) scapeObjs.splice(k, 1); itemMap.delete(uid); glbDecor.delete(uid); posSig.delete(uid); }   // élément retiré du bac
  for (const it of tank.items) {
    // élément déplacé ou retourné (panneau Décor) : on repose le modèle déjà affiché
    const cur = glbDecor.get(it.uid) ?? itemMap.get(it.uid);
    if (cur && isFloat(it)) cur.position.y = surfY();
    if (cur) {
      const sig = `${it.x}|${it.y}|${it.z}|${it.rot}|${it.flip}`; const prev = posSig.get(it.uid); posSig.set(it.uid, sig);
      if (prev !== undefined && prev !== sig) {
        const wx = it.x - L / 2, wz = -Dp / 2 + it.z * Dp, glb = glbDecor.has(it.uid);
        const yb = it.kind === 'plant' ? (isFloat(it) ? surfY() : floorY(wx, wz) - 0.3) : it.kind === 'rock' ? floorY(wx, wz) + (glb ? -0.8 : -1.2) : floorY(wx, wz) + (glb ? 0.2 : 0.5);
        cur.position.set(wx, yb, wz); cur.rotation.y = it.rot; cur.scale.x = Math.abs(cur.scale.x) * (it.flip ? -1 : 1);
      }
    }
    if (glbDecor.has(it.uid)) continue;
    if (useGLB && (it.kind === 'plant' || it.kind === 'rock' || it.kind === 'wood')) {
      let g3: THREE.Object3D | null = null; let yb = 0; const wx = it.x - L / 2, wz = -Dp / 2 + it.z * Dp;
      if (it.kind === 'plant') { const d = PLANTS.find((p) => p.id === it.def); if (d) { g3 = makeGLBPlant(d.id, d.startH, d.maxH, Math.max(d.startH, d.maxH * (it.bio ?? 0.7) * 0.9), it.seed); yb = isFloat(it) ? surfY() : floorY(wx, wz) - 0.3; } }
      else { g3 = makeGLBProp(it.def, it.size, it.seed); yb = floorY(wx, wz) + (it.kind === 'rock' ? -0.8 : 0.2); }
      if (g3) { const old = itemMap.get(it.uid); if (old) { world.root.remove(old); scapeObjs.splice(scapeObjs.indexOf(old), 1); itemMap.delete(it.uid); } place(g3, it, yb); itemMap.set(it.uid, g3); glbDecor.set(it.uid, g3); continue; }
    }
    if (itemMap.has(it.uid)) continue;
    const wx = it.x - L / 2, wz = -Dp / 2 + it.z * Dp; let m: THREE.Object3D | null = null; let yb = 0;
    if (it.kind === 'rock') { m = buildRock(it); yb = floorY(wx, wz) - 1.2; }
    else if (it.kind === 'wood') { m = buildWood(it); yb = floorY(wx, wz) + 0.5; }
    else if (it.kind === 'plant') { const d = PLANTS.find((p) => p.id === it.def); if (d) { m = buildPlant(it, d); yb = isFloat(it) ? surfY() : floorY(wx, wz) - 0.3; } }
    if (m) { place(m, it, yb); itemMap.set(it.uid, m); }
  }
}
syncItems();
// Équipements visibles dans le bac (modèles GLB de Codex) : posés d'après la position du moteur, calés contre les vitres.
const equipMap = new Map<string, { obj: THREE.Object3D; sig: string }>();
function syncEquip() {
  const eqs = tank.items.filter((i) => i.kind === 'equip' && SHOWN.has(i.def)); if (useGLB) preloadEquip(eqs.map((i) => i.def));
  for (const [uid, e] of equipMap) if (!eqs.some((i) => i.uid === uid)) { world.root.remove(e.obj); equipMap.delete(uid); }
  for (const it of eqs) {
    const sig = `${it.x}|${it.y}|${it.z}|${it.rot}`; const cur = equipMap.get(it.uid); if (cur && cur.sig === sig) continue;
    let obj = cur?.obj; let size: THREE.Vector3 | null = null;
    if (!obj) { const m = useGLB ? makeEquip(it.def) : null; if (!m) continue; obj = m.obj; size = m.size; obj.userData.size = size; world.root.add(obj); } else size = obj.userData.size as THREE.Vector3;
    const hw = Math.max(size.x, size.z) / 2 + 0.5;
    const wx = clamp(it.x - L / 2, -L / 2 + hw, L / 2 - hw), wz = clamp(-Dp / 2 + it.z * Dp, -Dp / 2 + hw, Dp / 2 - hw);
    obj.position.set(wx, it.y + baseOffset(it.def, size.y), wz); obj.rotation.y = -it.rot * Math.PI / 180;
    equipMap.set(it.uid, { obj, sig });
  }
}
syncEquip();
// Rampe lumineuse et couvercle de Codex, posés au-dessus du bac à sa largeur. Le matériau lumineux de la rampe est celui de la barre procédurale, que le moteur
// teinte et module selon l'heure : la rampe GLB suit donc exactement la lumière du jeu. Sans rampe installée, la barre procédurale reste en place.
const topMap = new Map<string, THREE.Object3D>();
function syncTop() {
  const tops = tank.items.filter((i) => i.kind === 'equip' && TOP.has(i.def)); if (useGLB) preloadEquip(tops.map((i) => i.def));
  for (const [uid, o] of topMap) if (!tops.some((i) => i.uid === uid)) { world.root.remove(o); topMap.delete(uid); }
  for (const it of tops) {
    if (topMap.has(it.uid)) continue; const m = useGLB ? makeEquip(it.def) : null; if (!m) continue;
    const lid = it.def === 'lid_glass'; const { x, y, z } = m.size;
    if (lid) { m.obj.scale.set((L + 2) / x, 1, (Dp + 2) / z); m.obj.position.set(0, H - 1, 0); }
    else {
      const k = Math.min(2.4, Math.max(0.6, (L * 0.9) / x)); const t = Math.min(1.5, Math.sqrt(k)); m.obj.scale.set(k, t, t); m.obj.position.set(0, H + 4, Dp * 0.12);
      m.obj.traverse((o) => { const me = o as THREE.Mesh; if (me.isMesh && (me.material as THREE.Material).name === 'Equipment_emitter') me.material = world.bar.material; });
      world.bar.visible = false; world.barBody.visible = false;
    }
    void y; world.root.add(m.obj); topMap.set(it.uid, m.obj);
  }
  if (!tops.some((i) => i.def !== 'lid_glass')) { world.bar.visible = true; world.barBody.visible = true; }
}
syncTop();
// Coraux : un corail du moteur = une colonie 3D, posée sur sa roche (coordonnées du moteur : x en cm, y en cm depuis le fond du bac, z en fraction de la profondeur).
const rc = new THREE.Raycaster();
const coralSig = new Map<string, string>();
const coralMap = new Map<string, { co: import('../core/types').Coral; v: CoralView }>();
function syncCorals() {
  const list = tank.corals ?? []; if (useGLB) preloadCorals(list.map((c) => c.def));
  const seenC = new Set<string>();
  for (const co of list) {
    seenC.add(co.uid); let e = coralMap.get(co.uid);
    if (!e) { const v = makeCoralView(co); if (!v) continue; v.group.position.set(co.x - L / 2, co.y, -Dp / 2 + co.z * Dp); world.root.add(v.group); v.setGround((x, z, yTop) => { const rock = itemMap.get(co.rock ?? ''); if (!rock) return null; rock.updateMatrixWorld(true); rc.set(new THREE.Vector3(x, yTop, z), new THREE.Vector3(0, -1, 0)); rc.far = 80; const h = rc.intersectObject(rock, true)[0]; return h ? h.point.y : null; }); e = { co, v }; coralMap.set(co.uid, e); }
    e.co = co; const cs = `${co.x}|${co.y}|${co.z}`; if (coralSig.get(co.uid) !== undefined && coralSig.get(co.uid) !== cs) e.v.group.position.set(co.x - L / 2, co.y, -Dp / 2 + co.z * Dp); coralSig.set(co.uid, cs);
  }
  for (const [id, e] of coralMap) if (!seenC.has(id)) { world.root.remove(e.v.group); coralMap.delete(id); }
}
syncCorals(); if (qp.has('coraux')) { const w = window as unknown as { __corals?: unknown; __cam?: unknown; __ctl?: unknown }; w.__corals = coralMap; setTimeout(() => { w.__cam = camera; w.__ctl = controls; }, 0); }

// ── Poissons : un individu simulé = un poisson affiché ──
const fishMap = new Map<number, { inst: FishInstance; f: Fish; q: THREE.Quaternion; sw: number; stage: string }>();
/** Souche de couleur à afficher : seulement sur le modèle adulte de base (pas sur les juvéniles ni les larves). */
/** Modèle adulte du poisson : celui de sa variante de forme (queue de combattant, poisson rouge) s'il en a une, sinon celui de l'espèce. */
const morphOf = (f: Fish, key: string) => { const r = robeModel(f.sp, f.robe, f.sex); return r && r.key === key ? r.morph : undefined; };
function adultKey(f: Fish) { return robeModel(f.sp, f.robe, f.sex)?.key ?? glbKey(f.sp, f.sex); }
const robeOf = (f: Fish, key: string) => key === glbKey(f.sp, f.sex) ? robeDir(f.sp, f.robe, f.sex) : undefined;
function syncFish() {
  const seen = new Set<number>();
  for (const f of tank.fish) {
    seen.add(f.id); let e = fishMap.get(f.id);
    const st = stadeOf(f, adultKey(f));   // larve → juvénile de famille → adulte (campagne 3) ; le modèle est changé quand le poisson passe un stade
    if (e && e.stage !== st.key && useGLB) { const ni = makeGLBFish(st.key, (f.id * 0.37) % 1, robeOf(f, st.key), morphOf(f, st.key)); if (ni) { const q = e.q; world.root.remove(e.inst.group); ni.group.userData.fid = f.id; ni.body.userData.fid = f.id; world.root.add(ni.group); e = { inst: ni, f, q, sw: e.sw, stage: st.key }; fishMap.set(f.id, e); } }
    if (!e) { const sp = speciesById(f.sp); const sd = (f.id * 0.37) % 1; const glb = useGLB ? makeGLBFish(st.key, sd, robeOf(f, st.key), morphOf(f, st.key)) : null; const inst: FishInstance = glb ?? makeFish(sp, sd); inst.group.userData.fid = f.id; inst.body.userData.fid = f.id; world.root.add(inst.group); e = { inst, f, q: new THREE.Quaternion(), sw: 0.5, stage: glb ? st.key : adultKey(f) }; fishMap.set(f.id, e); }
    e.f = f;
  }
  for (const [id, e] of fishMap) if (!seen.has(id)) { world.root.remove(e.inst.group); fishMap.delete(id); }
}
const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), up = new THREE.Vector3(0, 1, 0);
// Événements du moteur (manger, mordre) → bulles à la bouche du poisson le plus proche (ancre `joint_mouth` du modèle GLB, sinon position de l'événement).
const evV = new THREE.Vector3();
function drainEvents() {
  for (const ev of worldEvents.splice(0)) {
    if (ev.type !== 'eat' && ev.type !== 'bite') continue;
    let best: { inst: FishInstance; f: Fish } | null = null, bd = 14;
    for (const e of fishMap.values()) { const d = Math.hypot(e.f.x - ev.x, e.f.y - ev.y, (e.f.z - ev.z) * Dp); if (d < bd) { bd = d; best = e; } }
    const gl = best?.inst as GlbFish | undefined;
    const a = gl?.anchor ? gl.anchor('mouth', evV) : null;
    const x = a ? a.x : ev.x - L / 2, y = a ? a.y : ev.y, z = a ? a.z : -Dp / 2 + ev.z * Dp;
    effets.puff(x, y, z, ev.type === 'eat' ? 2 : 5, ev.type === 'bite');
  }
}
function updateFish(dt: number, t: number) {
  for (const e of fishMap.values()) {
    const f = e.f, grp = e.inst.group; const dead = f.state === 'dead';
    const wx = f.x - L / 2, wy = f.y, wz = -Dp / 2 + f.z * Dp;
    const vx = f.vx, vy = f.vy, vz = f.vz * Dp; const sp = Math.hypot(vx, vy, vz);
    const isInv = !!(e.inst as GlbFish).invert;   // invertébré : posé sur son support (pieds à l'origine du modèle), cap seul
    grp.position.set(wx, isInv ? floorAt(tank, f.z) + Math.max(0, wy - floorAt(tank, f.z) - 1.5) : dead ? Math.min(waterY - 1.5, wy + 0.0) : wy, wz); grp.scale.setScalar(Math.max(e.stage.startsWith('larva_') ? 0.12 : 0.5, f.len));
    if (isInv) { if (sp >= 0.2 && !dead) tmpQ.setFromEuler(tmpE.set(0, Math.atan2(-vz, vx), 0)); else tmpQ.copy(e.q); } else if (dead) { tmpQ.setFromEuler(tmpE.set(Math.PI, 0.4, 0.1)); } else {
      const yaw = Math.atan2(-vz, vx); const pitch = Math.atan2(vy, Math.hypot(vx, vz)) * 0.6; const roll = clamp(-(vz * 0.02), -0.3, 0.3);
      tmpQ.setFromEuler(tmpE.set(roll, yaw, pitch, 'YZX'));
      if (sp < 0.2) { /* conserve l'orientation */ tmpQ.copy(e.q); }
    }
    e.q.slerp(tmpQ, 1 - Math.exp(-dt * 4)); grp.quaternion.copy(e.q);
    const spd = clamp(sp / Math.max(1.5, f.len * 1.4), 0, 1);
    e.sw = lerp(e.sw, dead ? 0 : 0.25 + spd * 0.8, 1 - Math.exp(-dt * 3)); const u = e.inst.u; u.uSwim.value = e.sw; u.uOmega.value = (dead ? 0 : 5 + 7 * spd) ; u.uPhase.value += dt * (dead ? 0 : (4 + 9 * spd)) * 0; 
    // Stress / santé → teinte plus terne et nage plus lente
    const sick = clamp(f.stress / 100 + (1 - f.health / 100) * 0.7, 0, 1);
    const gi = e.inst as GlbFish; if (gi.tick) gi.tick(dt, { state: f.state, spd, dist: camera.position.distanceTo(grp.position), sick, shell: f.shell, swaps: f.shellSwaps, ...ventre(f, tank) }); else (e.inst.mats[0] as THREE.MeshStandardMaterial).color.setScalar(1 - sick * 0.35);
  }
}

// ── Caméra ──
const camera = new THREE.PerspectiveCamera(30, 1, 5, 4000);
const controls = new OrbitControls(camera, canvas); controls.enableDamping = true; controls.dampingFactor = 0.06; controls.target.set(0, H * 0.46, 0); controls.maxPolarAngle = Math.PI * 0.62; controls.minDistance = 8; controls.maxDistance = 600; controls.enabled = false;
let camMode: 'fixe' | 'libre' | 'suivi' | 'immersif' | 'cine' | 'bureau' | 'plein' = (qp.get('cam') as typeof camMode) || (S0.cam as typeof camMode) || 'fixe'; let followId = -1; let watchK = 1; if (!['fixe', 'libre', 'plein', 'bureau'].includes(camMode)) camMode = 'fixe';   // anciens réglages (suivi, immersion, cinéma) : ramenés à la vue classique
function fitDist(mh = 1.3, ml = 1.08) { const vf = camera.fov * Math.PI / 180; const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect); return Math.max((H * mh) / 2 / Math.tan(vf / 2), (L * ml) / 2 / Math.tan(hf / 2)) ; }
function updateGlass() { scene.traverse((o) => { if (o.userData.glass) o.visible = !(wall || camMode === 'plein'); }); }
function setCam(m: typeof camMode) { camMode = m; updateGlass(); controls.enabled = m === 'libre'; if (m === 'libre') { controls.update(); } btnState(); if (!wall) persist(); }
const fixedPos = () => new THREE.Vector3(0, H * 0.55, Dp / 2 + fitDist());
camera.position.copy(fixedPos()); camera.lookAt(0, H * 0.46, 0);
function updateCamera(dt: number, t: number) {
  if (allStudio.length) { camera.position.set(0, H * 0.5, 100); camera.lookAt(0, H * 0.5, 0); return; }
  if (studio) { const a = qp.has('ang') ? +qp.get('ang')! : 0.0; const dd = +(qp.get('dist') ?? 55); camera.position.set(Math.sin(a) * dd, H * 0.5 + 6 * dd / 55, Math.cos(a) * dd); camera.lookAt(0, H * 0.5, 0); return; }
  if (camMode === 'fixe') { const p = fixedPos(); camera.position.lerp(p, 1 - Math.exp(-dt * 3)); camera.lookAt(0, H * 0.44, 0); }
  else if (camMode === 'plein') {
    // « L'écran est l'aquarium » : la caméra recule juste assez pour que le fond du bac remplisse tout l'écran ; les parois latérales ne sont jamais vues.
    const vf = camera.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
    const db = Math.min(L / (2 * Math.tan(hf / 2)), (H * 0.96) / (2 * Math.tan(vf / 2)));   // distance caméra → fond ; marge de 4 % en hauteur (surface)
    const mx = Math.max(0, (L - 2 * db * Math.tan(hf / 2)) / 2) * 0.8; const x = Math.sin(t * 0.04) * mx;
    const p = new THREE.Vector3(x, H * 0.5, -Dp / 2 + db); camera.position.lerp(p, 1 - Math.exp(-dt * 2)); camera.lookAt(x, H * 0.5, -Dp / 2);
  }
  else if (camMode === 'bureau') { const p = new THREE.Vector3(0, H * 0.5, Dp / 2 + fitDist(1.04, 1.02)); camera.position.lerp(p, 1 - Math.exp(-dt * 3)); camera.lookAt(0, H * 0.5, 0); }   // vue frontale serrée : le bac remplit l'écran
  else if (camMode === 'libre') controls.update();
  else if (camMode === 'suivi') {
    const e = fishMap.get(followId) ?? [...fishMap.values()][0]; if (e) { followId = e.f.id; const p = e.inst.group.position; const dir = tmpV.set(1, 0, 0).applyQuaternion(e.inst.group.quaternion); const want = new THREE.Vector3(p.x - dir.x * 22 * watchK + 6 * watchK, p.y + 7 * watchK, Math.min(Dp / 2 - 4, p.z + 24 * watchK)); camera.position.lerp(want, 1 - Math.exp(-dt * 1.6)); const la = p.clone().add(dir.multiplyScalar(8 * watchK)); controls.target.lerp(la, 1 - Math.exp(-dt * 3)); camera.lookAt(controls.target); }
  } else if (camMode === 'immersif') {
    const x = Math.sin(t * 0.045) * L * 0.32; const want = new THREE.Vector3(x, H * 0.38 + Math.sin(t * 0.07) * 4, Dp * 0.38); camera.position.lerp(want, 1 - Math.exp(-dt * 2)); camera.lookAt(x * 0.5, H * 0.36, -Dp * 0.3);
  } else if (camMode === 'cine') {
    const a = t * 0.05; const R = fitDist() * (0.55 + 0.1 * Math.sin(t * 0.03)); const want = new THREE.Vector3(Math.sin(a) * R * 0.55, H * (0.4 + 0.25 * Math.sin(t * 0.06)), Dp / 2 + R * (0.45 + 0.1 * Math.cos(a))); camera.position.lerp(want, 1 - Math.exp(-dt * 1.2)); camera.lookAt(Math.sin(a * 0.8) * L * 0.2, H * 0.4, -Dp * 0.1);
  }
}

// ── Post / résolution ──
const post = new Post(renderer);
// ── Profils de qualité : résolution interne, plafond d'images, ombres ──
const PROFILES = [
  { id: 'eco', label: 'Éco (24 h, 30 i/s)', pr: 1, scale: 1.5, fps: 30, shadows: false },
  { id: 'std', label: 'Standard (30 i/s)', pr: 1.5, scale: 1, fps: 30, shadows: true },
  { id: 'high', label: 'Haute (60 i/s)', pr: 2, scale: 1, fps: 60, shadows: true },
  { id: 'ultra', label: 'Ultra 4K (60 i/s)', pr: 3, scale: 1, fps: 60, shadows: true },
];
let prof = PROFILES[Math.max(0, PROFILES.findIndex((q) => q.id === (qp.get('q') ?? S0.prof)))];
function applyProfile(id: string) {
  prof = PROFILES.find((q) => q.id === id) ?? prof; renderer.setPixelRatio(Math.min(devicePixelRatio, prof.pr)); post.scale = prof.scale;
  renderer.shadowMap.enabled = prof.shadows; renderer.shadowMap.needsUpdate = true; scene.traverse((o) => { const m = (o as THREE.Mesh).material; if (m) for (const mm of Array.isArray(m) ? m : [m]) mm.needsUpdate = true; });
  resize(); btnState(); persist();
}
// Quand le panneau Matériel est ouvert, le bac est recadré dans la partie libre de l'écran (décalé et réduit) pour qu'on le voie en réglant.
const inset = { r: 0, b: 0 };
function applyInset() {
  const w = innerWidth, h = innerHeight;
  if (!inset.r && !inset.b) { camera.zoom = 1; camera.clearViewOffset(); return; }
  const dk = document.getElementById('dock'); const l = inset.r && dk ? Math.max(0, dk.getBoundingClientRect().right) : 0;
  const fw = Math.max(200, w - l - inset.r), fh = Math.max(160, h - inset.b);
  camera.zoom = Math.min(1, fw / w, fh / h) * 0.97;
  camera.setViewOffset(w, h, w / 2 - (l + fw / 2), h / 2 - fh / 2, w, h);
}
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; applyInset(); camera.updateProjectionMatrix(); post.resize(w, h); }
const setInset = (r: number, b: number) => { if (Math.abs(inset.r - r) < 1 && Math.abs(inset.b - b) < 1) return; inset.r = r; inset.b = b; resize(); };
addEventListener('resize', resize);
renderer.setPixelRatio(Math.min(devicePixelRatio, prof.pr)); post.scale = prof.scale; renderer.shadowMap.enabled = prof.shadows;
let modeIdx = Math.max(0, MODES.findIndex((m) => m.id === (qp.get('mode') ?? S0.mode))); post.mode = MODES[modeIdx]; resize();

// ── Jour / nuit ──
let dayTarget = qp.get('time') === 'night' || S0.amb === 'night' ? 0 : 1; let day = dayTarget; let autoDay = qp.has('auto') || S0.amb === 'auto'; let clockDay = S0.amb === 'clock';
const fonds = makeFonds(world); void fonds.set(initialFond());
world.setDay(day);

// ── Interface ──
const $ = (id: string) => document.getElementById(id)!;
const bar = $('bar');
const group = (label: string, items: [string, string][], cb: (id: string) => void, cls: string) => { const d = document.createElement('div'); d.className = 'grp'; d.innerHTML = `<small>${label}</small>`; const r = document.createElement('div'); r.className = 'row'; for (const [id, lab] of items) { const b = document.createElement('button'); b.textContent = lab; b.dataset.id = id; b.dataset.g = cls; b.onclick = () => cb(id); r.append(b); } d.append(r); bar.append(d); };
const dash = makeDashboard(() => tank, document.getElementById('ui') as HTMLElement);
let screens: ReturnType<typeof makeScreens>;
const journal = makeJournal(() => g, () => tank, document.getElementById('ui') as HTMLElement, () => { dash.toggle(false); screens?.closeSettings(); panels.closeAll(); net.close(); atelier.close(); }, () => persistGame());
const vacances = makeVacances(() => g, () => tank, document.getElementById('ui') as HTMLElement, () => { dash.toggle(false); screens?.closeSettings(); panels.closeAll(); net.close(); atelier.close(); journal.close(); }, () => persistGame());
const thumbs = makeThumbs(renderer);
const entretien = makeEntretien(() => g, () => tank, document.getElementById('ui') as HTMLElement, () => { dash.toggle(false); screens?.closeSettings(); panels.closeAll(); net.close(); atelier.close(); journal.close(); vacances.close(); }, () => persistGame(), thumbs);
const air3d = makeAir3D(world.root, L, Dp, () => tank);
const vie3d = makeVie3D(world.root, L, Dp, () => tank, () => fishMap);
const salissures = makeSalissures3D(world.root, L, Dp, H, () => tank);
const carte = makeCarte3D(world.root, L, () => tank);
const materiel = makeMateriel(() => g, () => tank, document.getElementById('ui') as HTMLElement, () => { dash.toggle(false); screens?.closeSettings(); panels.closeAll(); net.close(); atelier.close(); journal.close(); vacances.close(); entretien.close(); }, () => { syncItems(); syncEquip(); syncCorals(); carte.refresh(); persistSoon(); }, carte, setInset, (uid) => showSel(uid));
let replacing = false;   // import en cours : plus aucune sauvegarde automatique ne doit réécrire l'ancienne partie
let persistT = 0; const persistSoon = () => { clearTimeout(persistT); persistT = window.setTimeout(() => persistGame(), 500); };
const persistGame = () => { if (session.mode === 'partie' && !viewer && !replacing) save(g); };
const effets = makeEffets(world.root, () => (tank.filled ? waterHeight(tank) : 0));
const nourrir = makeNourrir(() => g, () => tank, world.root, L, Dp, persistGame);
function applySaveText(raw: string, what: string): string | null {
  const r = importFile(raw); if (!r.ok) return r.error;
  const nb = r.game.tanks.reduce((n, t) => n + t.fish.length, 0);
  if (!confirm(`${what} : ${r.game.tanks.length} aquarium(s), ${nb} poissons, ${Math.round(r.game.money)} €${r.migrated ? ` (ancien format ${r.fromRev}, converti)` : ''}.\nRemplacer la partie actuelle ? Une copie de la partie actuelle est conservée (« Avant le dernier import »).`)) return 'Annulé : la partie actuelle est intacte.';
  const key = currentSaveKey(); save(g); snapshotBeforeImport(key); replacing = true;
  if (writeSave(key, JSON.stringify(r.game)) !== 'ok') { replacing = false; return 'Écriture impossible (stockage plein ou autre fenêtre ouverte) : la partie actuelle est intacte.'; }
  location.reload(); return null;
}
const saveFiles = session.mode === 'partie' && !viewer ? {
  exportFile: () => { save(g); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([exportFile(g)], { type: 'application/json' })); a.download = `aquascape-${new Date().toISOString().slice(0, 10)}.json`; document.body.append(a); a.click(); a.remove(); },
  importText: (text: string) => applySaveText(text, 'Fichier'),
  backups: () => backups(currentSaveKey()).map((b) => ({ slot: b.slot, label: b.slot === 'preimport' ? 'Avant le dernier import' : b.slot === 'bak1' ? 'Secours récent' : 'Secours ancien' })),
  erase: () => { eraseSave(); location.href = location.pathname; },
  restore: (slot: string) => { const raw = readBackup(currentSaveKey(), slot as 'bak1'); return raw ? applySaveText(raw, 'Copie de secours') : 'Copie de secours introuvable.'; },
} : undefined;
const panels = makePanels(() => g, () => tank, document.getElementById('ui') as HTMLElement, () => { dash.toggle(false); screens?.closeSettings(); atelier.close(); net.close(); });
const quetes = session.mode === 'partie' && !viewer ? makeQuetes(() => g, () => tank, document.getElementById('ui') as HTMLElement, (w) => dockGo(w), persistGame) : { open: false, toggle(_s?: boolean) { /* démo et second écran : pas de missions */ }, update() { /* idem */ }, render() { /* idem */ } };
const atelier = makeAtelier(() => g, () => tank, document.getElementById('ui') as HTMLElement, () => { dash.toggle(false); screens?.closeSettings(); panels.closeAll(); net.close(); }, persistGame, () => { persistGame(); setTimeout(() => location.reload(), 350); });
const net = makeInternet(() => g, () => tank, document.getElementById('ui') as HTMLElement, () => { dash.toggle(false); screens?.closeSettings(); panels.closeAll(); atelier.close(); }, persistGame, thumbs);
if (session.mode === 'partie') { if (viewer) startViewer(g, tank, (s) => { const n = $('v2'); n.textContent = s === 'ok' ? '' : s === 'attente' ? 'Second écran : en attente de la fenêtre principale…' : 'Second écran : cette partie n’affiche pas le même aquarium. Rechargez cette fenêtre.'; n.style.display = s === 'ok' ? 'none' : 'block'; }); else startPrimary(() => g); }
// Sauvegarde automatique de la vraie partie : toutes les 20 s, à chaque achat, quand l'onglet se masque et à la fermeture.
if (session.mode === 'partie') { setInterval(persistGame, 20000); addEventListener('beforeunload', persistGame); document.addEventListener('visibilitychange', () => { if (document.hidden) persistGame(); }); }
if (qp.has('shop')) setTimeout(() => panels.shop(true), 500); if (qp.has('missions')) setTimeout(() => quetes.toggle(true), 500); if (qp.has('enc')) setTimeout(() => { panels.encyclo(true); }, 500); if (qp.has('inv')) setTimeout(() => panels.inventory(true), 500);
if (qp.has('dash')) setTimeout(() => dash.toggle(true), 500);
screens = makeScreens({
  host: document.getElementById('ui') as HTMLElement, state: S0,
  onOpen: () => { dash.toggle(false); panels.closeAll(); },
  modes: MODES.map((m) => ({ id: m.id, label: m.label, sub: m.id === 'fine' ? 'recommandé' : undefined })), profiles: PROFILES.map((q) => ({ id: q.id, label: q.label })),
  apply: (st) => { if (st.meuble !== meuble.current) void meuble.set(st.meuble); if (st.piece !== piece.current) void piece.set(st.piece); setMode(MODES.findIndex((m) => m.id === st.mode)); if (st.prof !== prof.id) applyProfile(st.prof); setAmb(st.amb); if (!wall) setCam(st.cam as typeof camMode); idleMs = st.idle * 1000; clockAlways = st.clock; showInfo = st.info; applyVis(); persist(); },
  summary: () => { const alive = tank.fish.filter((f) => f.state !== 'dead').length; const w = tank.water; const bad = w.no2 > 0.3 || w.tan > 0.3 || w.no3 > 80 || w.o2 < 4.5; const warn = w.no2 > 0.05 || w.tan > 0.05 || w.no3 > 40 || w.o2 < 6; return { name: tank.name, fish: alive, state: bad ? 'critique' : warn ? 'à surveiller' : 'bon' }; },
  go: { enter: () => undefined, wall: () => toggleWall(true), shop: () => panels.shop(true) },
  files: saveFiles,
});
const quietStart = ['shop', 'enc', 'inv', 'missions', 'dash', 'wall', 'studio', 'cam', 'nohome'].some((k) => qp.has(k));
let homeSeen = false; try { homeSeen = sessionStorage.getItem('aquascape.proto.home') === '1'; } catch { /* ignoré */ }
if (!quietStart && !homeSeen) setTimeout(() => screens.home(true), 900);
if (qp.has('settings')) setTimeout(() => screens.settings(true), 500);
group('Rendu', MODES.map((m, i) => [m.id, `${i + 1} · ${m.label}`]), (id) => setMode(MODES.findIndex((m) => m.id === id)), 'mode');
group('Ambiance', [['day', 'Jour'], ['night', 'Nuit'], ['auto', 'Cycle'], ['clock', 'Heure réelle']], (id) => setAmb(id as Settings['amb']), 'amb');
group('Caméra', [['fixe', 'Classique'], ['plein', 'Fond d’écran'], ['libre', 'Libre']], (id) => setCam(id as typeof camMode), 'cam');
group('Fond du bac', FONDS, (id) => { void fonds.set(id).then(btnState); btnState(); }, 'fond');
group('Qualité', PROFILES.map((q) => [q.id, q.label]), (id) => applyProfile(id), 'qual');
group('Affichage', [['wall', 'Fond d’écran'], ['desk', 'Bureau'], ['fs', 'Plein écran'], ['hide', 'Masquer']], (id) => { if (id === 'desk') { if (wall) setCam(camMode === 'bureau' ? 'cine' : 'bureau'); else toggleWall(true, true); } else if (id === 'wall') toggleWall(); else if (id === 'fs') toggleFS(); else toggleUI(); }, 'disp');
// ── Dock de navigation (direction E) : les écrans ; les contrôles de vue sont derrière « Vue » ──
const IC: Record<string, string> = {
  net: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>',
  vac: '<path d="M3 20h18M6 20V10l6-5 6 5v10M10 20v-5h4v5"/>',
  jrn: '<path d="M6 3h11a2 2 0 012 2v14a2 2 0 01-2 2H6zM6 3v18M10 8h6M10 12h6"/>',
  ent: '<path d="M12 3c3 4 6 7 6 11a6 6 0 01-12 0c0-4 3-7 6-11zM9 15a3 3 0 003 3"/>',
  mat: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
  atl: '<path d="M14.5 4.5l5 5L9 20H4v-5z"/><path d="M12 7l5 5"/>',
  dash: '<path d="M4 19V9M10 19V4M16 19v-7M22 19H2"/>', shop: '<path d="M5 8h14l-1 12H6zM9 8a3 3 0 016 0"/>', mis: '<path d="M6 21V4M6 5h11l-2 4 2 4H6"/>',
  enc: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19a2 2 0 012-2h13"/>', inv: '<path d="M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9"/>',
  set: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', view: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
};
const dock = document.createElement('div'); dock.id = 'dock'; dock.className = 'panel';
const DOCK: [string, string][] = [['dash', 'Tableau de bord'], ...(session.mode === 'partie' ? [['atl', 'Atelier'] as [string, string]] : []), ['mat', 'Matériel'], ['net', 'Internet'], ...(session.mode === 'partie' ? [['ent', 'Entretien'] as [string, string], ['jrn', 'Journal'] as [string, string], ['vac', 'Vacances'] as [string, string]] : []), ['shop', 'Boutique'], ...(session.mode === 'partie' ? [['mis', 'Missions'] as [string, string]] : []), ['enc', 'Encyclopédie'], ['inv', 'Inventaire'], ['set', 'Réglages'], ['view', 'Vue']];
for (const [id, lab] of DOCK) { const b = document.createElement('button'); b.dataset.d = id; b.title = lab; b.setAttribute('aria-label', lab); b.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${IC[id]}</svg><span>${lab}</span>`; b.onclick = () => dockGo(id); dock.append(b); }
$('ui').append(dock); bar.style.display = 'none';
function dockGo(id: string) {
  if (viewer) return;   // le second écran n'affiche que : aucune action locale
  if (id !== 'atl') atelier.close();
  if (id !== 'net') net.close();
  if (id !== 'jrn') journal.close();
  if (id !== 'vac') vacances.close();
  if (id !== 'ent') entretien.close();
  if (id !== 'mat') materiel.close();
  if (id === 'net') { panels.closeAll(); screens.closeSettings(); dash.toggle(false); net.toggle(); } else if (id === 'atl') atelier.toggle(); else if (id === 'mat') { panels.closeAll(); screens.closeSettings(); dash.toggle(false); materiel.toggle(); } else if (id === 'ent') { panels.closeAll(); screens.closeSettings(); dash.toggle(false); entretien.toggle(); } else if (id === 'vac') { panels.closeAll(); screens.closeSettings(); dash.toggle(false); vacances.toggle(); } else if (id === 'jrn') { panels.closeAll(); screens.closeSettings(); dash.toggle(false); journal.toggle(); } else if (id === 'dash') { panels.closeAll(); screens.closeSettings(); dash.toggle(); } else if (id === 'shop') panels.shop(); else if (id === 'mis') quetes.toggle(); else if (id === 'enc') panels.encyclo();
  else if (id === 'inv') panels.inventory(); else if (id === 'set') screens.settings(); else { bar.style.display = bar.style.display === 'none' ? 'flex' : 'none'; }
  dockState();
}
function dockState() { for (const b of dock.querySelectorAll('button')) { const id = (b as HTMLElement).dataset.d!; const on = id === 'dash' ? dash.visible : id === 'shop' ? panels.open === 'shop' : id === 'mis' ? quetes.open : id === 'enc' ? panels.open === 'encyclo' : id === 'inv' ? panels.open === 'inventory' : id === 'atl' ? atelier.open : id === 'ent' ? entretien.open : id === 'net' ? net.open : id === 'set' ? screens.settingsOpen : id === 'jrn' ? journal.open : id === 'vac' ? vacances.open : id === 'mat' ? materiel.open : bar.style.display !== 'none'; b.classList.toggle('on', on); } }
setInterval(dockState, 300);
function setMode(i: number) { modeIdx = (i + MODES.length) % MODES.length; post.setMode(MODES[modeIdx]); btnState(); persist(); }
/** Couleur de la rampe haut de gamme allumée du bac (selon l'heure locale), sinon null (lumière classique). */
function lampTint(t: typeof tank): string | null {
  const d = new Date(); const hr = d.getHours() + d.getMinutes() / 60;
  for (const it of t.items) { if (it.kind !== 'equip') continue; const def = eqById(it.def); if (def.kind === 'light' && def.smart && it.eq?.on && it.eq.broken !== 'dead' && !(t.outage ?? 0)) return lampColor(hr, def.spectrum === 'marine', it.eq.tone ?? 0, it.eq.on_h ?? 8, it.eq.off_h ?? 20); }
  return null;
}
function btnState() { for (const b of bar.querySelectorAll('button')) { const bb = b as HTMLButtonElement; const g2 = bb.dataset.g, id = bb.dataset.id; bb.classList.toggle('on', (g2 === 'mode' && id === MODES[modeIdx].id) || (g2 === 'qual' && id === prof.id) || (g2 === 'fond' && id === fonds.current) || (g2 === 'cam' && id === camMode) || (g2 === 'amb' && ((id === 'clock' && clockDay) || (id === 'auto' && autoDay) || (!autoDay && !clockDay && ((id === 'day' && dayTarget === 1) || (id === 'night' && dayTarget === 0)))))); } }
function setAmb(id: Settings['amb']) { autoDay = id === 'auto'; clockDay = id === 'clock'; if (id === 'day') dayTarget = 1; if (id === 'night') dayTarget = 0; btnState(); persist(); }
let idleMs = S0.idle * 1000; let clockAlways = S0.clock; let showInfo = S0.info;
function persist() { saveSettings({ mode: MODES[modeIdx].id, prof: prof.id, amb: clockDay ? 'clock' : autoDay ? 'auto' : dayTarget > 0.5 ? 'day' : 'night', cam: camMode === 'libre' || wall ? camMode : camMode, idle: idleMs / 1000, clock: clockAlways, info: showInfo, meuble: meuble.current, piece: piece.current }); }
function applyVis() { $('info').style.display = showInfo ? '' : 'none'; $('help').style.display = showInfo ? '' : 'none'; $('clock').style.display = wall || clockAlways ? 'block' : 'none'; }
function toggleFS() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); }
// Fond d'écran : interface cachée, plein écran, caméra ciné, lumière suivant l'heure réelle, horloge discrète.
// Un mouvement de souris révèle l'interface 4 s ; W ou Échap pour quitter.
let wallPrev = { c: false, a: false }; let wall = false; let idleT: ReturnType<typeof setTimeout> | undefined;
function wallIdle() { if (!wall || viewer) return; $('ui').classList.remove('hide'); document.body.style.cursor = ''; clearTimeout(idleT); idleT = setTimeout(() => { if (wall) { $('ui').classList.add('hide'); document.body.style.cursor = 'none'; } }, idleMs); }
function toggleWall(on?: boolean, desk = false) {
  const was = wall; wall = on ?? !wall; if (wall && !was) { wallPrev = { c: clockDay, a: autoDay }; clockDay = true; autoDay = false; } else if (!wall && was) { clockDay = wallPrev.c; autoDay = wallPrev.a; } applyVis();
  if (wall) { dash.toggle(false); setCam(desk ? 'bureau' : 'plein'); $('ui').classList.add('hide'); document.body.style.cursor = 'none'; if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => undefined); }
  else { $('ui').classList.remove('hide'); document.body.style.cursor = ''; clearTimeout(idleT); setCam('fixe'); if (document.fullscreenElement) document.exitFullscreen(); }
  // Fond d'écran : plus d'effet verre (vitres, silicone, cadre, rampe) et raccourcis de sortie en tout petit, en bas.
  updateGlass();
  let keys = document.getElementById('wallkeys');
  if (wall && !keys) { keys = document.createElement('div'); keys.id = 'wallkeys'; keys.textContent = 'Échap ou W : quitter · H : interface · C : caméra · D : jour/nuit · F : plein écran'; keys.style.cssText = 'position:fixed;left:0;right:0;bottom:6px;text-align:center;font:10px system-ui,sans-serif;letter-spacing:.04em;color:#fff;opacity:.35;pointer-events:none;text-shadow:0 0 3px #000;z-index:5'; document.body.append(keys); }
  if (keys) keys.style.display = wall ? 'block' : 'none';
  btnState();
}
addEventListener('mousemove', wallIdle);
if (qp.has('wall')) setTimeout(() => toggleWall(true), 400);
if (qp.has('bureau') || viewer) setTimeout(() => toggleWall(true, true), 400);   // mode bureau : vue frontale, interface cachée, lumière à l'heure réelle
function toggleUI() { $('ui').classList.toggle('hide'); $('clock').style.display = $('ui').classList.contains('hide') ? 'block' : 'none'; }
addEventListener('keydown', (e) => { if ((e.target as HTMLElement).tagName === 'INPUT') return; const k = e.key.toLowerCase(); if (k === 'b') { dockGo('dash'); return; } if (k === 's') { dockGo('shop'); return; } if (k === 'm') { dockGo('mis'); return; } if (k === 'n') { nourrir.feed(); return; } if (k === 'e') { dockGo('enc'); return; } if (k === 'r') { dockGo('set'); return; } if (k === 'i') { dockGo('inv'); return; } if (k === 'v') { dockGo('view'); return; } if (k >= '1' && k <= '4') setMode(+k - 1); else if (k === 'd') { autoDay = false; dayTarget = dayTarget > 0.5 ? 0 : 1; btnState(); } else if (k === 'c') { const o: (typeof camMode)[] = ['fixe', 'plein', 'libre']; setCam(o[(o.indexOf(camMode) + 1) % o.length]); } else if (k === 'f') toggleFS(); else if (k === 'h') toggleUI(); else if (k === 'w') toggleWall(); else if (k === 'escape') { if (wall) toggleWall(false); else { panels.closeAll(); screens.closeSettings(); dash.toggle(false); atelier.close(); net.close(); journal.close(); vacances.close(); entretien.close(); materiel.close(); dockState(); } } else if (k === 'q') { applyProfile(PROFILES[(PROFILES.indexOf(prof) + 1) % PROFILES.length].id); } else if (k === 'a') { autoDay = !autoDay; btnState(); } });
// clic poisson → fiche
const ray = new THREE.Raycaster(); const ptr = new THREE.Vector2();
canvas.addEventListener('click', (ev) => {
  if (suppressClick) return;
  ptr.set(ev.clientX / innerWidth * 2 - 1, -(ev.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ptr, camera); ray.far = 1000;
  const bodies = [...fishMap.values()].map((e) => e.inst.body); const hit = ray.intersectObjects(bodies, false)[0];
  if (hit) { followId = hit.object.userData.fid; showFish(followId); if (camMode === 'suivi') return; } else $('fish').style.display = 'none';
});
// Glisser-déposer du décor : Maj + glisser sur une roche, une racine, une plante ou un appareil le déplace sur le plan du sol (le moteur le recale sur le fond,
// et les coraux d'une roche déplacée la suivent). Sans Maj, la souris continue d'orbiter ou de cliquer les poissons.
// Mode déplacement (bouton « Déplacer » en haut, touche G) : glisser direct sur n'importe quelle pierre, racine, plante ou appareil, sans Maj ni appui long.
let moveMode = false; const editing = () => moveMode || materiel.open;
const movebtn = document.createElement('button'); movebtn.id = 'movebtn'; movebtn.textContent = 'Déplacer'; movebtn.title = 'Déplacer pierres, plantes et appareils à la main (G)';
const movehint = document.createElement('div'); movehint.style.cssText = 'position:fixed;left:50%;bottom:44px;transform:translateX(-50%);padding:6px 14px;background:rgba(18,32,38,.92);border:1px solid #7fe0d0;color:#d6e4e6;font:12px ui-monospace,Menlo,monospace;z-index:6;display:none;pointer-events:none;text-align:center';
movehint.textContent = 'Mode déplacement : faites glisser une pierre, une plante ou un appareil · molette = tourner · flèches = ajuster · G pour quitter';
document.body.append(movehint); document.getElementById('top')?.append(movebtn);
function setMoveMode(on: boolean) { moveMode = on; movebtn.classList.toggle('on', on); movehint.style.display = on ? 'block' : 'none'; if (!on && !materiel.open) showSel(null); }
movebtn.onclick = () => setMoveMode(!moveMode);
addEventListener('keydown', (e) => { if ((e.target as HTMLElement).tagName === 'INPUT' || e.ctrlKey || e.metaKey) return; if (e.key.toLowerCase() === 'g') setMoveMode(!moveMode); else if (e.key === 'Escape' && moveMode) setMoveMode(false); });
let drag: { uid: string; plane: THREE.Plane; dx: number; dz: number; dy: number; z0: number; wall: boolean; moved: boolean } | null = null;
const dragHit = new THREE.Vector3();
function itemUidAt(ev: PointerEvent): { uid: string; point: THREE.Vector3 } | null {
  ptr.set(ev.clientX / innerWidth * 2 - 1, -(ev.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ptr, camera); ray.far = 1000;
  const pairs: [string, THREE.Object3D][] = [...itemMap.entries()]; for (const [uid, e] of equipMap) pairs.push([uid, e.obj]);
  let best: { uid: string; point: THREE.Vector3; d: number } | null = null;
  for (const [uid, obj] of pairs) { const h = ray.intersectObject(obj, true)[0]; if (h && (!best || h.distance < best.d)) best = { uid, point: h.point.clone(), d: h.distance }; }
  return best;
}
function startDrag(ev: PointerEvent): boolean {
  if (viewer || wall) return false;
  const h = itemUidAt(ev); if (!h) return false;
  const it = tank.items.find((i) => i.uid === h.uid); if (!it) return false;
  const wx = it.x - L / 2, wz = -Dp / 2 + it.z * Dp;
  // un appareil posé sur la vitre se déplace dans le plan de face (gauche-droite ET haut-bas) ; le reste glisse sur le sol
  const onGlass = it.kind === 'equip' && eqById(it.def).place === 'wall';
  drag = { uid: h.uid, plane: onGlass ? new THREE.Plane(new THREE.Vector3(0, 0, 1), -h.point.z) : new THREE.Plane(new THREE.Vector3(0, 1, 0), -h.point.y), dx: wx - h.point.x, dz: wz - h.point.z, dy: it.y - h.point.y, z0: it.z, wall: onGlass, moved: false };
  showSel(h.uid); if (materiel.open) materiel.select(h.uid);
  controls.enabled = false; try { canvas.setPointerCapture(ev.pointerId); } catch { /* appui long : le doigt a pu se lever entre-temps */ } return true;
}
// Souris : Maj + glisser. Tactile : appui long (0,45 s) sur le décor sans bouger, puis glisser ; un geste qui bouge avant reste une rotation de la caméra.
let press: { id: number; x: number; y: number; timer: number } | null = null;
const cancelPress = () => { if (press) { clearTimeout(press.timer); press = null; } };
canvas.addEventListener('pointerdown', (ev) => {
  if (ev.pointerType === 'touch' && editing()) { if (startDrag(ev)) { ev.preventDefault(); ev.stopPropagation(); } return; }   // panneau Matériel ouvert : le doigt saisit tout de suite l'appareil ou le décor touché
  if (ev.pointerType === 'touch') {
    cancelPress(); const e0 = { id: ev.pointerId, x: ev.clientX, y: ev.clientY };
    press = { ...e0, timer: window.setTimeout(() => { press = null; if (startDrag(new PointerEvent('pointerdown', { pointerId: e0.id, clientX: e0.x, clientY: e0.y }))) navigator.vibrate?.(15); }, 450) };
    return;
  }
  if (!ev.shiftKey && !editing()) return;   // souris : glisser direct quand le panneau Matériel est ouvert, sinon Maj + glisser
  if (startDrag(ev)) { ev.preventDefault(); ev.stopPropagation(); }
}, true);
canvas.addEventListener('pointermove', (ev) => { if (press && Math.hypot(ev.clientX - press.x, ev.clientY - press.y) > 8) cancelPress(); });
canvas.addEventListener('pointerup', cancelPress); canvas.addEventListener('pointercancel', cancelPress);
canvas.addEventListener('pointermove', (ev) => {
  if (!drag) return;
  ptr.set(ev.clientX / innerWidth * 2 - 1, -(ev.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ptr, camera);
  if (!ray.ray.intersectPlane(drag.plane, dragHit)) return;
  if (drag.wall) { const it = tank.items.find((i) => i.uid === drag!.uid); if (!it) return; moveItem(tank, drag.uid, dragHit.x + drag.dx + L / 2, dragHit.y + drag.dy, it.z); }
  else { const nz = (dragHit.z + drag.dz + Dp / 2) / Dp; moveItem(tank, drag.uid, dragHit.x + drag.dx + L / 2, 0, drag.z0 + (nz - drag.z0) * 0.6); }   // profondeur amortie : vue de face, un léger écart vertical de la souris ferait sauter l'élément du fond à la vitre
  drag.moved = true; syncItems(); syncEquip(); syncCorals(); carte.refresh(); liveRefresh();
});
// molette pendant le glissé : tourne l'appareil par pas de 15° ; flèches : déplacement fin de l'élément sélectionné (Maj = 5 cm)
const liveRefresh = (() => { let t = 0; return () => { if (t) return; t = window.setTimeout(() => { t = 0; materiel.refresh(); }, 120); }; })();
canvas.addEventListener('wheel', (ev) => { if (!drag) return; const it = tank.items.find((i) => i.uid === drag!.uid); if (!it || it.kind !== 'equip') return; ev.preventDefault(); rotateItem(tank, it.uid, ev.deltaY > 0 ? 15 : -15); drag.moved = true; syncEquip(); carte.refresh(); liveRefresh(); }, { passive: false });
addEventListener('keydown', (e) => {
  if (!selUid || !editing() || (e.target as HTMLElement).tagName === 'INPUT' || !e.key.startsWith('Arrow')) return;
  const it = tank.items.find((i) => i.uid === selUid); if (!it) return; e.preventDefault(); const st = e.shiftKey ? 5 : 1; const wall = it.kind === 'equip' && eqById(it.def).place === 'wall';
  const dx = e.key === 'ArrowRight' ? st : e.key === 'ArrowLeft' ? -st : 0, dv = e.key === 'ArrowUp' ? st : e.key === 'ArrowDown' ? -st : 0;
  moveItem(tank, it.uid, it.x + dx, it.y + (wall ? dv : 0), it.z + (wall ? 0 : -dv / Dp)); syncItems(); syncEquip(); syncCorals(); carte.refresh(); persistSoon(); liveRefresh();
});
// contour de l'élément sélectionné (appareil ou décor), tant que le panneau Matériel est ouvert
let selUid: string | null = null; let selBox: THREE.BoxHelper | null = null;
function showSel(uid: string | null) {
  if (selBox) { world.root.remove(selBox); selBox.geometry.dispose(); selBox = null; } selUid = uid; if (!uid) return;
  const obj = equipMap.get(uid)?.obj ?? itemMap.get(uid); if (!obj) { selUid = null; return; }
  selBox = new THREE.BoxHelper(obj, 0x7fe0d0); const m = selBox.material as THREE.LineBasicMaterial; m.depthTest = false; m.transparent = true; selBox.renderOrder = 40; world.root.add(selBox);
}
const endDrag = (ev: PointerEvent) => { if (!drag) return; const moved = drag.moved; drag = null; controls.enabled = camMode === 'libre'; try { canvas.releasePointerCapture(ev.pointerId); } catch { /* déjà relâché */ } if (moved) { persistGame(); suppressClick = true; setTimeout(() => { suppressClick = false; }, 0); } };
let suppressClick = false;
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
function showFish(id: number) {
  const f = tank.fish.find((x) => x.id === id); if (!f) return; const sp = speciesById(f.sp); const el = $('fish'); el.style.display = 'block';
  const lvl = (v: number, inv = false) => { const g2 = inv ? 100 - v : v; return g2 > 66 ? '#9fbf7a' : g2 > 33 ? '#e6b95e' : '#e58f6e'; };
  const m = (label: string, v: number, inv = false) => `<div class="fm"><span>${label}</span><b>${v.toFixed(0)} %</b></div><div class="fb"><i style="width:${clamp(v, 0, 100)}%;background:${lvl(v, inv)}"></i></div>`;
  const STATE: Record<string, string> = { dead: 'mort', rest: 'au repos', forage: 'cherche à manger', school: 'en banc', flee: 'fuit', cruise: 'nage', hunt: 'chasse', defend: 'défend son territoire', spawn: 'fraie' };
  const months = f.ageH / 24 / 30; const pct = clamp(f.len / Math.max(0.1, f.lenMax) * 100, 0, 100);
  el.innerHTML = `<h3>${f.name ?? sp.fr}</h3><em>${sp.latin}</em><div class="fs">${f.sex === 'm' ? 'Mâle' : 'Femelle'} · ${months < 1 ? '< 1 mois' : months.toFixed(1).replace('.', ',') + ' mois'} · ${STATE[f.state] ?? f.state}</div>${sp.persona ? `<div class="fs">Caractère : ${describePerso(f)}</div>` : ''}
    <div class="fm"><span>Taille</span><b>${f.len.toFixed(1).replace('.', ',')} / ${f.lenMax.toFixed(1).replace('.', ',')} cm</b></div><div class="fb"><i style="width:${pct}%;background:#7fb7b0"></i></div>
    ${m('Santé', f.health)}${m('Réserves', f.reserve * 100)}${m('Stress', f.stress, true)}${(() => { const o = observe(f); return o ? `<div class="fd">Signes (${o.level}) : ${o.signs.join(' ; ')}.<br><small>Hypothèses : ${o.hypotheses.join(' / ')}. Testez l’eau avant de traiter.</small></div>` : ''; })()}`;
}

// ── Studio : un poisson grand format (?studio=espèce) pour juger la modélisation ──
const studioSp = qp.get('studio'); let studio: FishInstance | null = null as FishInstance | null;
const allStudio: FishInstance[] = [];
if (studioSp === 'all') { const ids = ['neon', 'guppy', 'rasbora', 'cory', 'angel', 'discus', 'ancistrus', 'piranha']; ids.forEach((id, i) => { const sp = speciesById(id); const fi = makeFish(sp, i * 0.13); fi.group.scale.setScalar(sp.adult * 1.7); fi.group.position.set(-66 + (i % 4) * 44, H * 0.5 + (i < 4 ? 14 : -14), 0); fi.u.uSwim.value = 0.3; fi.u.uOmega.value = 4; world.root.add(fi.group); allStudio.push(fi); }); camMode = 'libre'; controls.enabled = false; for (const o of scapeObjs) o.visible = false; }
if (studioSp && studioSp !== 'all') { const sp = speciesById(studioSp); studio = makeFish(sp, 0.3); studio.group.scale.setScalar(Math.min(28, 2.6 * 28 / Math.max(...[sp.adult]) * 0 + 24)); studio.group.position.set(0, H * 0.5, 0); studio.u.uSwim.value = 0.35; studio.u.uOmega.value = 5; world.root.add(studio.group); camMode = 'libre'; controls.enabled = false; for (const o of scapeObjs) o.visible = false; }
if (studio && useGLB) void loadGLB(glbKey(studioSp!, qp.get('sex') ?? undefined), 0).then(() => { const g = makeGLBFish(glbKey(studioSp!, qp.get('sex') ?? undefined), 0.3); if (!g) return; const old = studio!; g.group.scale.copy(old.group.scale); g.group.position.copy(old.group.position); world.root.remove(old.group); world.root.add(g.group); studio = g; });
// ── Boucle ──
let last = performance.now(), acc = 0, T = 0, fps = 60, frames = 0, fpsAcc = 0; const info = $('info'); let slow = 0;
// La démonstration crée ses poissons « versés » à la surface : sans échauffement, ils mettent ~1 min à rejoindre leur zone de vie (corydoras au sol, néons à mi-hauteur).
if (session.mode === 'demo' && !studio && !allStudio.length) { const e0 = envAt(Date.now(), true); for (let i = 0; i < 90; i++) stepMovement(g, tank, 1, e0); }
syncFish(); btnState(); if (studio || allStudio.length) for (const e of fishMap.values()) e.inst.group.visible = false;
// ?watch=espèce[&n=2] : vue de contrôle serrée sur un individu précis (caméra de suivi à l'échelle de sa taille), pour juger un modèle dans le décor sans que les plantes le cachent.
const watchSp = qp.get('watch');
if (watchSp && !studio && !allStudio.length) { const list = [...fishMap.values()].filter((e) => e.f.sp === watchSp); const e = list[Math.min(list.length - 1, Math.max(0, (+(qp.get('n') ?? 1) || 1) - 1))]; if (e) { followId = e.f.id; watchK = Math.max(0.12, Math.min(1, speciesById(watchSp).adult / 12)); setCam('suivi'); } }
function loop(now: number) {
  if (now - last < 1000 / prof.fps - 2) { requestAnimationFrame(loop); return; }
  const dt = Math.min(0.1, (now - last) / 1000); last = now; T += dt; fpsAcc += dt; frames++;
  acc += dt; if (acc > 3) acc = 3; let steps = 0;
  while (acc >= 1) { acc -= 1; if (!viewer) simulate(g, 1, Date.now() - 1000, true); steps++; if (steps === 1) { dash.update(); panels.tick(); quetes.update(); { const pe = document.getElementById('purse'); if (pe) { if (session.mode === 'partie' && !viewer) { const v = isFinite(g.money) ? Math.round(g.money).toLocaleString('fr-FR') + ' €' : 'budget illimité'; pe.style.display = ''; if (pe.textContent !== v) pe.textContent = v; } } } } }
  const env = envAt(Date.now(), true); stepMovement(g, tank, dt, env);
  if (steps || ++slow % 60 === 0) { syncItems(); syncEquip(); syncTop(); syncCorals(); syncFish(); if (studio || allStudio.length) for (const e of fishMap.values()) e.inst.group.visible = false; }
  if (clockDay) { const d0 = new Date(); const hr = d0.getHours() + d0.getMinutes() / 60; const sm = (a: number, b: number, x: number) => clamp((x - a) / (b - a), 0, 1); dayTarget = sm(6, 8.5, hr) * (1 - sm(19, 21.5, hr)); }
  else if (autoDay) { const h = (T / 60) % 1; dayTarget = clamp(0.5 + 0.9 * Math.sin(h * Math.PI * 2 - Math.PI / 2) * -1, 0, 1) ; }
  day = lerp(day, dayTarget, 1 - Math.exp(-dt * 0.9)); world.setDay(day); { const sm = lampTint(tank); world.setTint(sm, day); } post.day = day; post.exposure = 0.95 + 0.25 * (1 - day) * 0 + 0.1 * day;
  world.setWet(tank.filled); world.setWaterY(tank.filled ? waterHeight(tank) : 0); world.update(T, dt); updateFish(dt, T); nourrir.update(); drainEvents(); effets.update(dt); updateDecor(dt); vie3d.update(dt); salissures.update(dt); if (selBox) { if (!editing()) showSel(null); else selBox.update(); } air3d.update(T); for (const e of coralMap.values()) e.v.update(e.co, T, camera.position.distanceTo(e.v.group.position), 0.3); { const gs = studio as GlbFish | null; if (gs && gs.tick) gs.tick(dt, { state: qp.get('state') ?? 'cruise', spd: +(qp.get('spd') ?? 0.35), dist: 60, sick: 0, shell: (window as unknown as { __shell?: string }).__shell, swaps: (window as unknown as { __swaps?: number }).__swaps }); /* ?state=flee|forage|dead & ?spd=0 : voir chaque animation en studio */ } updateCamera(dt, T);
  const mp = world.motes.material as THREE.ShaderMaterial; const px = renderer.domElement.height / 1080; (mp.uniforms.uPx as { value: number }).value = px * (post.mode.px === 1 ? 1 : 1 / Math.max(1, post.mode.px * 0.9) * 1.6);
  (world.bubbles.material as THREE.ShaderMaterial).uniforms.uPx.value = (mp.uniforms.uPx as { value: number }).value;
  post.render(scene, camera, T);
  if (fpsAcc > 0.5) { fps = frames / fpsAcc; frames = 0; fpsAcc = 0; const w = tank.water; const info2 = renderer.info; info.innerHTML = `<b>${tank.name}</b><br>${tank.fish.filter((f) => f.state !== 'dead').length} poissons simulés · ${tank.items.filter((i) => i.kind === 'plant').length} plantes<br>${w.temp.toFixed(1)} °C · pH ${w.ph.toFixed(2)} · NO₃ ${w.no3.toFixed(1)} mg/L<br>${fps.toFixed(0)} i/s · ${renderer.domElement.width}×${renderer.domElement.height} · rendu ${post.rt.width}×${post.rt.height}<br>mém. ${info2.memory.geometries} géo · ${info2.memory.textures} tex${(performance as unknown as { memory?: { usedJSHeapSize: number } }).memory ? ' · tas ' + ((performance as unknown as { memory: { usedJSHeapSize: number } }).memory.usedJSHeapSize / 1048576).toFixed(0) + ' Mo' : ''}<br>${info2.render.calls} appels · ${(info2.render.triangles / 1000).toFixed(0)} k tri`;
    const d = new Date(); $('clock').textContent = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); if ($('fish').style.display === 'block') showFish(followId); }
  requestAnimationFrame(loop);
}
// Suivi 24 h : un échantillon par minute ; une dérive durable de géométries/textures/tas JS signale une fuite.
const memLog: { t: number; geo: number; tex: number; heap: number; calls: number }[] = [];
function memSample() { const m = renderer.info.memory; const pm = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory; memLog.push({ t: Date.now(), geo: m.geometries, tex: m.textures, heap: pm ? pm.usedJSHeapSize / 1048576 : 0, calls: renderer.info.render.calls }); if (memLog.length > 1500) memLog.shift(); }
setInterval(memSample, 60000); setTimeout(memSample, 3000);
(window as unknown as { __proto: unknown }).__proto = { showFish, memLog, toggleWall, applyProfile, setMode, setCam, scene, camera, renderer, post, world, tank, g, dash, panels, setDay: (k: number) => { dayTarget = k; day = k; autoDay = false; } };
Object.assign((window as unknown as { __proto: object }).__proto, { effets, fishMap, dockGo, controls, itemMap });
(window as unknown as { __snap: (n: string) => Promise<string> }).__snap = (n: string) => new Promise((res) => requestAnimationFrame(() => { post.render(scene, camera, T); const url = canvas.toDataURL('image/png'); fetch('/__snap?name=' + n, { method: 'POST', body: url }).then(() => res('ok')); }));
requestAnimationFrame((t) => { last = t; loop(t); });
setTimeout(() => (window as unknown as { hideLoad?: () => void }).hideLoad?.(), 600);
void U;
