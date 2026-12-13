import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { buildShowTank } from './preset';
import { simulate, topUp } from './game';
import { FEATURES } from './step';
import { markDirty, derive } from './tank';

const realRandom = Math.random, realNow = Date.now;
beforeEach(() => { FEATURES.outages = false; FEATURES.jumps = false; FEATURES.leaks = false; Date.now = () => 1_700_000_000_000; let x = 5; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; });
afterEach(() => { Math.random = realRandom; Date.now = realNow; });

/** Bac sans poisson, sans roche ni bois (aucun autre matériau actif), sol donné et âgé de `age` h ; renvoie KH et pH à intervalles réguliers (eau de remplissage = eau du robinet du jeu). */
function suivi(def: string, age: number, jours: number): { kh: number[]; ph: number[] } {
  const g = buildShowTank('fresh'); const t = g.tanks[0]; let now = Date.now(); t.fish = []; t.items = t.items.filter((i) => i.kind !== 'rock' && i.kind !== 'wood');
  t.substrate = { ...t.substrate!, def, age }; markDirty(t); const w = t.water; w.alk = 6; const kh: number[] = [], ph: number[] = [];
  for (let h = 1; h <= 24 * jours; h++) { simulate(g, 3600, now, false); now += 3600e3; g.money = 1e6; if (w.L < derive(t).cap * 0.95) topUp(g, t); if (h % 120 === 0) { kh.push(w.alk); ph.push(w.ph); } }
  return { kh, ph };
}

describe('sol nutritif (C09) : tampon acide neuf, puis épuisé, comparé à un sol inerte', () => {
  it('neuf < épuisé < inerte pour le KH ; un sol très vieux se comporte presque comme un sol inerte ; le pH ne s’effondre pas', () => {
    const inerte = suivi('quartz', 0, 20), neuf = suivi('aquasoil', 0, 20), vieux = suivi('aquasoil', 4000, 20), tresVieux = suivi('aquasoil', 30000, 20);
    const dernier = (a: number[]) => a[a.length - 1];
    expect(dernier(neuf.kh)).toBeLessThan(dernier(vieux.kh)); expect(dernier(vieux.kh)).toBeLessThan(dernier(inerte.kh));
    expect(Math.abs(dernier(tresVieux.kh) - dernier(inerte.kh))).toBeLessThan(dernier(inerte.kh) * 0.25);   // sol épuisé ≈ sol inerte
    expect(neuf.ph[1]).toBeLessThan(inerte.ph[1] - 1.5);                                                      // un sol neuf acidifie nettement
    expect(Math.min(...neuf.ph)).toBeGreaterThan(5.4);                                                        // sans chute irréaliste (volume de sol réaliste dans 800 L)
  }, 300_000);
});
