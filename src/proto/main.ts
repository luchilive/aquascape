import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildShowTank } from '../sim/preset';
import { activeTank, simulate } from '../sim/game';
import { envAt } from '../sim/game';
import { stepMovement } from '../sim/behave';
import { waterHeight, derive } from '../sim/tank';
import { speciesById } from '../data/species';
import { PLANTS } from '../data/materials';
import { buildWorld } from './world';
import { buildSubstrate, buildRock, buildWood, buildPlant } from './scape';
import { makeFish, type FishInstance } from './fish3d';
import { Post, MODES } from './post';
import { U } from './shading';
import { clamp, lerp } from './util';
import { makeDashboard } from './dashboard';
import { makePanels } from './panels';
import type { Fish } from '../core/types';

const qp = new URLSearchParams(location.search);
const canvas = document.getElementById('c') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = true;


// ── Simulation réelle (même moteur que le jeu) ──
const g = buildShowTank('fresh'); const tank = activeTank(g); const D0 = derive(tank);
const L = D0.innerL, Dp = D0.innerD, H = D0.innerH; const waterY = waterHeight(tank);
const world = buildWorld(renderer, L, H, Dp, waterY);
const scene = world.scene;

// Décor depuis les objets réellement placés dans le bac
const rocks = tank.items.filter((i) => i.kind === 'rock' || i.kind === 'wood');
const sub = buildSubstrate(tank, L, Dp, rocks); world.root.add(sub);
const scapeObjs: THREE.Object3D[] = [sub];
const place = (m: THREE.Object3D, it: { x: number; y: number; z: number; rot: number; flip: boolean }, yBase: number) => {
  m.position.set(it.x - L / 2, yBase, -Dp / 2 + it.z * Dp); m.rotation.y = it.rot; if (it.flip) m.scale.x = -1; world.root.add(m); scapeObjs.push(m);
};
const floorY = (x: number, z: number) => { let best = 0; const p = sub.geometry.attributes.position; const NX = 220, NZ = 100; const ix = clamp(Math.round((x / L + 0.5) * NX), 0, NX), iz = clamp(Math.round((z / Dp + 0.5) * NZ), 0, NZ); best = p.getY(iz * (NX + 1) + ix); return best; };
const itemMap = new Map<string, THREE.Object3D>();
// Objets du bac → décor 3D. Rappelé chaque seconde : un achat (plante, roche, bois) apparaît en direct.
function syncItems() {
  for (const it of tank.items) {
    if (itemMap.has(it.uid)) continue;
    const wx = it.x - L / 2, wz = -Dp / 2 + it.z * Dp; let m: THREE.Object3D | null = null; let yb = 0;
    if (it.kind === 'rock') { m = buildRock(it); yb = floorY(wx, wz) - 1.2; }
    else if (it.kind === 'wood') { m = buildWood(it); yb = floorY(wx, wz) + 0.5; }
    else if (it.kind === 'plant') { const d = PLANTS.find((p) => p.id === it.def); if (d) { m = buildPlant(it, d); yb = floorY(wx, wz) - 0.3; } }
    if (m) { place(m, it, yb); itemMap.set(it.uid, m); }
  }
}
syncItems();

