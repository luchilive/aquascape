import { describe, it, expect, afterEach } from 'vitest';
import { CORALS, CORAL_FLAGS, coralById } from '../data/corals';
import { buildShowTank } from './preset';
import { activeTank, addCoral, addEquipment, removeCoral, removeItem } from './game';
import { stepTank } from './step';
import { markDirty } from './tank';
import { coralDiag, coralVisual, coralLevels } from './corals';
import { catalogue, placeOrder, installFromDepot } from './commerce';
import { simulate } from './game';
import { validateGame } from '../core/store';
import type { Game, Tank } from '../core/types';

/** Bac récif de démonstration + deux pompes de brassage (sans elles, le courant au niveau de la roche est stagnant, ce que le moteur signale à juste titre). */
const mk = (): { g: Game; t: Tank } => { const g = buildShowTank('salt'); const t = activeTank(g); g.money = 1e6; t.fish = []; addEquipment(g, t, 'wave12000'); addEquipment(g, t, 'wave12000');
  // une seule roche, sous la rampe : les positions de la démonstration sont aléatoires et feraient varier le résultat d'une exécution à l'autre
  const rocks = t.items.filter((i) => i.kind === 'rock'); const keep = rocks[0]; t.items = t.items.filter((i) => i.kind !== 'rock' || i === keep); keep.x = 45; keep.z = 0.5; markDirty(t); return { g, t }; };
const run = (g: Game, t: Tank, days: number, each?: () => void) => { const env = { now: Date.now(), hour: 12, room: 24, online: true }; for (let i = 0; i < days * 24; i++) { each?.(); stepTank(g, t, 60, env); } };   // 1 pas = 1 minute réelle = 1 h biologique
afterEach(() => { CORAL_FLAGS.shop = false; });

describe('coraux : pose', () => {
  it('refuse l’eau douce et l’absence de roche, accepte sur une roche, 4 boutures au plus par roche', () => {
    const { g, t } = mk(); expect(t.items.some((i) => i.kind === 'rock')).toBe(true);
    expect(addCoral(g, t, 'zoanthus').ok).toBe(true); expect(t.corals!.length).toBe(1);
    const c = t.corals![0]; expect(c.size).toBeCloseTo(coralById('zoanthus').startCm / coralById('zoanthus').adultCm, 3); expect(c.health).toBe(1);
    const rockUid = c.rock; for (let i = 0; i < 3; i++) expect(addCoral(g, t, 'xenia', false, rockUid).ok).toBe(true);
    expect(addCoral(g, t, 'xenia', false, rockUid).msg).toMatch(/4 boutures/);
    const fresh = buildShowTank('fresh'); expect(addCoral(fresh, activeTank(fresh), 'xenia').msg).toMatch(/eau de mer/);
    const bare = mk(); bare.t.corals = []; bare.t.items = bare.t.items.filter((i) => i.kind !== 'rock'); expect(addCoral(bare.g, bare.t, 'xenia').msg).toMatch(/roche/);
  });
  it('payé au prix du catalogue ; retirer la roche retire ses coraux ; une ancienne sauvegarde sans coraux reste valide', () => {
    const { g, t } = mk(); const m0 = g.money; addCoral(g, t, 'euphyllia'); expect(m0 - g.money).toBeCloseTo(coralById('euphyllia').price, 2);
    const rock = t.items.find((i) => i.uid === t.corals![0].rock)!; removeItem(g, t, rock.uid); expect(t.corals!.length).toBe(0);
    const old = mk(); expect(old.t.corals).toBeUndefined(); expect(validateGame(JSON.parse(JSON.stringify(old.g)))).toBeNull();
    addCoral(old.g, old.t, 'xenia'); expect(validateGame(JSON.parse(JSON.stringify(old.g)))).toBeNull();
    expect(removeCoral(old.g, old.t, old.t.corals![0].uid).ok).toBe(true);
  });
});

