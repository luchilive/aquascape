import { describe, expect, it } from 'vitest';
import { buildShowTank } from './preset';
import { activeTank, dose, simulate } from './game';
import { MEDS, medsOf, syncMeds } from '../data/meds';
import { setTimeScale } from '../core/types';
import { makeFish } from './fish';

const alive = (t: ReturnType<typeof activeTank>, sp: string) => t.fish.filter((f) => f.sp === sp && f.state !== 'dead').length;
function tankWithShrimp() {
  setTimeScale('hybrid');
  const g = buildShowTank('fresh'); const t = activeTank(g);
  t.fish = t.fish.filter((f) => f.sp === 'neon' || f.sp === 'cory');   // petit bac calme : le seul changement est le traitement
  return { g, t };
}
describe('médicaments : une substance, ses propres effets', () => {
  it('chaque produit du catalogue a des propriétés étiquetées comme paramètres de conception', () => {
    for (const m of Object.values(MEDS)) { expect(m.nature).toBe('paramètre de conception'); expect(m.confiance).toBe('faible'); expect(m.toxInvertebres).toBeGreaterThanOrEqual(0); }
    expect(MEDS.med_bact.toxInvertebres).toBeLessThan(MEDS.med_ich.toxInvertebres);
  });
  it('les concentrations sont suivies par substance et non écrasées', () => {
    const { g, t } = tankWithShrimp(); g.inv.med_ich = 5; g.inv.med_bact = 5;
    expect(dose(g, t, 'med_ich', 1).ok).toBe(true); expect(dose(g, t, 'med_bact', 1).ok).toBe(true);
    const m = medsOf(t.bio); expect(m.med_ich).toBeGreaterThan(0); expect(m.med_bact).toBeGreaterThan(0);
    expect(t.bio.med).toBeCloseTo(m.med_ich + m.med_bact, 6);
  });
  it('relit une ancienne sauvegarde à concentration unique', () => {
    const b = { med: 0.4, medKind: 'med_bact' } as never; expect(medsOf(b)).toEqual({ med_bact: 0.4 });
    const c = { med: 0, medKind: '', meds: { med_ich: 0.005 } } as never; syncMeds(c); expect((c as { meds: object }).meds).toEqual({});
  });
  it('à dose égale, l’antibactérien épargne bien plus les crevettes que l’antiparasitaire', () => {
    const res: Record<string, number> = {};
    for (const med of ['med_ich', 'med_bact']) {
      let total = 0;
      for (let k = 0; k < 4; k++) {   // 4 essais : le hasard intervient (maladies)
        const { g, t } = tankWithShrimp(); g.inv.med_ich = 5; g.inv.med_bact = 5; 
        for (let i = 0; i < 8; i++) t.fish.push(makeFish(g, t, 'neocaridina', {}));
        dose(g, t, med, 1);
        simulate(g, 3 * 86400, Date.now(), false);
        total += alive(t, 'neocaridina');
      }
      res[med] = total / 4;
    }
    expect(res.med_bact).toBeGreaterThan(res.med_ich);
  }, 60_000);
});

describe('médicaments : avertissement invertébrés', () => {
  it('prévient quand un traitement est dosé dans un bac avec invertébrés, pas sinon', () => {
    const { g, t } = tankWithShrimp(); g.inv.med_bact = 5;
    const sans = dose(g, t, 'med_bact', 1); expect(sans.ok).toBe(true); expect(sans.msg).not.toMatch(/invertébré/);
    t.fish.push(makeFish(g, t, 'neocaridina', {}));
    const avec = dose(g, t, 'med_bact', 1); expect(avec.msg).toMatch(/1 invertébré vivant/);
  });
});
