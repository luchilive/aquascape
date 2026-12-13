import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { buildShowTank, simulateWithCare } from './preset';
import { SPECIES, speciesById } from '../data/species';
import { activeTank } from './game';
import { makeFish } from './fish';
import { markDirty } from './tank';
import type { Game, Tank, Fish } from '../core/types';

// Modes de reproduction distincts (plan ChatGPT C01-C04). Les durées, nombres d'œufs et taux de survie restent des paramètres de conception.
const realRandom = Math.random;
beforeEach(() => { let x = 20261213; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; });
afterEach(() => { Math.random = realRandom; });
const DAY = 86400;
function setup(water: 'fresh' | 'salt', sp: string, keepPlants: boolean) {
  const g = buildShowTank(water); const t = activeTank(g); t.fish = []; t.clutches = [];
  if (!keepPlants) t.items = t.items.filter((i) => i.kind !== 'plant'); markDirty(t);
  const mk = (sex: 'm' | 'f') => { const f = makeFish(g, t, sp, { len: speciesById(sp).adult, ageH: 24 * 1500, at: { x: 40, y: 20, z: 0.5 } }); f.sex = sex; f.id = t.fish.length + 1; f.reserve = 1; t.fish.push(f); return f; };
  return { g, t, m: mk('m'), f: mk('f') };
}
// L'entretien automatique repeuple le bac de démonstration : on ne regarde que les pontes de l'espèce testée.
function runUntilClutch(g: Game, t: Tank, sp: string, hours: number) {
  // pas de 2 h de vie du bac : une ponte dure quelques heures et disparaît à l'éclosion, un échantillonnage journalier la manquerait
  let now = Date.now(); const mine = () => (t.clutches ?? []).find((c) => c.sp === sp);
  for (let h = 0; h < hours && !mine(); h += 2) {
    t.fish = t.fish.filter((f) => f.sp === sp);   // pas de repeuplement ni de charge parasite
    for (const f of t.fish) { f.reserve = 1; f.stress = Math.min(f.stress, 20); }   // couple bien nourri : on teste le mode de ponte, pas la ration de l'entretien automatique
    for (const i of t.items) if (i.kind === 'plant') { i.bio = 1; markDirty(t); }   // l'entretien automatique taille les plantes : on les garde fournies
    simulateWithCare(g, 2 * 3600, now, true); now += 2 * 3600 * 1000;
  }
  return mine();
}

