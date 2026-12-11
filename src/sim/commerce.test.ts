import { describe, it, expect } from 'vitest';
import { newGameEmpty, buyTank, installSubstrate, buyStock, fillTank, activeTank, simulate, exportFile, importFile } from './game';
import { subKey, SUB_BAG_L, SUB_ORDER_FACTOR, cancelOrder, catalogue, DELIVERY_H, HOUR, placeOrder, quote, SHIPPING, sellerReliability } from './commerce';
import type { Game } from '../core/types';

const T0 = 1_800_000_000_000;
function setup(filled = true) { const g = newGameEmpty({ capital: 3000 }); g.settings.unlockAll = true; buyTank(g, { model: 'std250', name: 'Bac', waterType: 'fresh' }); const t = activeTank(g);
  if (filled) { installSubstrate(g, t, 'quartz', 5, 0.5); buyStock(g, 'conditioner'); fillTank(g, t, { conditioner: true, temp: 25, roPct: 0 }); } return { g, t }; }
const inStock = (g: Game, kind: string, now = T0) => catalogue(g, now).find((o) => o.kind === kind && o.stock >= 3 && o.water !== 'salt')!;

describe('catalogue commun', () => {
  it('stocks et promotions sont déterministes pour une journée, identiques entre appels, et varient d’un jour à l’autre', () => {
    const { g } = setup(); const a = JSON.stringify(catalogue(g, T0)), b = JSON.stringify(catalogue(g, T0 + 3 * HOUR));
    expect(a).toBe(b); expect(JSON.stringify(catalogue(g, T0 + 24 * HOUR))).not.toBe(a);
    const c = catalogue(g, T0); expect(c.some((o) => o.stock === 0)).toBe(true); expect(c.some((o) => o.promo > 0)).toBe(true);
    for (const o of c) { expect(o.price).toBeLessThanOrEqual(o.base); if (o.promo > 0) expect(o.price).toBeCloseTo(o.base * (1 - o.promo), 1); }
  });
  it('les prix du catalogue sont ceux des données du jeu (pas de deuxième économie)', () => {
    const { g } = setup(); const o = catalogue(g, T0).find((x) => x.id === 'fish:neon')!; expect(o.base).toBe(3);
  });
});