describe('coraux : simulation', () => {
  it('conditions correctes : le corail grossit, ses polypes s’ouvrent, aucun blanchiment ; la calcification consomme calcium et alcalinité', () => {
    const a = mk(), b = mk(); addCoral(a.g, a.t, 'montipora'); addCoral(a.g, a.t, 'acropora');
    const ca0 = a.t.water.ca, alk0 = a.t.water.alk;
    run(a.g, a.t, 40, () => { a.t.water.temp = 25.5; a.t.water.ca = 420; a.t.water.alk = 8; a.t.water.sal = 35; });
    const cs = a.t.corals!; for (const c of cs) { expect(c.dead).toBeFalsy(); expect(c.bleach).toBeLessThan(0.1); expect(c.health).toBeGreaterThan(0.9); }
    expect(cs.some((c) => c.size > coralById(c.def).startCm / coralById(c.def).adultCm + 0.01)).toBe(true);
    // consommation : sans réinjection, le bac avec coraux perd du calcium et de l'alcalinité par rapport au même bac sans coraux
    const c1 = mk(), c2 = mk(); addCoral(c1.g, c1.t, 'acropora'); addCoral(c1.g, c1.t, 'montipora');
    for (const x of [c1, c2]) { x.t.water.ca = 420; x.t.water.alk = 8; }
    run(c1.g, c1.t, 25, () => { c1.t.water.temp = 25.5; c1.t.water.sal = 35; }); run(c2.g, c2.t, 25, () => { c2.t.water.temp = 25.5; c2.t.water.sal = 35; });
    expect(c1.t.water.ca).toBeLessThan(c2.t.water.ca); expect(c1.t.water.alk).toBeLessThan(c2.t.water.alk); void ca0; void alk0;
  });
  it('vague de chaleur : blanchiment puis perte de tissu puis mort pour une espèce à photosymbiontes ; la tubastrée (sans photosymbiotes) ne blanchit pas', () => {
    const { g, t } = mk(); addCoral(g, t, 'acropora'); addCoral(g, t, 'tubastraea');
    run(g, t, 12, () => { t.water.temp = 31; });
    const [ac, tu] = t.corals!; expect(ac.bleach).toBeGreaterThan(0.5); expect(tu.bleach).toBe(0);
    run(g, t, 20, () => { t.water.temp = 31; }); expect(ac.dead).toBe(true); expect(coralVisual(ac, coralById('acropora')).tissueLoss).toBe(1); expect(coralVisual(ac, coralById('acropora')).polypOpen).toBe(0);
    expect(g.log.some((l) => /mort dans/.test(l.msg))).toBe(true);
    run(g, t, 10, () => { t.water.temp = 25.5; t.water.sal = 35; }); expect(ac.dead).toBe(true); expect(ac.health).toBeLessThan(0.05);   // un squelette ne ressuscite pas
  });
  it('retour à de bonnes conditions : le blanchiment recule et le tissu se reconstitue (lentement), sans ressusciter un squelette', () => {
    const { g, t } = mk(); addCoral(g, t, 'euphyllia'); const c = t.corals![0];
    run(g, t, 6, () => { t.water.temp = 30; }); const b1 = c.bleach, h1 = c.health; expect(b1).toBeGreaterThan(0.1);
    run(g, t, 30, () => { t.water.temp = 25.5; t.water.sal = 35; t.water.alk = 8; t.water.ca = 420; });
    expect(c.bleach).toBeLessThan(b1); expect(c.health).toBeGreaterThanOrEqual(h1 - 0.02);
  });
  it('tubastrée : sans nourriture en suspension elle dépérit ; avec nourriture elle reste saine ; la lumière ne la nourrit pas', () => {
    const a = mk(), b = mk(); addCoral(a.g, a.t, 'tubastraea'); addCoral(b.g, b.t, 'tubastraea');
    const fix = (t: Tank) => { t.water.temp = 25.5; t.water.sal = 35; t.water.alk = 8; t.water.ca = 420; t.water.mg = 1300; };
    run(a.g, a.t, 30, () => { fix(a.t); a.t.bio.detW = 0; }); run(b.g, b.t, 30, () => { fix(b.t); b.t.bio.detW = 400; });
    expect(a.t.corals![0].health).toBeLessThan(b.t.corals![0].health); expect(b.t.corals![0].health).toBeGreaterThan(0.95);
  });
  it('diagnostic : chaque contrainte répond à la bonne cause (température, nitrates, traitements, courant)', () => {
    const { g, t } = mk(); addCoral(g, t, 'acropora'); const c = t.corals![0]; const d = coralById('acropora');
    const env = (o: Partial<{ temp: number; no3: number; med: number; flow: number }> = {}) => { const w = { ...t.water, temp: o.temp ?? 25.5, no3: o.no3 ?? 0.1, sal: 35, alk: 8, ca: 420, mg: 1300, po4: 0.01, tan: 0, no2: 0 }; return { w, V: 300, hb: 1, parAt: () => 150, flowAt: () => o.flow ?? 30, food: 0.5, medTox: o.med ?? 0 }; };
    expect(coralDiag(c, d, env()).thermal).toBe(0); expect(coralDiag(c, d, env({ temp: 29 })).thermal).toBeGreaterThan(0.5);
    expect(coralDiag(c, d, env({ no3: 5 })).nutrients).toBeGreaterThan(0.5); expect(coralDiag(c, d, env({ med: 0.5 })).meds).toBe(1); expect(coralDiag(c, d, env({ flow: 2 })).flow).toBeGreaterThan(0.3);
  });
});

