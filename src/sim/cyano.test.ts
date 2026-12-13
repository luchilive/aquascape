import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { buildShowTank, simulateWithCare } from './preset';
import { activeTank, simulate, siphon } from './game';
import { setTimeScale } from '../core/types';
// Horloge figée à midi et tirages aléatoires à graine fixe : ces tests dépendaient de l'heure réelle et du hasard (un échec ponctuel du test « siphon » en venait).
const realRandom = Math.random, realNow = Date.now;
beforeEach(() => { Date.now = () => Date.UTC(2026, 11, 12, 12, 0, 0); let x = 90210; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; });
afterEach(() => { Math.random = realRandom; Date.now = realNow; });
const run = (kind: 'fresh' | 'salt', days: number, det: number | null, mut?: (t: ReturnType<typeof activeTank>) => void) => {
  setTimeScale('hybrid'); const g = buildShowTank(kind); const t = activeTank(g); t.fish = []; t.bio.cyano = 0; if (mut) mut(t);
  let now = Date.now(), peak = 0; for (let k = 0; k < days * 4; k++) { if (det != null) t.bio.detS = Math.max(t.bio.detS, det * t.water.L); simulate(g, 6 * 3600, now, false); now += 6 * 3600e3; peak = Math.max(peak, t.bio.cyano ?? 0); }
  return { g, t, peak };
};
describe('cyanobactéries : conséquence de déchets accumulés et de lumière, jamais spontanées', () => {
  it('un bac peuplé et bien entretenu n’en développe pas assez pour être remarqué (eau douce et mer, 12 graines : médiane < 5 %, jamais envahissant)', () => {
    // Trois graines seulement rendaient ce test dépendant du flux de nombres aléatoires (l'ajout de tout tirage aléatoire, comme les sauts hors du bac, le déplaçait) :
    // sur 12 graines, le pic de recouvrement reste faible (≈ 0–10 %), ce qu'on vérifie par la médiane et par un plafond.
    const real = Math.random;
    for (const kind of ['fresh', 'salt'] as const) {
      const pics: number[] = [];
      for (let s = 1; s <= 12; s++) {
        let x = 777 + s * 7919; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296;
        const g = buildShowTank(kind); const t = activeTank(g); let t0 = new Date(2026, 11, 12, 0, 0, 0).getTime(), pk = 0;   // horloge figée (voir docs/ETAT_43_DECISIONS.md)
        for (let b = 0; b < 12; b++) { simulateWithCare(g, 6 * 3600, t0, true); t0 += 6 * 3600e3; pk = Math.max(pk, t.bio.cyano ?? 0); }
        pics.push(pk);
      }
      pics.sort((a, b) => a - b);
      expect(pics[Math.floor(pics.length / 2)], `${kind} médiane`).toBeLessThan(0.05);
      expect(pics[pics.length - 1], `${kind} maximum`).toBeLessThan(0.15);
    }
    Math.random = real;
  });
  it('un bac laissé sans siphonnage accumule des déchets : cause identifiable, pas d’apparition spontanée', () => {
    const real = Math.random; let x = 4242; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296;
    setTimeScale('hybrid'); const g = buildShowTank('fresh'); const t = activeTank(g); t.fish = []; const d0 = t.bio.detS / t.water.L; let now = Date.now();
    for (let k = 0; k < 40 * 4; k++) { simulate(g, 6 * 3600, now, false); now += 6 * 3600e3; }
    Math.random = real; expect(t.bio.detS / t.water.L).toBeGreaterThan(d0 + 0.3);
  });
  it('un sol chargé de détritus en développe', () => { expect(run('fresh', 40, 6).peak).toBeGreaterThan(0.1); });
  it('sans lumière, même chargé : aucune', () => { expect(run('fresh', 40, 6, (t) => { for (const it of t.items) if (it.kind === 'equip' && it.eq) it.eq.on = it.def === 'canister4000' || it.def === 'heater500'; }).peak).toBeLessThan(0.02); });
  it('le siphon retire 70 % du tapis ; il disparaît quand les déchets sont retirés', () => {
    const { g, t } = run('fresh', 40, 6); const c = t.bio.cyano ?? 0; expect(c).toBeGreaterThan(0.1); siphon(g, t); expect(t.bio.cyano).toBeCloseTo(c * 0.3, 5);
    let now = Date.now() + 1e10; for (let k = 0; k < 4 * 60; k++) { simulate(g, 6 * 3600, now, false); now += 6 * 3600e3; } expect(t.bio.cyano ?? 0).toBeLessThan(c * 0.3);
  });
});
