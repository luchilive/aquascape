import { describe, it, expect, beforeEach } from 'vitest';
import { buildShowTank } from './preset';
import { activeTank, addEquipment, buyStock } from './game';
import { checkup, forecast, loadFeeder, setFeeder, feederDailyGrams } from './vacation';
import { FEATURES } from './step';

beforeEach(() => { FEATURES.outages = true; });

describe('préparation d’une absence', () => {
  it('sans distributeur ni osmolateur : le constat le dit, sans rien inventer', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g); t.items = t.items.filter((i) => !(i.kind === 'equip' && /feeder|ato/.test(i.def)));
    const f = checkup(g, t, 7); const txt = f.map((x) => x.detail).join(' | ');
    expect(txt).toMatch(/Pas de distributeur/); expect(txt).toMatch(/Pas d'osmolateur/); expect(f.find((x) => x.id === 'courant')!.detail).toMatch(/aucun onduleur/);
  });
  it('autonomie du distributeur = min(réserve, stock) / consommation journalière ; remplissage depuis le stock ; programmation bornée', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g); const had = t.items.some((i) => /feeder/.test(i.def));
    if (!had) { g.money = 1e5; expect(addEquipment(g, t, 'feeder').ok).toBe(true); }
    const st = t.items.find((i) => /feeder/.test(i.def))!.eq!; st.stock = 0; g.inv.flakes = 0;
    expect(checkup(g, t, 7).find((x) => x.label === 'Distributeur')!.sev).toBe('bad');
    buyStock(g, 'flakes'); const r = loadFeeder(g, t); expect(r.ok).toBe(true); expect(st.stock).toBeGreaterThan(0);
    expect(setFeeder(g, t, { dose: 9, times: [19, 7, 7, 30, -1] }).ok).toBe(true); expect(st.dose).toBe(3); expect(st.times).toEqual([7, 19]);
    const daily = feederDailyGrams(st); expect(daily).toBeGreaterThan(0);
    const d = checkup(g, t, 1).find((x) => x.label === 'Distributeur')!; expect(d.detail).toContain(((Math.min(st.stock!, g.inv.flakes) / daily)).toFixed(1));
  });
  it('un équipement très usé ou en panne est signalé', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g); const e = t.items.find((i) => i.kind === 'equip' && i.eq && /filter|canister/.test(i.def) || i.kind === 'equip' && i.eq)!;
    e.eq!.wear = 0.9; expect(checkup(g, t, 3).some((x) => x.sev === 'warn' && /Usure 90/.test(x.detail))).toBe(true);
    e.eq!.broken = 'dead'; expect(checkup(g, t, 3).some((x) => x.sev === 'bad' && /panne/.test(x.detail))).toBe(true);
  });
  it('la prévision ne modifie pas la partie et rend des constats chiffrés', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g); const before = JSON.stringify(g);
    const f = forecast(g, t, 3, 2); expect(JSON.stringify(g)).toBe(before);
    expect(f.runs).toHaveLength(2); expect(f.summary.map((s) => s.id)).toEqual(expect.arrayContaining(['pertes', 'niveau', 'coupures']));
    expect(f.runs[0].alive0).toBe(t.fish.filter((x) => x.state !== 'dead').length);
  }, 60_000);
  it('une longue absence sans aucun soin se paie dans la prévision (pas de protection magique)', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g); t.items = t.items.filter((i) => !(i.kind === 'equip' && /feeder|ato/.test(i.def)));
    const f = forecast(g, t, 20, 2); const perte = f.summary.find((s) => s.id === 'pertes')!;
    expect(perte.sev).not.toBe('ok');
  }, 120_000);
});