describe('commandes et livraisons', () => {
  it('une commande est payée tout de suite, livrée plus tard, et seulement alors', () => {
    const { g, t } = setup(); const o = inStock(g, 'food'); const money0 = g.money, inv0 = g.inv[o.defId] ?? 0;
    const r = placeOrder(g, T0, { lines: [{ offerId: o.id, qty: 2 }] }); expect(r.ok).toBe(true);
    const total = quote(g, T0, { lines: [{ offerId: o.id, qty: 2 }] }); void total;
    expect(g.money).toBeLessThan(money0); expect(g.inv[o.defId] ?? 0).toBe(inv0);
    simulate(g, 1, T0 + 10 * 60_000 - 1000, false); expect(g.orders![0].status).toBe('commandee');
    simulate(g, 1, T0 + DELIVERY_H.food * HOUR * (SHIPPING.shipFraction + 0.05), false); expect(g.orders![0].status).toBe('expediee');
    simulate(g, 1, T0 + DELIVERY_H.food * HOUR + 1000, false); expect(g.orders![0].status).toBe('livree'); expect(g.inv[o.defId]).toBeGreaterThan(inv0);
    expect(g.log.some((e) => /livrée/.test(e.msg))).toBe(true); void t;
  });
  it('les animaux arrivent dans le bac cible avec le chemin normal du moteur ; livraison hors ligne comprise', () => {
    const { g, t } = setup(); const o = inStock(g, 'fish'); const n0 = t.fish.length;
    expect(placeOrder(g, T0, { lines: [{ offerId: o.id, qty: 3 }], tank: t }).ok).toBe(true); expect(t.fish.length).toBe(n0);
    simulate(g, 3 * DELIVERY_H.fish * 3600, T0, false);   // absence de 6 h : la commande arrive pendant le rattrapage
    expect(g.orders![0].status).toBe('livree'); expect(t.fish.length).toBe(n0 + 3); expect(t.fish.slice(-3).every((f) => f.sp === o.defId)).toBe(true);
  });
  it('si le bac n’est plus prêt à la livraison, les animaux sont renvoyés et remboursés (le port reste dû)', () => {
    const { g, t } = setup(); const o = inStock(g, 'fish'); const r = placeOrder(g, T0, { lines: [{ offerId: o.id, qty: 2 }], tank: t }); expect(r.ok).toBe(true);
    const goods = r.order!.goods, shipping = r.order!.shipping, money = g.money; t.filled = false;
    simulate(g, 3 * DELIVERY_H.fish * 3600, T0, false);
    expect(g.orders![0].status).toBe('retournee'); expect(g.money).toBeCloseTo(money + goods, 2); expect(shipping).toBeGreaterThan(0); expect(t.fish).toHaveLength(0);
  });
  it('annulation : remboursée en totalité avant expédition, refusée après', () => {
    const { g } = setup(); const o = inStock(g, 'food'); const m0 = g.money; const r = placeOrder(g, T0, { lines: [{ offerId: o.id, qty: 1 }] });
    expect(cancelOrder(g, r.order!.id, T0 + 1000).ok).toBe(true); expect(g.money).toBeCloseTo(m0, 2);
    const r2 = placeOrder(g, T0, { lines: [{ offerId: o.id, qty: 1 }] }); simulate(g, 1, T0 + DELIVERY_H.food * HOUR * 0.5, false);
    expect(cancelOrder(g, r2.order!.id, T0 + 1000).ok).toBe(false);
  });
  it('refus clairs : panier vide, rupture, quantité, mauvais type d’eau, pas de bac, fonds insuffisants ; stock partagé', () => {
    const { g, t } = setup(); const c = catalogue(g, T0); const rupture = c.find((o) => o.stock === 0)!;
    expect(quote(g, T0, { lines: [] }).ok).toBe(false); expect(placeOrder(g, T0, { lines: [{ offerId: rupture.id, qty: 1 }], tank: t }).msg).toMatch(/rupture/);
    const f = inStock(g, 'food'); expect(quote(g, T0, { lines: [{ offerId: f.id, qty: 0 }] }).msg).toMatch(/invalide/); expect(quote(g, T0, { lines: [{ offerId: f.id, qty: f.stock + 1 }] }).msg).toMatch(/en stock seulement/);
    const salt = c.find((o) => o.kind === 'fish' && o.water === 'salt' && o.stock > 0)!; expect(quote(g, T0, { lines: [{ offerId: salt.id, qty: 1 }], tank: t }).msg).toMatch(/ne vit pas/);
    const fish = inStock(g, 'fish'); expect(quote(g, T0, { lines: [{ offerId: fish.id, qty: 1 }] }).msg).toMatch(/aquarium/);
    g.money = 1; expect(placeOrder(g, T0, { lines: [{ offerId: f.id, qty: 1 }] }).msg).toMatch(/Il manque/);
    g.money = 1e4; const full = f.stock; expect(placeOrder(g, T0, { lines: [{ offerId: f.id, qty: full }] }).ok).toBe(true); expect(placeOrder(g, T0, { lines: [{ offerId: f.id, qty: 1 }] }).msg).toMatch(/rupture/);
  });
  it('port gratuit au-dessus du seuil, express plus rapide et plus cher', () => {
    const { g } = setup(); g.money = 1e5; const o = catalogue(g, T0).filter((x) => x.kind === 'food' && x.stock >= 2)[0];
    const small = quote(g, T0, { lines: [{ offerId: o.id, qty: 1 }] }); const exp = quote(g, T0, { lines: [{ offerId: o.id, qty: 1 }], express: true });
    expect(exp.hours).toBeLessThan(small.hours); expect(exp.shipping).toBeGreaterThan(small.shipping);
    const { g: g2, t: t2 } = setup(); g2.money = 1e5; const big = catalogue(g2, T0).find((x) => x.kind === 'fish' && x.water === 'fresh' && x.price * x.stock >= SHIPPING.freeOver)!;
    const qty = Math.min(big.stock, Math.ceil(SHIPPING.freeOver / big.price)); const q = quote(g2, T0, { lines: [{ offerId: big.id, qty }], tank: t2 });
    expect(q.goods).toBeGreaterThanOrEqual(SHIPPING.freeOver); expect(q.shipping).toBe(0);
  });
  it('les commandes survivent à l’export/import de la partie', () => {
    const { g } = setup(); const o = inStock(g, 'food'); placeOrder(g, T0, { lines: [{ offerId: o.id, qty: 1 }] });
    const r = importFile(exportFile(g)); expect(r.ok && r.game.orders!.length).toBe(1);
  });
});

