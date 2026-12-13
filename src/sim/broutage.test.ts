import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { buildShowTank } from './preset';
import { simulate } from './game';
import { FEATURES } from './step';
import { GRAZE_FEED, MAINT } from './fish';

const realRandom = Math.random, realNow = Date.now;
beforeEach(() => { FEATURES.outages = false; FEATURES.jumps = false; FEATURES.leaks = false; Date.now = () => 1_700_000_000_000; let x = 31; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; });
afterEach(() => { Math.random = realRandom; Date.now = realNow; });

/** Même bac, même graine, deux brouteurs sans nourriture distribuée : contenu digestif cumulé après `h` heures, selon la couverture d'algues de départ. */
function intestinApres(algues: number, sp: string, h: number): number {
  let x = 31; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296;
  const g = buildShowTank('fresh'); const t = g.tanks[0]; let now = Date.now();
  t.fish = t.fish.filter((f) => f.sp === sp).slice(0, 2); for (const it of t.items) if (it.eq && it.def === 'feeder') it.eq.stock = 0;
  for (const f of t.fish) f.gut = 0;
  t.bio.algaeG = algues; let somme = 0;
  for (let k = 0; k < h; k++) { simulate(g, 3600, now, false); now += 3600e3; somme += t.fish.reduce((m, f) => m + f.gut, 0); }
  return somme;
}

describe('brouteurs (C16) : ils se nourrissent aussi de ce qu’ils broutent, sans résistance supplémentaire', () => {
  it('le broutage vaut une fraction de l’entretien, jamais plus', () => { expect(GRAZE_FEED).toBeGreaterThan(0); expect(GRAZE_FEED).toBeLessThan(MAINT * 0.5); });
  it('sans nourriture distribuée, l’ancistrus ingère plus avec des algues qu’avec un bac propre (et le biofilm de base compte un peu)', () => {
    const propre = intestinApres(0, 'ancistrus', 4), algues = intestinApres(0.3, 'ancistrus', 4);
    expect(algues).toBeGreaterThan(propre); expect(propre).toBeGreaterThan(0);
  });
  it('un non-brouteur (néon) n’en profite pas', () => { expect(intestinApres(0.3, 'neon', 4)).toBeLessThanOrEqual(intestinApres(0, 'neon', 4) * 1.15 + 0.5); });
  it('sans aucune nourriture le brouteur meurt tout de même de faim (pas de résistance ajoutée)', () => {
    const g = buildShowTank('fresh'); const t = g.tanks[0]; let now = Date.now();
    t.fish = t.fish.filter((f) => f.sp === 'ancistrus').slice(0, 2); for (const it of t.items) if (it.eq && it.def === 'feeder') it.eq.stock = 0; t.bio.algaeG = 0;
    let mort = false; for (let h = 0; h < 24 * 90 && !mort; h++) { simulate(g, 3600, now, false); now += 3600e3; mort = t.fish.some((f) => f.state === 'dead' && f.cause === 'famine'); }
    expect(mort).toBe(true);
  }, 300_000);
});