// ── Poissons : un individu simulé = un poisson affiché ──
const fishMap = new Map<number, { inst: FishInstance; f: Fish; q: THREE.Quaternion; sw: number }>();
function syncFish() {
  const seen = new Set<number>();
  for (const f of tank.fish) {
    seen.add(f.id); let e = fishMap.get(f.id);
    if (!e) { const sp = speciesById(f.sp); const inst = makeFish(sp, (f.id * 0.37) % 1); inst.group.userData.fid = f.id; inst.body.userData.fid = f.id; world.root.add(inst.group); e = { inst, f, q: new THREE.Quaternion(), sw: 0.5 }; fishMap.set(f.id, e); }
    e.f = f;
  }
  for (const [id, e] of fishMap) if (!seen.has(id)) { world.root.remove(e.inst.group); fishMap.delete(id); }
}
const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), up = new THREE.Vector3(0, 1, 0);
function updateFish(dt: number, t: number) {
  for (const e of fishMap.values()) {
    const f = e.f, grp = e.inst.group; const dead = f.state === 'dead';
    const wx = f.x - L / 2, wy = f.y, wz = -Dp / 2 + f.z * Dp;
    const vx = f.vx, vy = f.vy, vz = f.vz * Dp; const sp = Math.hypot(vx, vy, vz);
    grp.position.set(wx, dead ? Math.min(waterY - 1.5, wy + 0.0) : wy, wz); grp.scale.setScalar(Math.max(0.5, f.len));
    if (dead) { tmpQ.setFromEuler(tmpE.set(Math.PI, 0.4, 0.1)); } else {
      const yaw = Math.atan2(-vz, vx); const pitch = Math.atan2(vy, Math.hypot(vx, vz)) * 0.6; const roll = clamp(-(vz * 0.02), -0.3, 0.3);
      tmpQ.setFromEuler(tmpE.set(roll, yaw, pitch, 'YZX'));
      if (sp < 0.2) { /* conserve l'orientation */ tmpQ.copy(e.q); }
    }
    e.q.slerp(tmpQ, 1 - Math.exp(-dt * 4)); grp.quaternion.copy(e.q);
    const spd = clamp(sp / Math.max(1.5, f.len * 1.4), 0, 1);
    e.sw = lerp(e.sw, dead ? 0 : 0.25 + spd * 0.8, 1 - Math.exp(-dt * 3)); const u = e.inst.u; u.uSwim.value = e.sw; u.uOmega.value = (dead ? 0 : 5 + 7 * spd) ; u.uPhase.value += dt * (dead ? 0 : (4 + 9 * spd)) * 0; 
    // Stress / santé → teinte plus terne et nage plus lente
    const sick = clamp(f.stress / 100 + (1 - f.health / 100) * 0.7, 0, 1); (e.inst.mats[0] as THREE.MeshStandardMaterial).color.setScalar(1 - sick * 0.35);
  }
}

// ── Caméra ──
const camera = new THREE.PerspectiveCamera(30, 1, 5, 4000);
const controls = new OrbitControls(camera, canvas); controls.enableDamping = true; controls.dampingFactor = 0.06; controls.target.set(0, H * 0.46, 0); controls.maxPolarAngle = Math.PI * 0.62; controls.minDistance = 8; controls.maxDistance = 600; controls.enabled = false;
let camMode: 'fixe' | 'libre' | 'suivi' | 'immersif' | 'cine' = (qp.get('cam') as typeof camMode) || 'fixe'; let followId = -1;
function fitDist() { const vf = camera.fov * Math.PI / 180; const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect); return Math.max((H * 1.55) / 2 / Math.tan(vf / 2), (L * 1.18) / 2 / Math.tan(hf / 2)) ; }
function setCam(m: typeof camMode) { camMode = m; controls.enabled = m === 'libre'; if (m === 'libre') { controls.update(); } btnState(); }
const fixedPos = () => new THREE.Vector3(0, H * 0.55, Dp / 2 + fitDist());
camera.position.copy(fixedPos()); camera.lookAt(0, H * 0.46, 0);
function updateCamera(dt: number, t: number) {
  if (allStudio.length) { camera.position.set(0, H * 0.5, 100); camera.lookAt(0, H * 0.5, 0); return; }
  if (studio) { const a = qp.has('ang') ? +qp.get('ang')! : 0.0; camera.position.set(Math.sin(a) * 55, H * 0.5 + 6, Math.cos(a) * 55); camera.lookAt(0, H * 0.5, 0); return; }
  if (camMode === 'fixe') { const p = fixedPos(); camera.position.lerp(p, 1 - Math.exp(-dt * 3)); camera.lookAt(0, H * 0.44, 0); }
  else if (camMode === 'libre') controls.update();
  else if (camMode === 'suivi') {
    const e = fishMap.get(followId) ?? [...fishMap.values()][0]; if (e) { followId = e.f.id; const p = e.inst.group.position; const dir = tmpV.set(1, 0, 0).applyQuaternion(e.inst.group.quaternion); const want = new THREE.Vector3(p.x - dir.x * 22 + 6, p.y + 7, Math.min(Dp / 2 - 4, p.z + 24)); camera.position.lerp(want, 1 - Math.exp(-dt * 1.6)); const la = p.clone().add(dir.multiplyScalar(8)); controls.target.lerp(la, 1 - Math.exp(-dt * 3)); camera.lookAt(controls.target); }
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
let prof = PROFILES[Math.max(0, PROFILES.findIndex((q) => q.id === (qp.get('q') ?? 'std')))];
function applyProfile(id: string) {
  prof = PROFILES.find((q) => q.id === id) ?? prof; renderer.setPixelRatio(Math.min(devicePixelRatio, prof.pr)); post.scale = prof.scale;
  renderer.shadowMap.enabled = prof.shadows; renderer.shadowMap.needsUpdate = true; scene.traverse((o) => { const m = (o as THREE.Mesh).material; if (m) for (const mm of Array.isArray(m) ? m : [m]) mm.needsUpdate = true; });
  resize(); btnState();
}
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); post.resize(w, h); }
addEventListener('resize', resize);
renderer.setPixelRatio(Math.min(devicePixelRatio, prof.pr)); post.scale = prof.scale; renderer.shadowMap.enabled = prof.shadows;
let modeIdx = Math.max(0, MODES.findIndex((m) => m.id === (qp.get('mode') ?? 'fine'))); post.mode = MODES[modeIdx]; resize();

