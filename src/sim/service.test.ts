import { describe, it, expect } from 'vitest';
import { newGameEmpty, buyTank, installSubstrate, buyStock, fillTank, addEquipment, activeTank, simulate, repairEquip, removeItem, exportFile, importFile } from './game';
import { catalogue, placeOrder, installFromDepot } from './commerce';
import { diagnostic, repairOptions, repairWithPart, sendToSav, warrantyOf, WARRANTY_H, SAV_DELAY_H, HOUR, PART_WEAR } from './service';
import { eqById } from '../data/equipment';
import type { Game, PlacedItem, Tank } from '../core/types';

const T0 = 1_800_000_000_000;
function setup() { const g = newGameEmpty({ capital: 5000 }); g.settings.unlockAll = true; buyTank(g, { model: 'std250', name: 'Bac', waterType: 'fresh' }); const t = activeTank(g);
  installSubstrate(g, t, 'quartz', 5, 0.5); buyStock(g, 'conditioner'); fillTank(g, t, { conditioner: true, temp: 25, roPct: 0 });
  expect(addEquipment(g, t, 'heater300').ok).toBe(true); const it = t.items.find((i) => i.kind === 'equip' && i.def === 'heater300')!; return { g, t, it }; }
const breakIt = (it: PlacedItem, how: 'dead' | 'stuck' = 'dead') => { it.eq!.broken = how; };

describe('garantie et SAV', () => {
  it('chaque appareil porte une référence et une date ; la garantie court en heures de bac ; une ancienne partie est « inconnue »', () => {
    const { t, it } = setup(); expect(it.eq!.ref).toMatch(/^HEATER300-/); expect(warrantyOf(t, it.eq!)).toMatchObject({ state: 'sous', daysLeft: 365 });
    t.gameH += WARRANTY_H - 24; expect(warrantyOf(t, it.eq!)).toMatchObject({ state: 'sous', daysLeft: 1 });
    t.gameH += 48; expect(warrantyOf(t, it.eq!).state).toBe('hors');
    const old = { ...it.eq!, boughtH: undefined }; expect(warrantyOf(t, old).state).toBe('inconnue');
  });
  it('diagnostic en clair pour chaque état', () => {
    const { it } = setup(); expect(diagnostic(it.eq!)).toMatch(/Aucune panne/); breakIt(it); expect(diagnostic(it.eq!)).toMatch(/ne fonctionne plus/i);
    breakIt(it, 'stuck'); expect(diagnostic(it.eq!)).toMatch(/surchauffe/); it.eq!.sav = 'x'; expect(diagnostic(it.eq!)).toMatch(/fournisseur/);
  });
  it('sous garantie : retour gratuit, l’appareil quitte le service, revient neuf après le délai réel — même hors ligne', () => {
    const { g, t, it } = setup(); breakIt(it); const m = g.money; const r = sendToSav(g, t, it.uid, T0); expect(r.ok).toBe(true); expect(g.money).toBe(m);
    expect(it.eq!.sav).toBeTruthy(); expect(it.eq!.on).toBe(false); expect(repairEquip(g, t, it.uid).msg).toMatch(/SAV/);
    simulate(g, 1, T0 + (SAV_DELAY_H - 1) * HOUR, false); expect(it.eq!.sav).toBeTruthy();
    simulate(g, 3600, T0 + SAV_DELAY_H * HOUR, false); expect(it.eq!.sav).toBeUndefined(); expect(it.eq!.broken).toBeNull(); expect(it.eq!.on).toBe(true); expect(it.eq!.wear).toBe(0);
    expect(g.tickets![0].status).toBe('termine'); expect(g.tickets![0].warranty).toBe(true);
  });
  it('hors garantie : retour payant (25 %), réparé mais usé ; fonds insuffisants refusés', () => {
    const { g, t, it } = setup(); t.gameH += WARRANTY_H + 10; breakIt(it); const price = eqById('heater300').price;
    g.money = 1; expect(sendToSav(g, t, it.uid, T0).ok).toBe(false); g.money = 500; const m = g.money;
    expect(sendToSav(g, t, it.uid, T0).ok).toBe(true); expect(g.money).toBeCloseTo(m - price * 0.25, 2);
    simulate(g, 3600, T0 + SAV_DELAY_H * HOUR, false); expect(it.eq!.broken).toBeNull(); expect(it.eq!.wear).toBe(PART_WEAR); expect(g.tickets![0].warranty).toBe(false);
  });
  it('le SAV ne reprend que les appareils en panne, une seule fois', () => {
    const { g, t, it } = setup(); expect(sendToSav(g, t, it.uid, T0).msg).toMatch(/en panne/); breakIt(it); sendToSav(g, t, it.uid, T0); expect(sendToSav(g, t, it.uid, T0).msg).toMatch(/Déjà/);
  });
  it('appareil retiré pendant le SAV : dossier clos, frais remboursés', () => {
    const { g, t, it } = setup(); t.gameH += WARRANTY_H + 10; breakIt(it); sendToSav(g, t, it.uid, T0); const afterPay = g.money; removeItem(g, t, it.uid);
    const refund = g.money - afterPay; simulate(g, 3600, T0 + SAV_DELAY_H * HOUR, false);
    expect(g.tickets![0].status).toBe('annule'); expect(g.money).toBeCloseTo(afterPay + refund + g.tickets![0].cost, 2);
  });
  it('pièce de rechange : commandée (18 %), livrée au dépôt, posée sur l’appareil en panne ; sans panne elle reste au dépôt', () => {
    const { g, t, it } = setup(); const o = catalogue(g, T0).find((x) => x.id === 'part:heater300' && x.stock > 0) ?? (() => { throw new Error('rupture de pièce ce jour-là'); })();
    expect(o.base).toBeCloseTo(eqById('heater300').price * 0.18, 2);
    expect(placeOrder(g, T0, { lines: [{ offerId: o.id, qty: 1 }] }).ok).toBe(true); simulate(g, 5 * 3600, T0, false);
    expect(g.depot!.some((d) => d.kind === 'part')).toBe(true); const idx = g.depot!.findIndex((d) => d.kind === 'part');
    expect(installFromDepot(g, t, idx).ok).toBe(false); expect(g.depot!.some((d) => d.kind === 'part')).toBe(true);   // rien à réparer
    breakIt(it); it.eq!.wear = 0.9; expect(repairOptions(g, t, it).partsInDepot).toBe(1);
    expect(installFromDepot(g, t, idx).ok).toBe(true); expect(it.eq!.broken).toBeNull(); expect(it.eq!.wear).toBe(PART_WEAR); expect(g.depot!.some((d) => d.kind === 'part')).toBe(false);
    expect(repairWithPart(g, t, 'heater300').ok).toBe(false);
  });
  it('réparation personnelle, SAV et dépôt survivent à l’export/import ; les tarifs affichés sont cohérents entre eux', () => {
    const { g, t, it } = setup(); breakIt(it); sendToSav(g, t, it.uid, T0); const r = importFile(exportFile(g as Game)); expect(r.ok).toBe(true);
    if (r.ok) { expect(r.game.tickets).toHaveLength(1); const it2 = (r.game.tanks[0] as Tank).items.find((i) => i.uid === it.uid)!; expect(it2.eq!.sav).toBeTruthy(); }
    const o = repairOptions(g, t, it); expect(o.part).toBeLessThan(o.selfRepair); expect(o.sav).toBe(0);
  });
});