import { installFromDepot } from './commerce';
describe('matériel, plantes et décor par commande', () => {
  const offer = (g: Game, kind: string, f: (o: ReturnType<typeof catalogue>[0]) => boolean = () => true) => catalogue(g, T0).find((o) => o.kind === kind && o.stock >= 2 && o.lvl <= 99 && f(o))!;
  it('le catalogue propose matériel, plantes et décor (une offre par taille) aux prix des données du jeu', () => {
    const { g } = setup(); const c = catalogue(g, T0);
    expect(c.filter((o) => o.kind === 'equip').length).toBeGreaterThan(10); expect(c.filter((o) => o.kind === 'plant').length).toBeGreaterThan(5);
    const sizes = c.filter((o) => o.kind === 'hard' && o.defId === 'dragon'); expect(sizes.map((o) => o.size)).toEqual([0, 1, 2]); expect(sizes[0].base).toBe(8);
  });
  it('commande → colis au dépôt (sans bac) → installation sans second paiement', () => {
    const { g, t } = setup(); g.money = 5000;
    const eq = offer(g, 'equip', (o) => o.defId === 'heater300' || o.water !== 'salt'); const pl = offer(g, 'plant', (o) => o.water === 'fresh'); const hd = offer(g, 'hard', (o) => o.water !== 'salt' && o.size === 0);
    const r = placeOrder(g, T0, { lines: [{ offerId: eq.id, qty: 1 }, { offerId: pl.id, qty: 2 }, { offerId: hd.id, qty: 1 }] }); expect(r.ok).toBe(true);
    const n0 = t.items.length; expect(g.depot ?? []).toHaveLength(0);
    simulate(g, 5 * 3600, T0, false); expect(g.orders![0].status).toBe('livree'); expect(g.depot).toHaveLength(3); expect(t.items.length).toBe(n0);
    const money = g.money; const spent = g.ledger.spent;
    for (let i = g.depot!.length - 1; i >= 0; i--) { const d = g.depot![i]; const k = d.qty; for (let j = 0; j < k; j++) expect(installFromDepot(g, t, i).ok || d.kind === 'equip').toBe(true); }
    expect(g.money).toBe(money); expect(g.ledger.spent).toBe(spent); expect(t.items.length).toBeGreaterThan(n0);
  });
  it('un refus d’installation (mauvaise eau, doublon) laisse le colis intact', () => {
    const { g, t } = setup(); g.money = 5000; const e = catalogue(g, T0).find((o) => o.kind === 'equip' && o.defId === 'ato' && o.stock >= 2) ?? catalogue(g, T0).find((o) => o.kind === 'equip' && o.stock >= 2)!;
    placeOrder(g, T0, { lines: [{ offerId: e.id, qty: 2 }] }); simulate(g, 6 * 3600, T0, false); expect(g.depot![0].qty).toBe(2);
    expect(installFromDepot(g, t, 0).ok).toBe(true); expect(g.depot![0]?.qty ?? 0).toBe(1);
    const second = installFromDepot(g, t, 0); if (!second.ok) expect(g.depot![0].qty).toBe(1); else expect(g.depot?.[0]?.qty ?? 0).toBe(0);
    expect(installFromDepot(g, t, 9).ok).toBe(false);
  });
  it('le dépôt survit à l’export/import', () => {
    const { g } = setup(); g.money = 5000; const e = offer(g, 'plant', (o) => o.water === 'fresh'); placeOrder(g, T0, { lines: [{ offerId: e.id, qty: 1 }] }); simulate(g, 6 * 3600, T0, false);
    const r = importFile(exportFile(g)); expect(r.ok && r.game.depot!.length).toBe(1);
  });
});