describe('coraux : boutique ReefLand', () => {
  it('fermée par défaut (aucun modèle 3D) ; ouverte, ReefLand vend des boutures d’eau de mer, livrées au dépôt puis fixées sans second paiement', () => {
    const { g, t } = mk(); const T0 = Date.UTC(2026, 11, 10, 12);
    expect(catalogue(g, T0, 'reefland').some((o) => o.kind === 'coral')).toBe(false);
    CORAL_FLAGS.shop = true; const all = catalogue(g, T0 + 0, 'reefland').filter((o) => o.kind === 'coral'); expect(all.length).toBe(CORALS.length); expect(all.every((o) => o.water === 'salt')).toBe(true);
    expect(catalogue(g, T0, 'fishland').some((o) => o.kind === 'coral')).toBe(false);
    let day = 0, o = catalogue(g, T0, 'reefland').find((x) => x.defId === 'zoanthus' && x.kind === 'coral')!; while (o.stock < 1 && day < 30) { day++; o = catalogue(g, T0 + day * 86_400_000, 'reefland').find((x) => x.defId === 'zoanthus' && x.kind === 'coral')!; }
    const now = T0 + day * 86_400_000; const r = placeOrder(g, now, { lines: [{ offerId: o.id, qty: 1 }], tank: t, supplier: 'reefland' }); expect(r.ok).toBe(true);
    simulate(g, 24 * 3600, now, false); expect(g.depot!.some((x) => x.kind === 'coral' && x.defId === 'zoanthus')).toBe(true);
    const idx = g.depot!.findIndex((x) => x.kind === 'coral'); const m1 = g.money;
    expect(installFromDepot(g, t, idx).ok).toBe(true); expect(g.money).toBe(m1); expect(t.corals!.length).toBe(1); expect(r.order!.goods).toBeCloseTo(o.price, 2);
  });
});