describe('modes de reproduction', () => {
  it('données : chaque mode a ses champs', () => {
    const rep = (id: string) => speciesById(id).repro;
    expect(rep('rasbora')).toMatchObject({ type: 'egg-adhesive', site: 'leaf' }); expect(rep('rasbora').guard).toBeFalsy();
    expect(rep('pseudo')).toMatchObject({ type: 'egg-pair', guardSex: 'm', site: 'cave' });
    expect(rep('labidochromis')).toMatchObject({ type: 'mouth', carrier: 'f' });
    expect(rep('kauderni')).toMatchObject({ type: 'mouth', carrier: 'm' });
    expect(rep('neocaridina').type).toBe('egg-carry');
    for (const s of SPECIES) if (s.repro.type === 'egg-carry') { expect(s.repro.gestDays, s.id).toBeGreaterThan(0); expect(s.repro.brood, s.id).toBeTruthy(); }
  });
  it('rasbora : la ponte est collée sous les feuilles, sans garde, et exige des plantes', () => {
    // le pH du bac de démonstration oscille autour de 7,5 (limite haute de la fiche) : on élargit la plage le temps du test pour isoler le mode de ponte
    const sp = speciesById('rasbora'), ph0 = sp.ph; sp.ph = [5.5, 8.2];
    let a: ReturnType<typeof setup>, c: ReturnType<typeof runUntilClutch>, b: ReturnType<typeof setup>;
    try { a = setup('fresh', 'rasbora', true); c = runUntilClutch(a.g, a.t, 'rasbora', 24 * 120); b = setup('fresh', 'rasbora', false); expect(runUntilClutch(b.g, b.t, 'rasbora', 24 * 60)).toBeUndefined(); } finally { sp.ph = ph0; }
    expect(c, 'une ponte attendue avec plantes').toBeTruthy(); expect(c!.site).toBe('leaf'); expect(c!.guard).toBe(false); expect(c!.carried).toBeFalsy();
  }, 60_000);
  it('pseudochromis : le mâle garde une masse d\'œufs dans un abri (pas d\'incubation buccale)', () => {
    // le bac de mer de démonstration est à pH ≈ 8,06, juste sous la plage de la fiche (8,1–8,4) et à 24,7 °C : on élargit pH et température le temps du test pour isoler le mode de ponte
    const sp = speciesById('pseudo'); const ph0 = sp.ph, T0 = sp.temp; sp.ph = [7.8, 8.6]; sp.temp = [22, 26, 30];
    let a: ReturnType<typeof setup>, c: ReturnType<typeof runUntilClutch>;
    try { a = setup('salt', 'pseudo', true); c = runUntilClutch(a.g, a.t, 'pseudo', 24 * 120); } finally { sp.ph = ph0; sp.temp = T0; }
    expect(c, 'une ponte attendue').toBeTruthy(); expect(c!.carried).toBeFalsy(); expect(c!.guard).toBe(true); expect(c!.site).toBe('cave'); expect(c!.by).toBe(a.m.id);
  }, 120_000);
  it('incubation buccale : les œufs suivent le porteur, ne sont pas mangés, éclosent ; sans porteur ils sont perdus', () => {
    const { g, t, f } = setup('fresh', 'labidochromis', true); const pred = makeFish(g, t, 'oscar', { len: 25, ageH: 24 * 800, at: { x: 40, y: 20, z: 0.5 } }); pred.id = 99; t.fish.push(pred);
    const mine = () => (t.clutches ?? []).find((x) => x.carried && x.sp === 'labidochromis');
    t.clutches = [{ id: 1, sp: 'labidochromis', x: 5, y: 5, z: 0.1, n: 30, t: 96, t0: 96, by: f.id, guard: false, carried: true }];
    f.x = 70; f.y = 30; f.z = 0.8; let now = Date.now();
    simulateWithCare(g, 120, now, true); now += 120_000; const c = mine()!;   // ≈ 2 h de vie du bac
    expect(c).toBeTruthy(); expect(c.n).toBe(30);   // pas de prédation sur des œufs en bouche
    expect(Math.abs(c.x - f.x) < 15 && Math.abs(c.z - f.z) < 0.3).toBe(true);   // la ponte suit le porteur
    // éclosion : des jeunes apparaissent, la ponte disparaît
    const before = t.fish.filter((q) => q.sp === 'labidochromis').length;
    for (let k = 0; k < 40 && mine(); k++) { simulateWithCare(g, 300, now, true); now += 300_000; }
    expect(mine()).toBeUndefined(); expect(t.fish.filter((q) => q.sp === 'labidochromis').length).toBeGreaterThan(before);
  }, 60_000);
  it('incubation buccale : porteur mort, œufs perdus', () => {
    const { g, t, f } = setup('fresh', 'labidochromis', true);
    t.clutches = [{ id: 1, sp: 'labidochromis', x: 5, y: 5, z: 0.1, n: 30, t: 96, t0: 96, by: f.id, guard: false, carried: true }];
    f.health = 0; f.state = 'dead' as Fish['state'];
    simulateWithCare(g, 60, Date.now(), true);
    expect((t.clutches ?? []).filter((x) => x.carried && x.sp === 'labidochromis').length).toBe(0);
  }, 60_000);
  it('crevette cerise : des femelles portent des œufs puis des jeunes naissent', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g);
    for (let k = 0; k < 6; k++) { const f = makeFish(g, t, 'neocaridina', { len: 3, ageH: 24 * 400, at: { x: 40 + k, y: 10, z: 0.5 } }); f.sex = k < 4 ? 'f' : 'm'; f.id = 500 + k; t.fish.push(f); }
    const n0 = t.fish.filter((f) => f.sp === 'neocaridina').length;
    expect(n0).toBeGreaterThan(0);
    let now = Date.now(); let berried = 0;
    for (let k = 0; k < 150; k++) { simulateWithCare(g, 4 * 3600, now, true); now += 4 * 3600 * 1000; berried = Math.max(berried, t.fish.filter((f) => f.sp === 'neocaridina' && f.preg).length); }
    expect(berried).toBeGreaterThan(0);
    expect(t.fish.filter((f) => f.sp === 'neocaridina').length).toBeGreaterThan(n0);
  }, 120_000);
});