import { SUPPLIERS, supplierById, dayIndex } from './commerce';
describe('deuxième fournisseur : PlantFish', () => {
  it('assortiment spécialisé : plantes, décor, éclairage et CO₂, engrais — ni poissons ni nourriture', () => {
    const { g } = setup(); const c = catalogue(g, T0, 'plantfish'); const kinds = new Set(c.map((o) => o.kind));
    expect([...kinds].sort()).toEqual(['consumable', 'equip', 'hard', 'plant', 'substrate']);
    expect(c.filter((o) => o.kind === 'equip').every((o) => /led_|co2/.test(o.defId))).toBe(true); expect(c.filter((o) => o.kind === 'consumable').every((o) => o.defId === 'fert')).toBe(true);
    expect(c.every((o) => o.id.startsWith('pf:') && o.supplier === 'plantfish')).toBe(true); expect(catalogue(g, T0).every((o) => o.supplier === 'fishland' && !o.id.startsWith('pf:'))).toBe(true);
  });
  it('prix du spécialiste plus bas sur son métier, port plus élevé, seuil de gratuité plus bas, délai plus long', () => {
    const { g } = setup(); const fl = catalogue(g, T0).find((o) => o.id === 'plant:anubias')!, pf = catalogue(g, T0, 'plantfish').find((o) => o.id === 'pf:plant:anubias')!;
    expect(pf.base).toBeLessThan(fl.base); expect(supplierById('plantfish').fee).toBeGreaterThan(supplierById('fishland').fee); expect(supplierById('plantfish').freeOver).toBeLessThan(supplierById('fishland').freeOver);
    const ofl = catalogue(g, T0).find((o) => o.kind === 'plant' && o.stock > 0)!; const opf = catalogue(g, T0, 'plantfish').find((o) => o.kind === 'plant' && o.stock > 0)!;
    const qf = quote(g, T0, { lines: [{ offerId: ofl.id, qty: 1 }] }), qp = quote(g, T0, { lines: [{ offerId: opf.id, qty: 1 }], supplier: 'plantfish' });
    expect(qf.ok && qp.ok).toBe(true); expect(qp.hours).toBeGreaterThan(qf.hours); expect(qp.shipping).toBeGreaterThan(qf.shipping);
  });
  it('un article d’un fournisseur est introuvable chez l’autre ; stocks indépendants ; la commande retient son fournisseur', () => {
    const { g } = setup(); const o = catalogue(g, T0, 'plantfish').find((x) => x.kind === 'plant' && x.stock >= 2)!;
    expect(quote(g, T0, { lines: [{ offerId: o.id, qty: 1 }] }).msg).toMatch(/inconnu/);
    const flBefore = catalogue(g, T0).find((x) => x.id === 'plant:anubias')!.stock; const r = placeOrder(g, T0, { lines: [{ offerId: o.id, qty: 1 }], supplier: 'plantfish' });
    expect(r.ok).toBe(true); expect(r.order!.supplier).toBe('plantfish'); expect(catalogue(g, T0).find((x) => x.id === 'plant:anubias')!.stock).toBe(flBefore);
    simulate(g, 6 * 3600, T0, false); expect(g.orders![0].status).toBe('livree'); expect(g.depot!.some((d) => d.kind === 'plant')).toBe(true);
  });
  it('jour d’arrivage : pas de rupture et stocks élargis sur la catégorie d’arrivage, signalés', () => {
    const { g } = setup(); const sup = supplierById('plantfish'); let t = T0; while (dayIndex(t) % 7 !== sup.arrivalDow) t += 86_400_000;
    const arr = catalogue(g, t, 'plantfish').filter((o) => o.kind === 'plant'); expect(arr.every((o) => o.arrival && o.stock > 0)).toBe(true);
    const normal = catalogue(g, t + 86_400_000, 'plantfish').filter((o) => o.kind === 'plant'); expect(normal.every((o) => !o.arrival)).toBe(true);
    const avg = (l: typeof arr) => l.reduce((s, o) => s + o.stock, 0) / l.length; expect(avg(arr)).toBeGreaterThan(avg(normal));
    expect(SUPPLIERS.map((s) => s.id)).toEqual(["fishland", "plantfish", "reefland", "lebonfish"]);
  });
});