describe('coraux : équilibrage', () => {
  it('à chaleur égale (+2 °C), une espèce délicate meurt bien avant une espèce rustique, et un squelette est perdu après plusieurs jours, pas en quelques heures', () => {
    const first = (id: string) => { const { g, t } = mk(); addCoral(g, t, id, true); const c = t.corals![0]; for (let h = 0; h < 24 * 40; h++) { t.water.temp = 29; run(g, t, 1 / 24); if (c.dead) return h / 24; } return Infinity; };
    const ac = first('acropora'), zo = first('zoanthus');
    expect(ac).toBeGreaterThan(4); expect(zo).toBeGreaterThan(ac * 1.8);
  });
  it('le blanchiment prévient : il atteint 50 % avant la mort, plus tôt pour une espèce délicate, et se rattrape si la chaleur cesse à temps', () => {
    const go = (id: string) => { const { g, t } = mk(); addCoral(g, t, id, true); const c = t.corals![0]; let b = Infinity; for (let h = 0; h < 24 * 40 && !c.dead; h++) { t.water.temp = 29; run(g, t, 1 / 24); if (b === Infinity && c.bleach > 0.5) b = h / 24; } return { b, dead: c.dead }; };
    const ac = go('acropora'), zo = go('zoanthus'); expect(ac.b).toBeLessThan(zo.b); expect(ac.b).toBeGreaterThan(1.5);
    const { g, t } = mk(); addCoral(g, t, 'acropora', true); const c = t.corals![0]; run(g, t, 3, () => { t.water.temp = 29; }); expect(c.bleach).toBeGreaterThan(0.3); expect(c.dead).toBeFalsy();
    run(g, t, 14, () => { t.water.temp = 25.5; }); expect(c.bleach).toBeLessThan(0.1);
  });
  it('courant et lumière : le manque de courant pèse plus que son excès ; un éclairement légèrement excessif blanchit sans tuer vite ; un acropora ne supporte pas le courant faible', () => {
    const { g, t } = mk(); addCoral(g, t, 'zoanthus', true); addCoral(g, t, 'acropora', true); const [zo, ac] = t.corals!; const d = (c: typeof zo, par: number, fl: number) => coralDiag(c, coralById(c.def), { w: t.water, V: 400, hb: 1, parAt: () => par, flowAt: () => fl, food: 0.3, medTox: 0 });
    const zd = coralById('zoanthus'), ad = coralById('acropora');
    expect(d(zo, 80, zd.flow[0] * 0.3).flow).toBeGreaterThan(d(zo, 80, zd.flow[1] * 1.7).flow);
    expect(d(zo, zd.light[1] * 1.3, 4).light).toBeCloseTo(0.3 / (0.6 * 1.3), 3);
    expect(d(ac, 140, ad.flow[0] * 0.2).flow).toBeGreaterThan(d(zo, 80, zd.flow[0] * 0.2).flow);
    expect(d(zo, 80, 4).flow).toBe(0); expect(d(ac, 140, 6).light).toBe(0);
  });
  it('repère qualitatif : faible, correct ou fort selon l’espèce ; lumière sans objet pour la tubastrée', () => {
    const { g, t } = mk(); addCoral(g, t, 'acropora', true); addCoral(g, t, 'tubastraea', true); const [ac, tu] = t.corals!; const ad = coralById('acropora');
    const E = (par: number, fl: number) => ({ w: t.water, V: 400, hb: 1, parAt: () => par, flowAt: () => fl, food: 0.3, medTox: 0 });
    expect(coralLevels(ac, ad, E(ad.light[0] * 0.5, ad.flow[0] * 0.5))).toEqual({ light: 'faible', flow: 'faible' });
    expect(coralLevels(ac, ad, E((ad.light[0] + ad.light[1]) / 2, (ad.flow[0] + ad.flow[1]) / 2))).toEqual({ light: 'correct', flow: 'correct' });
    expect(coralLevels(ac, ad, E(ad.light[1] * 1.5, ad.flow[1] * 1.5))).toEqual({ light: 'fort', flow: 'fort' });
    expect(coralLevels(tu, coralById('tubastraea'), E(80, 4)).light).toBeNull();
  });
});
