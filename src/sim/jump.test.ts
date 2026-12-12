import { describe, it, expect } from 'vitest';
import { buildShowTank } from './preset';
import { activeTank, addEquipment, simulate } from './game';
import { rollJumps, hasLid, JUMP_PER_BIO_HOUR, LID_RESIDUAL, jumpStressFactor } from './fish';
import { speciesById } from '../data/species';

describe('poissons sauteurs et couvercle (paramètres de conception)', () => {
  it('seules les espèces à propension > 0 sautent, un poisson mort ne saute pas', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g);
    const out = rollJumps(t, 1e9, () => 0);   // tirage toujours « oui », durée énorme
    expect(out.length).toBeGreaterThan(0);
    for (const f of out) { expect(speciesById(f.sp).jump ?? 0).toBeGreaterThan(0); expect(f.state).toBe('dead'); expect(f.cause).toMatch(/sauté/); }
    expect(t.fish.filter((f) => f.state !== 'dead').every((f) => (speciesById(f.sp).jump ?? 0) <= 0)).toBe(true);
    expect(rollJumps(t, 1e9, () => 0).length).toBe(0);
  });
  it('le couvercle divise le risque par 1/LID_RESIDUAL (même tirage)', () => {
    const count = (withLid: boolean) => {
      const g = buildShowTank('fresh'); const t = activeTank(g); t.items = t.items.filter((i) => !(i.kind === 'equip' && i.def === 'lid_glass')); if (withLid) addEquipment(g, t, 'lid_glass');
      expect(hasLid(t)).toBe(withLid);
      let x = 12345; const rnd = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; let n = 0;
      for (let k = 0; k < 4000; k++) { const J = rollJumps(t, 24 * 30, rnd); n += J.length; for (const f of J) { f.state = 'cruise'; f.health = 1; } }   // les sauteurs « reviennent » pour un nouveau tirage
      return n;
    };
    const sans = count(false), avec = count(true);
    expect(sans).toBeGreaterThan(50); expect(avec).toBeLessThan(sans * 0.15);
  });
  it('le stress augmente le risque, constantes lisibles', () => {
    expect(jumpStressFactor(0)).toBe(1); expect(jumpStressFactor(50)).toBe(3); expect(jumpStressFactor(100)).toBe(5); expect(jumpStressFactor(900)).toBe(5);
    expect(JUMP_PER_BIO_HOUR * 24 * 365).toBeCloseTo(1, 6); expect(LID_RESIDUAL).toBeLessThan(0.2);
  });
  it('dans la simulation : un saut est consigné au journal et retire le poisson', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g); t.items = t.items.filter((i) => !(i.kind === 'equip' && i.def === 'lid_glass')); const n0 = t.fish.length;
    const real = Math.random; Math.random = () => 0.0000001;   // tout événement aléatoire se produit : on ne regarde que les sauts
    try { simulate(g, 3600, Date.now(), true); } finally { Math.random = real; }
    expect(g.log.some((e) => /sauté hors du bac/.test(e.msg))).toBe(true);
    expect(t.fish.length).toBeLessThan(n0);
  });
});