describe('troisième fournisseur : ReefLand', () => {
  it('spécialiste eau de mer : aucun produit d’eau douce ; ni plantes ni décor ; pas de coraux (inexistants)', () => {
    const { g } = setup(); const c = catalogue(g, T0, 'reefland');
    expect(c.length).toBeGreaterThan(10); expect(c.every((o) => o.supplier === 'reefland' && o.id.startsWith('rl:'))).toBe(true);
    expect(c.every((o) => o.water !== 'fresh')).toBe(true);
    const kinds = new Set(c.map((o) => o.kind)); expect(kinds.has('plant')).toBe(false); expect(kinds.has('hard')).toBe(false); expect(kinds.has('fish')).toBe(true);
    expect(c.filter((o) => o.kind === 'fish').every((o) => o.water === 'salt')).toBe(true);
    expect(c.filter((o) => o.kind === 'equip').every((o) => /skimmer|led_|chiller|pump|wave|probe|ato|ro|uv/.test(o.defId))).toBe(true);
    expect(c.some((o) => o.kind !== 'substrate' && /coral|corail/i.test(o.defId + o.name))).toBe(false);   // le corail concassé est un substrat, pas un corail vivant
  });
  it('poissons marins moins chers que chez FishLand, port plus élevé, délai plus long ; les catalogues restent séparés', () => {
    const { g } = setup(); const fl = catalogue(g, T0).find((o) => o.id === 'fish:clown')!, rl = catalogue(g, T0, 'reefland').find((o) => o.id === 'rl:fish:clown')!;
    expect(rl.base).toBeLessThan(fl.base); expect(supplierById('reefland').fee).toBeGreaterThan(supplierById('fishland').fee); expect(supplierById('reefland').extraH).toBeGreaterThan(0);
    expect(catalogue(g, T0).every((o) => !o.id.startsWith('rl:'))).toBe(true); expect(catalogue(g, T0, 'plantfish').every((o) => !o.id.startsWith('rl:'))).toBe(true);
  });
  it('un article ReefLand se commande chez ReefLand et reste introuvable chez FishLand', () => {
    const { g } = setup(); const o = catalogue(g, T0, 'reefland').find((x) => x.kind === 'consumable' && x.stock >= 1)!;
    expect(quote(g, T0, { lines: [{ offerId: o.id, qty: 1 }], supplier: 'reefland' }).ok).toBe(true);
    expect(quote(g, T0, { lines: [{ offerId: o.id, qty: 1 }] }).ok).toBe(false);
  });
});

