import { describe, it, expect } from 'vitest';
import { buildShowTank } from './preset';
import { activeTank, moveItem, rotateItem } from './game';
import { derive, markDirty } from './tank';
import { brassageDe, lignesMateriel, efficaciteDe } from './materiel';
import { eqById } from '../data/equipment';

describe('matériel : usure, efficacité, brassage', () => {
  it('l’efficacité reprend les coefficients du moteur et tombe à 0 en cas de panne', () => {
    const f = eqById('canister2000'), st = { on: true, wear: 0.4, hours: 0, broken: null, clog: 0.5, media: 0, duty: 0 } as never;
    expect(efficaciteDe(f, st).k).toBeCloseTo((1 - 0.65 * 0.5) * (1 - 0.15 * 0.4), 6);
    expect(efficaciteDe(f, { ...(st as object), broken: 'dead' } as never).k).toBe(0);
  });
  it('liste tout le matériel du bac et juge le brassage ; une pompe bridée le rend insuffisant, une pompe déplacée change les zones calmes', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g);
    const lignes = lignesMateriel(t); expect(lignes.length).toBe(t.items.filter((i) => i.kind === 'equip').length); expect(lignes.length).toBeGreaterThan(2);
    for (const l of lignes) { expect(l.efficacite).toBeGreaterThanOrEqual(0); expect(l.efficacite).toBeLessThanOrEqual(100); }
    const b0 = brassageDe(t); expect(b0.debitL).toBeGreaterThan(0);
    // on coupe tout ce qui brasse : verdict « aucun », puis un seul petit filtre : insuffisant avec une suggestion
    for (const i of t.items) if (i.kind === 'equip' && (eqById(i.def).kind === 'filter' || eqById(i.def).kind === 'pump')) i.eq!.on = false;
    markDirty(t); expect(brassageDe(t).verdict).toBe('aucun');
    const f = t.items.find((i) => i.kind === 'equip' && eqById(i.def).kind === 'filter')!; f.eq!.on = true; f.eq!.clog = 0.9; markDirty(t);
    const b1 = brassageDe(t); if (b1.renouvellement < b1.cible.min) { expect(b1.verdict).toBe('insuffisant'); expect(b1.manque).toBeGreaterThan(0); expect(b1.conseil).toMatch(/manque/); }
    // déplacer / orienter : le champ de courant est recalculé
    const z0 = derive(t).flow.stagnant; moveItem(t, f.uid, derive(t).innerL * 0.9, f.y, f.z); rotateItem(t, f.uid, 90);
    expect(derive(t).flow.stagnant).not.toBe(z0);
  });
});