// ── Jour / nuit ──
let dayTarget = qp.get('time') === 'night' ? 0 : 1; let day = dayTarget; let autoDay = qp.has('auto'); let clockDay = false;
world.setDay(day);

// ── Interface ──
const $ = (id: string) => document.getElementById(id)!;
const bar = $('bar');
const group = (label: string, items: [string, string][], cb: (id: string) => void, cls: string) => { const d = document.createElement('div'); d.className = 'grp'; d.innerHTML = `<small>${label}</small>`; const r = document.createElement('div'); r.className = 'row'; for (const [id, lab] of items) { const b = document.createElement('button'); b.textContent = lab; b.dataset.id = id; b.dataset.g = cls; b.onclick = () => cb(id); r.append(b); } d.append(r); bar.append(d); };
const dash = makeDashboard(() => tank, document.getElementById('ui') as HTMLElement);
const panels = makePanels(() => g, () => tank, document.getElementById('ui') as HTMLElement, () => dash.toggle(false));
if (qp.has('shop')) setTimeout(() => panels.shop(true), 500); if (qp.has('missions')) setTimeout(() => panels.missions(true), 500); if (qp.has('enc')) setTimeout(() => { panels.encyclo(true); }, 500); if (qp.has('inv')) setTimeout(() => panels.inventory(true), 500);
if (qp.has('dash')) setTimeout(() => dash.toggle(true), 500);
group('Rendu', MODES.map((m, i) => [m.id, `${i + 1} · ${m.label}`]), (id) => setMode(MODES.findIndex((m) => m.id === id)), 'mode');
group('Ambiance', [['day', 'Jour'], ['night', 'Nuit'], ['auto', 'Auto']], (id) => { autoDay = id === 'auto'; if (id === 'day') dayTarget = 1; if (id === 'night') dayTarget = 0; btnState(); }, 'amb');
group('Caméra', [['fixe', 'Fixe'], ['libre', 'Libre'], ['suivi', 'Suivi'], ['immersif', 'Immersion'], ['cine', 'Ciné']], (id) => setCam(id as typeof camMode), 'cam');
group('Qualité', PROFILES.map((q) => [q.id, q.label]), (id) => applyProfile(id), 'qual');
group('Affichage', [['dash', 'Tableau de bord'], ['shop', 'Boutique'], ['mis', 'Missions'], ['enc', 'Encyclopédie'], ['inv', 'Inventaire'], ['wall', 'Fond d’écran'], ['fs', 'Plein écran'], ['hide', 'Masquer']], (id) => { if (id === 'dash') { panels.closeAll(); dash.toggle(); } else if (id === 'shop') panels.shop(); else if (id === 'mis') panels.missions(); else if (id === 'enc') panels.encyclo(); else if (id === 'inv') panels.inventory(); else if (id === 'wall') toggleWall(); else if (id === 'fs') toggleFS(); else toggleUI(); }, 'disp');
function setMode(i: number) { modeIdx = (i + MODES.length) % MODES.length; post.setMode(MODES[modeIdx]); btnState(); }
function btnState() { for (const b of bar.querySelectorAll('button')) { const bb = b as HTMLButtonElement; const g2 = bb.dataset.g, id = bb.dataset.id; bb.classList.toggle('on', (g2 === 'mode' && id === MODES[modeIdx].id) || (g2 === 'qual' && id === prof.id) || (g2 === 'cam' && id === camMode) || (g2 === 'amb' && ((id === 'auto' && autoDay) || (!autoDay && ((id === 'day' && dayTarget === 1) || (id === 'night' && dayTarget === 0)))))); } }
function toggleFS() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); }
// Fond d'écran : interface cachée, plein écran, caméra ciné, lumière suivant l'heure réelle, horloge discrète.
// Un mouvement de souris révèle l'interface 4 s ; W ou Échap pour quitter.
let wall = false; let idleT: ReturnType<typeof setTimeout> | undefined;
function wallIdle() { if (!wall) return; $('ui').classList.remove('hide'); document.body.style.cursor = ''; clearTimeout(idleT); idleT = setTimeout(() => { if (wall) { $('ui').classList.add('hide'); document.body.style.cursor = 'none'; } }, 4000); }
function toggleWall(on?: boolean) {
  wall = on ?? !wall; clockDay = wall; autoDay = false; $('clock').style.display = wall ? 'block' : 'none';
  if (wall) { dash.toggle(false); setCam('cine'); $('ui').classList.add('hide'); document.body.style.cursor = 'none'; if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => undefined); }
  else { $('ui').classList.remove('hide'); document.body.style.cursor = ''; clearTimeout(idleT); setCam('fixe'); if (document.fullscreenElement) document.exitFullscreen(); }
  btnState();
}
addEventListener('mousemove', wallIdle);
if (qp.has('wall')) setTimeout(() => toggleWall(true), 400);
function toggleUI() { $('ui').classList.toggle('hide'); $('clock').style.display = $('ui').classList.contains('hide') ? 'block' : 'none'; }
addEventListener('keydown', (e) => { if ((e.target as HTMLElement).tagName === 'INPUT') return; const k = e.key.toLowerCase(); if (k === 'b') { panels.closeAll(); dash.toggle(); return; } if (k === 's') { panels.shop(); return; } if (k === 'm') { panels.missions(); return; } if (k === 'e') { panels.encyclo(); return; } if (k === 'i') { panels.inventory(); return; } if (k >= '1' && k <= '4') setMode(+k - 1); else if (k === 'd') { autoDay = false; dayTarget = dayTarget > 0.5 ? 0 : 1; btnState(); } else if (k === 'c') { const o = ['fixe', 'libre', 'suivi', 'immersif', 'cine'] as const; setCam(o[(o.indexOf(camMode) + 1) % o.length]); } else if (k === 'f') toggleFS(); else if (k === 'h') toggleUI(); else if (k === 'w') toggleWall(); else if (k === 'escape' && wall) toggleWall(false); else if (k === 'q') { applyProfile(PROFILES[(PROFILES.indexOf(prof) + 1) % PROFILES.length].id); } else if (k === 'a') { autoDay = !autoDay; btnState(); } });
// clic poisson → fiche
const ray = new THREE.Raycaster(); const ptr = new THREE.Vector2();
canvas.addEventListener('click', (ev) => {
  ptr.set(ev.clientX / innerWidth * 2 - 1, -(ev.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ptr, camera); ray.far = 1000;
  const bodies = [...fishMap.values()].map((e) => e.inst.body); const hit = ray.intersectObjects(bodies, false)[0];
  if (hit) { followId = hit.object.userData.fid; showFish(followId); if (camMode === 'suivi') return; } else $('fish').style.display = 'none';
});
function showFish(id: number) {
  const f = tank.fish.find((x) => x.id === id); if (!f) return; const sp = speciesById(f.sp); const el = $('fish'); el.style.display = 'block';
  const lvl = (v: number, inv = false) => { const g2 = inv ? 100 - v : v; return g2 > 66 ? '#9fbf7a' : g2 > 33 ? '#e6b95e' : '#e58f6e'; };
  const m = (label: string, v: number, inv = false) => `<div class="fm"><span>${label}</span><b>${v.toFixed(0)} %</b></div><div class="fb"><i style="width:${clamp(v, 0, 100)}%;background:${lvl(v, inv)}"></i></div>`;
  const STATE: Record<string, string> = { dead: 'mort', rest: 'au repos', forage: 'cherche à manger', school: 'en banc', flee: 'fuit', cruise: 'nage', hunt: 'chasse', defend: 'défend son territoire', spawn: 'fraie' };
  const months = f.ageH / 24 / 30; const pct = clamp(f.len / Math.max(0.1, f.lenMax) * 100, 0, 100);
  el.innerHTML = `<h3>${f.name ?? sp.fr}</h3><em>${sp.latin}</em><div class="fs">${f.sex === 'm' ? 'Mâle' : 'Femelle'} · ${months < 1 ? '< 1 mois' : months.toFixed(1).replace('.', ',') + ' mois'} · ${STATE[f.state] ?? f.state}</div>
    <div class="fm"><span>Taille</span><b>${f.len.toFixed(1).replace('.', ',')} / ${f.lenMax.toFixed(1).replace('.', ',')} cm</b></div><div class="fb"><i style="width:${pct}%;background:#d9c58a"></i></div>
    ${m('Santé', f.health)}${m('Réserves', f.reserve * 100)}${m('Stress', f.stress, true)}${f.disease ? `<div class="fd">Maladie : ${f.disease.id} (gravité ${(f.disease.sev * 100).toFixed(0)} %)</div>` : ''}`;
}

// ── Studio : un poisson grand format (?studio=espèce) pour juger la modélisation ──
const studioSp = qp.get('studio'); let studio: FishInstance | null = null as FishInstance | null;
const allStudio: FishInstance[] = [];
if (studioSp === 'all') { const ids = ['neon', 'guppy', 'rasbora', 'cory', 'angel', 'discus', 'ancistrus', 'piranha']; ids.forEach((id, i) => { const sp = speciesById(id); const fi = makeFish(sp, i * 0.13); fi.group.scale.setScalar(sp.adult * 1.7); fi.group.position.set(-66 + (i % 4) * 44, H * 0.5 + (i < 4 ? 14 : -14), 0); fi.u.uSwim.value = 0.3; fi.u.uOmega.value = 4; world.root.add(fi.group); allStudio.push(fi); }); camMode = 'libre'; controls.enabled = false; for (const o of scapeObjs) o.visible = false; }
if (studioSp && studioSp !== 'all') { const sp = speciesById(studioSp); studio = makeFish(sp, 0.3); studio.group.scale.setScalar(Math.min(28, 2.6 * 28 / Math.max(...[sp.adult]) * 0 + 24)); studio.group.position.set(0, H * 0.5, 0); studio.u.uSwim.value = 0.35; studio.u.uOmega.value = 5; world.root.add(studio.group); camMode = 'libre'; controls.enabled = false; for (const o of scapeObjs) o.visible = false; }
// ── Boucle ──
let last = performance.now(), acc = 0, T = 0, fps = 60, frames = 0, fpsAcc = 0; const info = $('info'); let slow = 0;
syncFish(); btnState(); if (studio || allStudio.length) for (const e of fishMap.values()) e.inst.group.visible = false;
function loop(now: number) {
  if (now - last < 1000 / prof.fps - 2) { requestAnimationFrame(loop); return; }
  const dt = Math.min(0.1, (now - last) / 1000); last = now; T += dt; fpsAcc += dt; frames++;
  acc += dt; if (acc > 3) acc = 3; let steps = 0;
  while (acc >= 1) { acc -= 1; simulate(g, 1, Date.now() - 1000, true); steps++; if (steps === 1) { dash.update(); panels.tick(); } }
  const env = envAt(Date.now(), true); stepMovement(g, tank, dt, env);
  if (steps || ++slow % 60 === 0) { syncItems(); syncFish(); if (studio || allStudio.length) for (const e of fishMap.values()) e.inst.group.visible = false; }
  if (clockDay) { const d0 = new Date(); const hr = d0.getHours() + d0.getMinutes() / 60; const sm = (a: number, b: number, x: number) => clamp((x - a) / (b - a), 0, 1); dayTarget = sm(6, 8.5, hr) * (1 - sm(19, 21.5, hr)); }
  else if (autoDay) { const h = (T / 60) % 1; dayTarget = clamp(0.5 + 0.9 * Math.sin(h * Math.PI * 2 - Math.PI / 2) * -1, 0, 1) ; }
  day = lerp(day, dayTarget, 1 - Math.exp(-dt * 0.9)); world.setDay(day); post.day = day; post.exposure = 0.95 + 0.25 * (1 - day) * 0 + 0.1 * day;
  world.setWaterY(waterHeight(tank)); world.update(T, dt); updateFish(dt, T); updateCamera(dt, T);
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
(window as unknown as { __snap: (n: string) => Promise<string> }).__snap = (n: string) => new Promise((res) => requestAnimationFrame(() => { post.render(scene, camera, T); const url = canvas.toDataURL('image/png'); fetch('/__snap?name=' + n, { method: 'POST', body: url }).then(() => res('ok')); }));
requestAnimationFrame((t) => { last = t; loop(t); });
setTimeout(() => { const l = document.getElementById('load'); if (l) { l.style.opacity = '0'; setTimeout(() => l.remove(), 900); } }, 600);
void U;