describe('occasion : LeBonFish', () => {
  const DAY = 86_400_000;
  const scan = (g: Game, days: number) => { const out: ReturnType<typeof catalogue> = []; for (let d = 0; d < days; d++) out.push(...catalogue(g, T0 + d * DAY, 'lebonfish')); return out; };
  it('annonces du jour : déterministes, une pièce chacune, moins chères que le neuf, jamais de plantes ni de décor', () => {
    const { g } = setup(); const a = catalogue(g, T0, 'lebonfish'); expect(JSON.stringify(a)).toBe(JSON.stringify(catalogue(g, T0 + 3 * HOUR, 'lebonfish')));
    expect(a.length).toBeGreaterThan(2); expect(a.every((o) => o.supplier === 'lebonfish' && o.id.startsWith('lb:') && o.stock === 1 && !!o.used)).toBe(true);
    expect(a.every((o) => o.kind === 'fish' || o.kind === 'equip')).toBe(true); expect(a.every((o) => o.price < o.base)).toBe(true);
    expect(JSON.stringify(catalogue(g, T0 + DAY, 'lebonfish'))).not.toBe(JSON.stringify(a));
  });
  it('les vendeurs peu fiables ont plus de pannes cachées et minimisent l’usure ; les sérieux disent vrai (sur 200 jours)', () => {
    const { g } = setup(); const eq = scan(g, 200).filter((o) => o.kind === 'equip' && o.used!.wear != null);
    const lo = eq.filter((o) => sellerReliability(o.used!.seller) < 0.3), hi = eq.filter((o) => sellerReliability(o.used!.seller) > 0.6);
    expect(lo.length).toBeGreaterThan(20); expect(hi.length).toBeGreaterThan(20);
    const rate = (l: typeof eq) => l.filter((o) => o.used!.defect).length / l.length; expect(rate(lo)).toBeGreaterThan(rate(hi));
    const said = (o: (typeof eq)[0]) => Number(/≈ (\d+) %/.exec(o.used!.claim)?.[1]) / 100;
    const gap = (l: typeof eq) => l.reduce((s, o) => s + (o.used!.wear! - said(o)), 0) / l.length;
    expect(gap(lo)).toBeGreaterThan(0.1); expect(Math.abs(gap(hi))).toBeLessThan(0.06);
  });
  it('la note ne dit pas tout : elle monte avec la fiabilité sans la révéler exactement', () => {
    const { g } = setup(); const l = scan(g, 120); const bySeller = new Map(l.map((o) => [o.used!.seller, o.used!.rating]));
    const pts = [...bySeller].map(([n, r]) => [sellerReliability(n), r]); const lo = pts.filter((p) => p[0] < 0.3), hi = pts.filter((p) => p[0] > 0.7);
    const avg = (a: number[][]) => a.reduce((s, p) => s + p[1], 0) / a.length; expect(avg(hi)).toBeGreaterThan(avg(lo)); expect(pts.every((p) => p[1] >= 2.4 && p[1] <= 5)).toBe(true);
  });
  it('un appareil acheté en panne arrive en panne, avec l’usure réelle ; un poisson porteur arrive porteur', () => {
    const { g, t } = setup(); g.money = 1e6;
    let dayEq = -1, dayFish = -1; for (let d = 0; d < 400 && (dayEq < 0 || dayFish < 0); d++) { const c = catalogue(g, T0 + d * DAY, 'lebonfish');
      if (dayEq < 0 && c.some((o) => o.kind === 'equip' && o.used!.defect && o.water !== 'salt')) dayEq = d; if (dayFish < 0 && c.some((o) => o.kind === 'fish' && o.used!.carrier && o.water !== 'salt')) dayFish = d; }
    expect(dayEq).toBeGreaterThanOrEqual(0); expect(dayFish).toBeGreaterThanOrEqual(0);
    const now = T0 + dayEq * DAY; const e = catalogue(g, now, 'lebonfish').find((o) => o.kind === 'equip' && o.used!.defect && o.water !== 'salt')!;
    const r = placeOrder(g, now, { lines: [{ offerId: e.id, qty: 1 }], tank: t, supplier: 'lebonfish' }); expect(r.ok).toBe(true);
    simulate(g, 24 * 3600, now, false); expect(g.depot!.some((x) => x.used?.defect)).toBe(true);
    const idx = g.depot!.findIndex((x) => x.defId === e.defId && x.used); const ins = installFromDepot(g, t, idx); expect(ins.ok).toBe(true);
    const item = t.items.find((i) => i.kind === 'equip' && i.def === e.defId)!; expect(item.eq!.broken).toBe(e.used!.defect); expect(item.eq!.wear).toBeCloseTo(e.used!.wear!, 5);
    const nowF = T0 + dayFish * DAY; const f = catalogue(g, nowF, 'lebonfish').find((o) => o.kind === 'fish' && o.used!.carrier && o.water !== 'salt')!; const n0 = t.fish.length;
    expect(placeOrder(g, nowF, { lines: [{ offerId: f.id, qty: 1 }], tank: t, supplier: 'lebonfish' }).ok).toBe(true); simulate(g, 24 * 3600, nowF, false);
    expect(t.fish.length).toBeGreaterThan(n0); expect(t.fish[t.fish.length - 1].carrier).toBe(true);
  });
  it('une pièce d’occasion ne se vend qu’une fois', () => {
    const { g, t } = setup(); const o = catalogue(g, T0, 'lebonfish').find((x) => x.kind === 'equip' && x.water !== 'salt')!; g.money = 1e6;
    expect(placeOrder(g, T0, { lines: [{ offerId: o.id, qty: 1 }], tank: t, supplier: 'lebonfish' }).ok).toBe(true);
    expect(placeOrder(g, T0, { lines: [{ offerId: o.id, qty: 1 }], tank: t, supplier: 'lebonfish' }).ok).toBe(false);
  });
});

