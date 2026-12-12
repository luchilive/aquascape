import { describe, it, expect } from 'vitest';
import { observe } from './symptoms';
import { VELVET_SHARE, VELVET_SPEED, VELVET_HURT_AT } from './fish';
import { buildShowTank } from './preset';
import { activeTank, simulate } from './game';
import { FEATURES } from './step';
import type { Fish } from '../core/types';

describe('velours : maladie distincte des points blancs (paramètres de conception)', () => {
  it('les signes ne révèlent ni l’identifiant ni la gravité chiffrée, et diffèrent des points blancs', () => {
    const mk = (id: string, sev: number) => ({ disease: { id, sev } } as unknown as Fish);
    for (const sev of [0.1, 0.4, 0.8]) {
      const o = observe(mk('velvet', sev))!; const txt = JSON.stringify(o);
      expect(txt).not.toMatch(/velvet|oodinium/i); expect(o.signs.length).toBeGreaterThan(0);
      expect(o.signs.join()).not.toBe(observe(mk('ich', sev))!.signs.join());
    }
  });
  it('dans la simulation : des infections de velours apparaissent parmi les infections externes, en proportion proche du réglage', () => {
    FEATURES.outages = false; FEATURES.jumps = false; FEATURES.leaks = false;
    let x = 4242; const real = Math.random; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296;
    let velvet = 0, other = 0;
    try {
      for (let k = 0; k < 14; k++) {
        const g = buildShowTank('fresh'); const t = activeTank(g); t.bio.pathogens = 0.6; for (const f of t.fish) { f.carrier = true; f.stress = 60; }
        simulate(g, 6 * 3600, Date.now(), true);
        for (const f of t.fish) if (f.disease && (f.disease.id === 'velvet')) velvet++; else if (f.disease && f.disease.id === 'ich') other++;
      }
    } finally { Math.random = real; }
    const share = velvet / Math.max(1, velvet + other);
    expect(velvet + other).toBeGreaterThan(30);
    expect(share).toBeGreaterThan(VELVET_SHARE - 0.15); expect(share).toBeLessThan(VELVET_SHARE + 0.15);
    expect(VELVET_SPEED).toBeGreaterThan(1); expect(VELVET_HURT_AT).toBeLessThan(0.4);
  });
});
