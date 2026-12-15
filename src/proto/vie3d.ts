// La vie du bac qui se voit (campagne 3, modèles de Codex) : pontes, nids de bulles, œufs de crevette sous l'abdomen, touffes d'algues.
// Tout est dessiné à partir de l'état déjà simulé (`tank.clutches`, `Fish.preg`, `TankBio.algaeG`) ; rien ici ne modifie la simulation.
import * as THREE from 'three';
import type { Clutch, Fish, Tank } from '../core/types';
import { speciesById } from '../data/species';
import { hardById } from '../data/materials';
import { floorAt, waterHeight } from '../sim/tank';
import { loadModel, getModel, stagedModel, firstMesh, eggStage } from './modeles';
import { fryFamily } from './stades';
import { grimeLevels } from './salissures3d';

const rnd = (seed: number) => { const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Quel rendu pour une ponte : œufs semés, ponte compacte (abri), œufs collés sous une feuille, ou nid de bulles (anabantidés). */
export type ClutchLook = { kind: 'scatter' | 'cave' | 'leaf' | 'nest'; model: string; count: number };
export function clutchLook(c: Pick<Clutch, 'sp' | 'n' | 'site' | 'carried'>): ClutchLook | null {
  if (c.carried) return null;   // œufs incubés en bouche : invisibles (ils sont dans la bouche du porteur)
  if (fryFamily(c.sp) === 'anabantoid') return { kind: 'nest', model: c.n < 120 ? 'bubble_nest_s' : c.n < 400 ? 'bubble_nest_m' : 'bubble_nest_l', count: 1 };
  if (c.site === 'leaf') return { kind: 'leaf', model: 'egg_adhesive_leaf', count: Math.min(12, Math.max(1, Math.ceil(c.n / 5))) };   // une grappe de 5 œufs par modèle (manifeste)
  if (c.site === 'cave') return { kind: 'cave', model: c.n < 40 ? 'egg_clutch_cave_s' : c.n < 120 ? 'egg_clutch_cave_m' : 'egg_clutch_cave_l', count: Math.min(4, Math.max(1, Math.ceil(c.n / 60))) };
  return { kind: 'scatter', model: 'egg_clear', count: Math.min(40, Math.max(1, c.n)) };
}

export function makeVie3D(root: THREE.Object3D, L: number, Dp: number, getTank: () => Tank, getFish: () => Map<number, { inst: { group: THREE.Group }; f: Fish }>) {
  for (const id of ['egg_clear', 'egg_adhesive_leaf', 'egg_clutch_cave_s', 'egg_clutch_cave_m', 'egg_clutch_cave_l', 'bubble_nest_s', 'bubble_nest_m', 'bubble_nest_l', 'egg_capsules_nerite', 'quarantine_tank_kit', 'berry_eggs', 'algae_hair_tuft', 'algae_bba_tuft', 'algae_staghorn_tuft', 'algae_valonia', 'feces_strand', 'plant_debris_cards', 'shell_empty_round', 'shell_empty_conical', 'skeleton_fish_tetra_like', 'skeleton_fish_cichlid_like', 'skeleton_fish_elongate']) loadModel(id);
  const grp = new THREE.Group(); grp.name = 'vie3d'; root.add(grp);
  const sets = new Map<number, { g: THREE.Group; stage: number; look: string }>();

  function buildClutch(t: Tank, c: Clutch, look: ClutchLook, stage: number): THREE.Group | null {
    const g = new THREE.Group(); const wx = c.x - L / 2, wz = -Dp / 2 + c.z * Dp; const wh = waterHeight(t);
    const isNest = look.kind === 'nest';
    if (isNest) { const nest = getModel(look.model) ? getModel(look.model)!.clone(true) : null; if (!nest) return null; nest.position.set(wx, wh - 0.1, wz); g.add(nest); }
    const eggId = isNest ? 'egg_clear' : look.model; const n = isNest ? Math.min(30, c.n) : look.count;
    for (let i = 0; i < n; i++) {
      const o = stagedModel(eggId, stage); if (!o) return null; const r1 = rnd(c.id * 13 + i), r2 = rnd(c.id * 29 + i * 3), r3 = rnd(c.id * 7 + i * 5);
      if (isNest) { o.position.set(wx + (r1 - 0.5) * 3, wh - 0.6 - r3 * 0.4, wz + (r2 - 0.5) * 3); }
      else if (look.kind === 'scatter') { const z = THREE.MathUtils.clamp(c.z + (r2 - 0.5) * 0.25, 0, 1); o.position.set(wx + (r1 - 0.5) * 18, floorAt(t, z) + 0.15, -Dp / 2 + z * Dp); o.rotation.x = -Math.PI / 2; }
      else if (look.kind === 'leaf') { o.position.set(wx + (r1 - 0.5) * 5, c.y + 2 + r3 * 2, wz + (r2 - 0.5) * 5); o.rotation.x = Math.PI / 2; }   // face inférieure d'une feuille : la normale +Z du modèle pointe vers le bas
      else { o.position.set(wx + (r1 - 0.5) * 8, floorAt(t, c.z) + 0.1, wz + (r2 - 0.5) * 8); o.rotation.x = -Math.PI / 2; o.rotation.z = r3 * Math.PI * 2; }
      g.add(o);
    }
    return g;
  }
  function syncClutches(t: Tank) {
    const live = new Set<number>();
    for (const c of t.clutches ?? []) {
      const look = clutchLook(c); if (!look) continue; live.add(c.id);
      const stage = eggStage(c.t, c.t0 ?? c.t); let e = sets.get(c.id);
      if (e && (e.stage !== stage || e.look !== look.model)) { grp.remove(e.g); sets.delete(c.id); e = undefined; }
      if (!e) { const g = buildClutch(t, c, look, stage); if (g) { grp.add(g); sets.set(c.id, { g, stage, look: look.model }); } }
    }
    for (const [id, e] of sets) if (!live.has(id)) { grp.remove(e.g); sets.delete(id); }
  }

  // — crevettes grainées : les œufs se montrent sous l'abdomen d'une femelle qui porte (Fish.preg, mode egg-carry) ; ancre locale approchée (le modèle adulte n'a pas encore d'ancre `pleopod_anchor`)
  const berried = new Map<number, THREE.Object3D>(); let berryStage = new Map<number, number>();
  function syncBerries(t: Tank) {
    const fm = getFish(); const keep = new Set<number>();
    for (const f of t.fish) {
      const s = speciesById(f.sp); if (s.repro.type !== 'egg-carry' || !f.preg || f.state === 'dead') continue;
      const e = fm.get(f.id); if (!e) continue; keep.add(f.id);
      const total = (s.repro.gestDays ?? 21) * 24; const stage = eggStage(f.preg.t, Math.max(total, f.preg.t));
      let b = berried.get(f.id);
      if (b && (berryStage.get(f.id) !== stage || b.parent !== e.inst.group)) { b.parent?.remove(b); berried.delete(f.id); b = undefined; }
      if (!b) { const o = stagedModel('berry_eggs', stage); if (!o) continue; o.name = 'berry'; o.scale.setScalar(0.4 / s.adult * 1.6); o.position.set(-0.14, 0.2, 0); e.inst.group.add(o); berried.set(f.id, o); berryStage.set(f.id, stage); }
    }
    for (const [id, o] of berried) if (!keep.has(id)) { o.parent?.remove(o); berried.delete(id); berryStage.delete(id); }
  }

  // — algues : touffes instanciées, leur nombre suit `TankBio.algaeG` (positions fixes pour qu'elles s'ajoutent sans sauter). Aspect seulement : la simulation ne distingue pas les espèces d'algues.
  const TYPES = ['algae_hair_tuft', 'algae_bba_tuft', 'algae_staghorn_tuft', 'algae_valonia'] as const; const MAXA = 260;
  const inst: (THREE.InstancedMesh | null)[] = [null, null, null, null]; const placed: { type: number; x: number; y: number; z: number; s: number; r: number }[] = []; let algaeSig = '';
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler();
  function ensureAlgae() {
    for (let k = 0; k < 4; k++) if (!inst[k]) { const m = firstMesh(TYPES[k]); if (!m) continue; const im = new THREE.InstancedMesh(m.geometry, m.material, MAXA); im.count = 0; im.frustumCulled = false; im.renderOrder = 3; grp.add(im); inst[k] = im; }
  }
  function layout(t: Tank) {
    placed.length = 0; const items = t.items.filter((i) => i.kind === 'rock' || i.kind === 'wood');
    for (let i = 0; i < MAXA; i++) {
      const r = (n: number) => rnd(i * 17 + n); const onItem = items.length > 0 && r(1) < 0.55; const type = t.waterType === 'salt' ? (r(2) < 0.4 ? 3 : r(2) < 0.75 ? 0 : 1) : r(2) < 0.6 ? 0 : r(2) < 0.85 ? 2 : 1;   // eau de mer : l'algue bulle remplace la corne de cerf (aspect seulement)
      let x: number, y: number, z: number;
      if (onItem) { const it = items[Math.floor(r(3) * items.length)]; const d = hardById(it.def); const sz = d?.sizes[Math.min(it.size, d.sizes.length - 1)]; x = it.x + (r(4) - 0.5) * (sz?.w ?? 20) * 0.8; z = THREE.MathUtils.clamp(it.z + (r(5) - 0.5) * (sz?.d ?? 12) / Dp, 0, 1); y = it.y + r(6) * (sz?.h ?? 12) * 0.7; }
      else { x = r(4) * L; z = r(5); y = floorAt(t, z); }
      placed.push({ type, x: x - L / 2, y, z: -Dp / 2 + z * Dp, s: 0.6 + r(7) * 0.9, r: r(8) * Math.PI * 2 });
    }
  }
  function syncAlgae(t: Tank) {
    ensureAlgae(); const a = THREE.MathUtils.clamp(t.bio.algaeG, 0, 1); const area = L * Dp;
    const n = a < 0.1 ? 0 : Math.round(Math.min(MAXA, a * Math.min(MAXA, area / 22)));
    const sig = `${n}|${t.items.length}|${t.filled}|${t.waterType}`; if (sig === algaeSig) return; algaeSig = sig; layout(t);
    const cnt = [0, 0, 0, 0];
    for (let i = 0; i < n && t.filled; i++) { const p = placed[i]; const im = inst[p.type]; if (!im) continue; const k = cnt[p.type]++; const sc = p.s * (0.5 + a * 0.6);
      M.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(E.set(0, p.r, 0)), S.set(sc, sc, sc)); im.setMatrixAt(k, M); }
    inst.forEach((im, k) => { if (im) { im.count = cnt[k]; im.instanceMatrix.needsUpdate = true; } });
  }

  // — déchets : brins de fèces et fragments de plante morte posés sur le fond, en nombre proportionnel au niveau de matière organique (même formule que la salissure du sol).
  const DET = [{ id: 'feces_strand', max: 40, s: 4 }, { id: 'plant_debris_cards', max: 18, s: 1 }] as const;
  const detI: (THREE.InstancedMesh | null)[] = [null, null]; let detSig = '';
  const UP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);   // les modèles organiques ont leur +Z en haut
  function syncDetritus(t: Tank) {
    const mulm = t.filled ? grimeLevels(t, L, Dp).mulm : 0;
    DET.forEach((d, k) => {
      if (!detI[k]) { const m = firstMesh(d.id); if (!m) return; const im = new THREE.InstancedMesh(m.geometry, m.material, d.max); im.count = 0; im.frustumCulled = false; grp.add(im); detI[k] = im; }
    });
    const sig = `${Math.round(mulm * 40)}|${t.filled}|${t.substrate ?? ''}|${detI.map((x) => (x ? 1 : 0)).join('')}`; if (sig === detSig) return; detSig = sig;
    DET.forEach((d, k) => { const im = detI[k]; if (!im) return; const n = Math.round(Math.min(d.max, mulm * d.max)); im.count = n;
      for (let i = 0; i < n; i++) { const r = (q: number) => rnd(i * 29 + k * 101 + q); const z = r(1); const yaw = r(2) * Math.PI * 2; const sc = d.s * (0.7 + r(3) * 0.6);
        M.compose(P.set((r(4) - 0.5) * L * 0.96, floorAt(t, z) + 0.5, -Dp / 2 + z * Dp), Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw).multiply(UP), S.set(sc, sc, sc)); im.setMatrixAt(i, M); }
      im.instanceMatrix.needsUpdate = true; });
  }
  // — capsules d'œufs de néritine : les néritines adultes pondent sur le décor, mais leurs œufs n’éclosent pas en eau douce (ponte non simulée : décor seulement ; 4 capsules par adulte, plafond 30 = PARAMÈTRE DE CONCEPTION)
  let capI: THREE.InstancedMesh | null = null; let capSig = '';
  function syncCapsules(t: Tank) {
    const nAd = t.fish.filter((f) => f.sp === 'neritina' && f.state !== 'dead' && f.len >= f.lenMax * 0.8).length;
    const hard = t.items.filter((it) => it.kind === 'rock' || it.kind === 'wood');
    const n = t.filled && hard.length ? Math.min(30, nAd * 4) : 0;
    if (!capI) { const m = firstMesh('egg_capsules_nerite'); if (!m) return; capI = new THREE.InstancedMesh(m.geometry, m.material, 30); capI.count = 0; capI.frustumCulled = false; grp.add(capI); }
    const sig = `${n}|${hard.map((h) => h.uid).join(',')}`; if (sig === capSig) return; capSig = sig; capI.count = n;
    for (let i = 0; i < n; i++) { const r = (q: number) => rnd(i * 53 + q + 700); const it = hard[Math.floor(r(1) * hard.length) % hard.length]; const z = THREE.MathUtils.clamp(it.z + (r(2) - 0.5) * 0.14, 0, 1); const sc = 2.2 * (0.8 + r(3) * 0.5);
      M.compose(P.set(it.x - L / 2 + (r(4) - 0.5) * 12, floorAt(t, z) + 0.2, -Dp / 2 + z * Dp), Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r(5) * 6.28).multiply(UP), S.set(sc, sc, sc)); capI.setMatrixAt(i, M); }
    capI.instanceMatrix.needsUpdate = true;
  }
  // — kit de quarantaine (Codex, groupe 14) : tapis et cache posés au fond d'un bac de quarantaine ; le fond peint et le couvercle du kit ne sont pas affichés (le bac a les siens). Décor seulement.
  let qk: THREE.Object3D | null = null;
  function syncQuarantine(t: Tank) {
    if (!(t.quarantine && t.filled)) { if (qk) { grp.remove(qk); qk = null; } return; }
    if (qk) return; const m = getModel('quarantine_tank_kit'); if (!m) return;
    qk = m.clone(true); qk.traverse((o) => { if (o.name.startsWith('backdrop') || o.name.startsWith('cover')) o.visible = false; });
    qk.position.set(-L / 2 + 1, floorAt(t, 0.1) + 0.05, -Dp / 2 + 1); grp.add(qk);
  }
  // — restes : un poisson mort depuis REMAINS_H heures de jeu montre son squelette, un gastéropode sa coquille vide (REMAINS_H = PARAMÈTRE DE CONCEPTION, le moteur retire le corps vers 40 h).
  const REMAINS_H = 24; const SHELL: Record<string, string> = { neritina: 'shell_empty_round', trochus: 'shell_empty_conical', melanoides: 'shell_empty_conical', nassarius: 'shell_empty_conical' };
  const SIZE: Record<string, number> = { skeleton_fish_tetra_like: 8, skeleton_fish_cichlid_like: 8, skeleton_fish_elongate: 8, shell_empty_round: 2, shell_empty_conical: 3 };
  const remains = new Map<number, THREE.Object3D>();
  const skeletonFor = (sp: string) => { const fam = fryFamily(sp); return fam === 'characin' || fam === 'cyprinid' ? 'skeleton_fish_tetra_like' : fam === 'catfish' || fam === 'goby_blenny' ? 'skeleton_fish_elongate' : 'skeleton_fish_cichlid_like'; };
  function syncRemains(t: Tank) {
    const fm = getFish(); const seen = new Set<number>();
    for (const f of t.fish) {
      const dh = f.deadH ?? 0; if (f.state !== 'dead' || dh < REMAINS_H || dh >= 999) continue;
      const e = fm.get(f.id); if (!e) continue; const sp = speciesById(f.sp); const id = SHELL[f.sp] ?? (sp.invert ? null : skeletonFor(f.sp)); if (!id) continue;
      seen.add(f.id); e.inst.group.visible = false;
      if (!remains.has(f.id)) {
        const src = getModel(id); if (!src) continue; const o = src.clone(true); const sc = Math.max(0.3, f.len / (SIZE[id] ?? 8)); o.scale.setScalar(sc);
        const yaw = e.inst.group.rotation.y; const isShell = id.startsWith('shell');
        o.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw).multiply(UP);
        o.position.set(f.x - L / 2, floorAt(t, f.z) + 0.5, -Dp / 2 + f.z * Dp); grp.add(o); remains.set(f.id, o);
      }
    }
    for (const [id, o] of remains) if (!seen.has(id)) { grp.remove(o); remains.delete(id); }
  }

  let acc = 0;
  return { update(dt: number) {
    acc += dt; if (acc < 0.5) return; acc = 0; const t = getTank();
    if (!t.filled) { for (const e of sets.values()) grp.remove(e.g); sets.clear(); syncAlgae(t); syncDetritus(t); syncCapsules(t); syncQuarantine(t); return; }
    syncClutches(t); syncBerries(t); syncAlgae(t); syncDetritus(t); syncCapsules(t); syncQuarantine(t); syncRemains(t);
  } };
}