describe('substrats commandés', () => {
  const DAYMS = 86_400_000;
  const emptyTank = () => { const g = newGameEmpty({ capital: 3000 }); g.settings.unlockAll = true; buyTank(g, { model: 'std250', name: 'Bac', waterType: 'fresh' }); return { g, t: activeTank(g) }; };
  it('catalogue : FishLand propose tous les substrats du bon type d’eau, PlantFish les sols d’eau douce, ReefLand ceux de la mer ; sac de 10 L moins cher que l’achat immédiat', () => {
    const { g } = emptyTank(); const fl = catalogue(g, T0).filter((o) => o.kind === 'substrate'); expect(fl.length).toBe(5);
    const q = fl.find((o) => o.defId === 'quartz')!; expect(q.base).toBeCloseTo(1.1 * SUB_BAG_L * SUB_ORDER_FACTOR, 2); expect(q.unit).toMatch(/10 L/);
    expect(catalogue(g, T0, 'plantfish').filter((o) => o.kind === 'substrate').map((o) => o.defId).sort()).toEqual(['aquasoil', 'gravel', 'quartz']);
    const rl = catalogue(g, T0, 'reefland').filter((o) => o.kind === 'substrate'); expect(rl.map((o) => o.defId).sort()).toEqual(['aragonite', 'coral']); expect(rl.every((o) => o.water !== 'fresh')).toBe(true);
  });
  it('commande → livraison en litres dans le stock → installation qui consomme le stock d’abord et ne facture que le complément', () => {
    const { g, t } = emptyTank(); g.money = 5000; let day = 0; let o = catalogue(g, T0, 'fishland').find((x) => x.defId === 'quartz' && x.kind === 'substrate')!;
    while (o.stock < 3 && day < 30) { day++; o = catalogue(g, T0 + day * DAYMS, 'fishland').find((x) => x.defId === 'quartz' && x.kind === 'substrate')!; } const now = T0 + day * DAYMS;
    expect(placeOrder(g, now, { lines: [{ offerId: o.id, qty: 3 }] }).ok).toBe(true); simulate(g, 12 * 3600, now, false); expect(g.inv[subKey('quartz')]).toBe(30);
    const m0 = g.money; const r = installSubstrate(g, t, 'quartz', 5, 0.5); expect(r.ok).toBe(true);
    const L = t.substrate!.liters; expect(L).toBeGreaterThan(30); expect(g.inv[subKey('quartz')]).toBe(0); expect(m0 - g.money).toBeCloseTo((L - 30) * 1.1, 1); expect(r.msg).toMatch(/stock livré/);
  });
  it('stock suffisant : installation gratuite, le reste du stock demeure ; sans stock : comportement inchangé', () => {
    const { g, t } = emptyTank(); g.money = 5000; g.inv[subKey('gravel')] = 500; const m0 = g.money; expect(installSubstrate(g, t, 'gravel', 2, 0.2).ok).toBe(true);
    expect(g.money).toBe(m0); expect(g.inv[subKey('gravel')]).toBeCloseTo(500 - t.substrate!.liters, 3);
    const b = emptyTank(); const m1 = b.g.money; expect(installSubstrate(b.g, b.t, 'quartz', 2, 0.2).ok).toBe(true); expect(m1 - b.g.money).toBeCloseTo(b.t.substrate!.liters * 1.1, 2);
  });
});

