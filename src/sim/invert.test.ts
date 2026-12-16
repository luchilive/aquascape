import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { buildShowTank, simulateWithCare } from './preset';
import { buyFish, dose, simulate } from './game';
import { FEATURES } from './step';
import { SPECIES } from '../data/species';
import { EQUIPMENT } from '../data/equipment';

const realRandom = Math.random; const realNow = Date.now;
beforeEach(() => { Date.now = () => 1_700_000_000_000; FEATURES.outages = false; FEATURES.jumps = false; FEATURES.leaks = false; let x = 4242; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; });
afterEach(() => { Math.random = realRandom; Date.now = realNow; });
const DAY = 86400;

describe('invertébrés', () => {
  it('12 invertébrés d’origine jouables, aucun ne nage en banc ni n’est prédateur', () => {
    const inv = SPECIES.filter((s) => s.invert && !s.id.startsWith('cat_'));
    expect(inv.map((s) => s.id).sort()).toEqual(['alpheus', 'caridina', 'entacmaea', 'lysmata', 'melanoides', 'mespilia', 'nassarius', 'neocaridina', 'neritina', 'paguristes', 'tridacna', 'trochus']);
    for (const s of inv) { expect(s.predator).toBe(false); expect(s.school).toBe(1); }
  });
  it('les crevettes cerises se reproduisent, restent bornées à 60 et ne contractent jamais l’ich', () => {
    const g = buildShowTank('fresh'); const t = g.tanks[0]; g.money = 1e6;
    expect(buyFish(g, t, 'neocaridina', 8, true).ok).toBe(true);
    let now = Date.now(), max = 0, sick = 0;
    for (let d = 0; d < 30; d += 3) {
      simulateWithCare(g, 3 * DAY, now, true); now += 3 * DAY * 1000;
      const sh = t.fish.filter((f) => f.sp === 'neocaridina' && f.state !== 'dead');
      max = Math.max(max, sh.length); sick += sh.filter((f) => f.disease).length;
    }
    expect(max).toBeGreaterThan(8); expect(max).toBeLessThanOrEqual(60); expect(sick).toBe(0);
  }, 60_000);
  it('un traitement médicamenteux tue les crevettes', () => {
    const g = buildShowTank('fresh'); const t = g.tanks[0]; g.money = 1e6; g.inv.med_ich = 5;
    buyFish(g, t, 'neocaridina', 6, true);
    dose(g, t, 'med_ich', 2);
    let now = Date.now(), killed = 0;
    for (let d = 0; d < 2; d++) { const r = simulateWithCare(g, DAY, now, true); now += DAY * 1000; killed += r.events.filter((e) => e.msg.includes('Crevette cerise') && e.msg.includes('traitement')).length; }
    expect(killed).toBeGreaterThan(0);
  }, 30_000);
});

describe('bernard-l’ermite (moteur)', () => {
  const mkReef = () => { const g = buildShowTank('salt'); const t = g.tanks[0]; g.money = 1e6; t.fish = []; return { g, t }; };
  it('espèce d’eau de mer, vendue au catalogue, sans reproduction, sensible aux médicaments comme les autres invertébrés', () => {
    const s = SPECIES.find((x) => x.id === 'paguristes')!; expect(s.water).toBe('salt'); expect(s.invert).toBe(true); expect(s.shellSeeker).toBe(true); expect(s.repro.implemented).toBe(false);
    const { g, t } = mkReef(); expect(buyFish(g, t, 'paguristes', 2, true).ok).toBe(true);
    expect(buyFish(buildShowTank('fresh'), buildShowTank('fresh').tanks[0], 'paguristes', 1, true).ok).toBe(false);
  });
  it('sans coquille de rechange, il finit par tuer une néritine ; avec assez de coquilles vides, jamais', () => {
    const sp = SPECIES.find((x) => x.id === 'lysmata')!; const was = sp.shelled; sp.shelled = true;   // gastéropode fictif : crevette marine marquée « à coquille » pour ce test
    try {
      const trial = (shells: number) => { const g = buildShowTank('salt'); const t = g.tanks[0]; g.money = 1e6; t.fish = []; t.shells = shells; buyFish(g, t, 'paguristes', 3, true); buyFish(g, t, 'lysmata', 4, true);
        let now = Date.now(); for (let d = 0; d < 10; d += 2) { simulateWithCare(g, 2 * DAY, now, true); now += 2 * DAY * 1000; }
        return t.fish.filter((f) => f.sp === 'lysmata' && f.state !== 'dead').length; };
      const without = trial(0), withShells = trial(3); expect(without).toBeLessThan(4); expect(withShells).toBe(4);
    } finally { sp.shelled = was; }
  }, 120_000);
});

