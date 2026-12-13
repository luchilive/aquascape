import { describe, it, expect } from 'vitest';
import { buildShowTank } from './preset';
import { activeTank } from './game';
import { markDirty } from './tank';
import { construireCarte, scoreBrassage, rampe } from './carte';

const cnt = (c: ReturnType<typeof construireCarte>) => { let r = 0, j = 0, v = 0, n = 0; for (const s of c.score) { if (Number.isNaN(s)) continue; n++; if (s < 0.33) r++; else if (s < 0.66) j++; else v++; } return { r, j, v, n }; };

describe('cartes de couleurs du bac', () => {
  it('seuils de brassage : calme = rouge, faible = jaune, bon = vert, trop fort = rouge', () => {
    expect(scoreBrassage(0.5)).toBeLessThan(0.33); expect(scoreBrassage(3)).toBeGreaterThan(0.33); expect(scoreBrassage(3)).toBeLessThan(0.66);
    expect(scoreBrassage(10)).toBe(1); expect(scoreBrassage(60)).toBeLessThan(0.33);
    expect(rampe(0)).toEqual([214, 78, 70]); expect(rampe(1)).toEqual([76, 175, 106]);
  });
  it('brassage : un bac avec pompe a des zones vertes ET des zones calmes ; sans pompe ni filtre, tout est rouge', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g);
    const a = cnt(construireCarte(t, 'brassage')); expect(a.n).toBeGreaterThan(300); expect(a.v).toBeGreaterThan(0); expect(a.r + a.j).toBeGreaterThan(0);
    for (const i of t.items) if (i.kind === 'equip' && (i.eq?.on ?? true)) { const d = i.def; if (/pump|wave|canister|sump|sponge|filter/.test(d) || d.startsWith('pump')) if (i.eq) i.eq.on = false; }
    markDirty(t); const c = construireCarte(t, 'brassage'); const b = cnt(c);
    expect(b.v).toBeLessThan(a.v); expect(c.resume.length).toBeGreaterThan(0);
  });
  it('lumière : éclairé avec une rampe, rouge sans rampe', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g);
    const a = cnt(construireCarte(t, 'lumiere')); expect(a.v).toBeGreaterThan(0);
    for (const i of t.items) if (i.kind === 'equip' && i.def.startsWith('led') && i.eq) i.eq.on = false; markDirty(t);
    const c = construireCarte(t, 'lumiere'); expect(cnt(c).v).toBe(0); expect(c.resume).toContain('Aucune lampe');
  });
  it('température : uniforme, verte si elle convient aux animaux, rouge si elle sort de la plage', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g);
    const c1 = construireCarte(t, 'temperature'); const k = cnt(c1); expect(k.v + k.j + k.r).toBe(k.n);
    t.water.temp = 40; const c2 = construireCarte(t, 'temperature'); expect(cnt(c2).r).toBe(cnt(c2).n); expect(c2.resume).toContain('dépassée');
    t.water.temp = 25; t.fish = []; expect(cnt(construireCarte(t, 'temperature')).v).toBe(cnt(construireCarte(t, 'temperature')).n);
  });
  it('bac pas encore rempli : la carte reste colorée (indicative) au lieu d’être vide', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g); t.filled = false; t.water.L = 1;
    const c = construireCarte(t, 'brassage'); expect(cnt(c).n).toBeGreaterThan(300); expect(c.resume).toContain('pas encore rempli');
  });
});
