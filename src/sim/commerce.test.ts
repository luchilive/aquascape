import { describe, it, expect } from 'vitest';
import { newGameEmpty, buyTank, installSubstrate, buyStock, fillTank, activeTank, simulate, exportFile, importFile } from './game';
import { cancelOrder, catalogue, DELIVERY_H, HOUR, placeOrder, quote, SHIPPING } from './commerce';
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