describe('réputation du joueur-vendeur et achats d’occasion', () => {
  const withRep = (g: Game, stars: number, n: number) => { g.rep = Array.from({ length: n }, (_, i) => ({ t: T0 + i, stars, sp: 'neon', note: '' })); };
  it('sans avis ou avec moins de 3 avis : aucun effet', () => {
    const { g } = setup(); const base = JSON.stringify(catalogue(g, T0, 'lebonfish')); withRep(g, 5, 2); expect(JSON.stringify(catalogue(g, T0, 'lebonfish'))).toBe(base);
  });
  it('une bonne note baisse les prix (≤ 6 %) et augmente le nombre d’annonces ; une mauvaise fait l’inverse', () => {
    const { g } = setup(); let nb = 0, ng = 0, nm = 0, pb = 0, pg = 0, pm = 0, cnt = 0;
    for (let d = 0; d < 30; d++) { const now = T0 + d * 86_400_000;
      g.rep = []; const base = catalogue(g, now, 'lebonfish'); withRep(g, 5, 10); const good = catalogue(g, now, 'lebonfish'); withRep(g, 2, 10); const bad = catalogue(g, now, 'lebonfish');
      nb += base.length; ng += good.length; nm += bad.length;
      for (const o of good) { const b = base.find((x) => x.id === o.id); if (b) { pg += o.price / b.price; cnt++; const bo = bad.find((x) => x.id === o.id); if (bo) { pm += bo.price / b.price; pb += 1; } } } }
    expect(ng).toBeGreaterThan(nb); expect(nm).toBeLessThan(nb);
    expect(pg / cnt).toBeLessThan(1); expect(pg / cnt).toBeGreaterThan(0.93); expect(pm / pb).toBeGreaterThan(1); expect(pm / pb).toBeLessThan(1.07);
  });
  it('la fiabilité cachée du vendeur, les défauts et le texte des annonces ne changent pas avec la note', () => {
    const { g } = setup(); const strip = (l: ReturnType<typeof catalogue>) => l.map((o) => ({ id: o.id, u: o.used && { s: o.used.seller, d: o.used.defect, c: o.used.carrier, w: o.used.wear, claim: o.used.claim } }));
    g.rep = []; const base = strip(catalogue(g, T0 + 86_400_000 * 3, 'lebonfish')); withRep(g, 5, 10); const good = strip(catalogue(g, T0 + 86_400_000 * 3, 'lebonfish'));
    for (const o of good) { const b = base.find((x) => x.id === o.id); if (b) expect(o.u).toEqual(b.u); }
  });
});