describe('colonie de crevettes : âges mélangés', () => {
  it('la colonie ne s’éteint pas par vagues : sur 40 jours d’essai (≈ 6,6 ans biologiques), jamais plus d’un quart des crevettes affaiblies (< 60 % de santé) en même temps', () => {
    let a = (1 * 2654435761) >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let tt = a; tt = Math.imul(tt ^ (tt >>> 15), tt | 1); tt ^= tt + Math.imul(tt ^ (tt >>> 7), tt | 61); return ((tt ^ (tt >>> 14)) >>> 0) / 4294967296; };
    const g = buildShowTank('fresh'); const t = g.tanks[0]; g.money = 1e6; t.fish = []; buyFish(g, t, 'neocaridina', 4, true);
    const sx = t.fish.map((f) => f.sex).join(''); expect(sx).toMatch(/m/); expect(sx).toMatch(/f/);   // graine fixée : les deux sexes sont présents
    let now = Date.now(), worst = 0, minN = 999;
    for (let d = 0; d < 40; d++) { simulateWithCare(g, DAY, now, true); now += DAY * 1000; const sh = t.fish.filter((f) => f.sp === 'neocaridina' && f.state !== 'dead'); if (d > 6) { worst = Math.max(worst, sh.filter((f) => f.health < 60).length / Math.max(1, sh.length)); minN = Math.min(minN, sh.length); } }
    expect(minN).toBeGreaterThan(40); expect(worst).toBeLessThan(0.25);
  }, 120_000);
});

describe('bénitier et anémone (lot 6 de Codex)', () => {
  const mk = () => { const g = buildShowTank('salt'); const t = g.tanks[0]; g.money = 1e6; t.fish = []; return { g, t }; };
  const run = (g: ReturnType<typeof mk>['g'], days: number) => { let now = Date.now(); for (let h = 0; h < days * 4; h++) { simulate(g, 6 * 3600, now, false); now += 6 * 3600 * 1000; const w = g.tanks[0].water; w.sal = 35; w.temp = 26; } };   // salinité et température tenues par le test (sans soin, évaporation et panne de chauffage les dérégleraient)
  it('restent en place et vivent tant que l’éclairage est suffisant ; manquent de lumière sinon', () => {
    const a = mk(); expect(buyFish(a.g, a.t, 'tridacna', 1, true).ok).toBe(true); expect(buyFish(a.g, a.t, 'entacmaea', 1, true).ok).toBe(true);
    const x0 = a.t.fish.map((f) => f.x); run(a.g, 6);
    expect(a.t.fish.map((f) => f.x)).toEqual(x0); expect(a.t.fish.every((f) => f.state !== 'dead')).toBe(true);
    const stressLit = Math.max(...a.t.fish.map((f) => f.stress));
    const b = mk(); for (const it of b.t.items) if (it.kind === 'equip' && EQUIPMENT.find((e) => e.id === it.def)?.kind === 'light') it.eq!.on = false;   // éclairage éteint
    buyFish(b.g, b.t, 'tridacna', 1, true); run(b.g, 6);
    expect(b.t.fish[0].stress).toBeGreaterThan(stressLit);
  }, 120_000);
});
