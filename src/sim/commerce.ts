// Catalogue commun, commandes et livraisons. UN SEUL catalogue, UNE SEULE économie : tout passe par g.money, g.inv et les mêmes fonctions du moteur
// (buyFish pour les animaux). Les sites fictifs ne sont que des vitrines de ce module (règle d'architecture du Master Prompt V3.0, §55).
// ⚠ Les délais, frais, stocks et promotions ci-dessous sont des PARAMÈTRES DE CONCEPTION, pas des observations du marché réel : à équilibrer.
//   Stocks et promotions sont tirés d'une graine par jour (identiques pour tous les sites et rechargements d'une même journée).
import type { Game, Order, OrderLine, Tank } from '../core/types';
import { CONSUMABLES, EQUIPMENT, FOODS } from '../data/equipment';
import { HARDSCAPE, PLANTS } from '../data/materials';
import { SPECIES } from '../data/species';
import { uid } from '../core/util';
import { addEquipment, addHardscape, addPlant, buyFish, hasUnlocked, spend } from './game';
import { PART_RATIO, repairWithPart } from './service';
import { logTo } from './step';

export const HOUR = 3_600_000;
/** Heures RÉELLES de livraison par type de produit (le jeu court plus vite que le temps réel). */
export const DELIVERY_H = { fish: 2, food: 1, consumable: 1, plant: 2, hard: 3, equip: 4, part: 3 } as const;
export const SHIPPING = { fee: 4.9, freeOver: 60, expressFee: 6, expressFactor: 0.25, shipFraction: 0.25 } as const;
export const SUPPLIER = 'fishland';

/** Fournisseurs fictifs. Même catalogue de données, mais assortiment, prix, frais, délais et jour d'arrivage propres.
 *  ⚠ Tous ces chiffres sont des PARAMÈTRES DE CONCEPTION (pas des observations de marché) : leur but est de créer un vrai choix
 *  (le spécialiste est moins cher et mieux approvisionné sur son métier, mais plus lent et plus cher au port), à équilibrer. */
export interface Supplier { id: string; name: string; kinds: OrderLine['kind'][]; waters?: ('fresh' | 'salt')[]; eqKinds?: string[]; consGroups?: string[]; price: Partial<Record<OrderLine['kind'], number>>; fee: number; freeOver: number; extraH: number; arrivalDow: number; arrivalKinds: OrderLine['kind'][]; prefix: string }
export const SUPPLIERS: Supplier[] = [
  { id: 'fishland', name: 'FishLand', kinds: ['fish', 'food', 'consumable', 'equip', 'part', 'plant', 'hard'], price: {}, fee: 4.9, freeOver: 60, extraH: 0, arrivalDow: 4, arrivalKinds: ['fish'], prefix: '' },
  { id: 'plantfish', name: 'PlantFish', kinds: ['plant', 'hard', 'equip', 'consumable'], eqKinds: ['light', 'co2'], consGroups: ['engrais'], price: { plant: 0.9, hard: 0.95, equip: 1, consumable: 0.95 }, fee: 6.9, freeOver: 45, extraH: 1, arrivalDow: 2, arrivalKinds: ['plant'], prefix: 'pf:' },
  // ReefLand : spécialiste de l'eau de mer (poissons, sel, tests, écumeur, éclairage récif…). Pas de coraux : ils n'existent pas encore dans le jeu.
  { id: 'reefland', name: 'ReefLand', kinds: ['fish', 'food', 'consumable', 'equip'], waters: ['salt'], eqKinds: ['skimmer', 'light', 'chiller', 'pump', 'probe', 'ato', 'ro', 'uv'], price: { fish: 0.92, consumable: 0.95, food: 1.05, equip: 1.03 }, fee: 7.9, freeOver: 90, extraH: 2, arrivalDow: 5, arrivalKinds: ['fish'], prefix: 'rl:' },
];
export const supplierById = (id: string) => SUPPLIERS.find((s) => s.id === id) ?? SUPPLIERS[0];

export interface Offer { id: string; kind: OrderLine['kind']; defId: string; name: string; base: number; price: number; promo: number; stock: number; unit: string; water?: 'fresh' | 'salt'; lvl: number; size?: number; supplier: string; arrival?: boolean }

const DAYMS = 86_400_000;
export const dayIndex = (now: number) => Math.floor(now / DAYMS);
function hash(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0; }
const r2 = (x: number) => Math.round(x * 100) / 100;

function market(g: Game, now: number) { const d = dayIndex(now); if (!g.market || g.market.day !== d) g.market = { day: d, sold: {} }; return g.market; }

/** Catalogue du jour (même pour tous les sites). `now` fixe la journée, donc stocks et promotions. */
export function catalogue(g: Game, now: number, supplierId: string = SUPPLIER): Offer[] {
  const sup = supplierById(supplierId); const m = market(g, now); const day = dayIndex(now); const out: Offer[] = []; const arrivalDay = day % 7 === sup.arrivalDow;
  type Cfg = { rupt: number; min: number; span: number };
  const FISH: Cfg = { rupt: 7, min: 3, span: 10 }, SMALL: Cfg = { rupt: 3, min: 12, span: 20 }, PLANT: Cfg = { rupt: 5, min: 6, span: 10 }, GEAR: Cfg = { rupt: 8, min: 2, span: 6 }, HARD: Cfg = { rupt: 8, min: 2, span: 5 }, SMALLPARTS: Cfg = { rupt: 6, min: 3, span: 6 };
  const push = (rawId: string, kind: Offer['kind'], defId: string, name: string, base0: number, unit: string, lvl: number, water: Offer['water'], cfg0: Cfg, size?: number) => {
    if (!sup.kinds.includes(kind)) return;
    if (sup.waters && water && !sup.waters.includes(water)) return;   // spécialiste d'un type d'eau : ni poissons ni produits de l'autre
    const id = sup.prefix + rawId; const base = r2(base0 * (sup.price[kind] ?? 1));
    const arrival = arrivalDay && sup.arrivalKinds.includes(kind);
    const cfg: Cfg = arrival ? { rupt: 0, min: Math.ceil(cfg0.min * 1.5), span: Math.ceil(cfg0.span * 1.5) } : cfg0;   // jour d'arrivage : pas de rupture, stock élargi
    const h = hash(`${sup.id}|${day}|${id}`); const rupture = h % 100 < cfg.rupt;
    const stock0 = rupture ? 0 : cfg.min + ((h >>> 8) % cfg.span);
    const h2 = hash(`promo|${sup.id}|${day}|${id}`); const promo = h2 % 100 < 12 ? (10 + ((h2 >>> 8) % 16)) / 100 : 0;
    out.push({ id, kind, defId, name, base, price: r2(base * (1 - promo)), promo, stock: Math.max(0, stock0 - (m.sold[id] ?? 0)), unit, water, lvl, size, supplier: sup.id, arrival: arrival || undefined });
  };
  const w = (x: string | undefined): Offer['water'] => (x === 'fresh' || x === 'salt' ? x : undefined);
  for (const s of SPECIES) push(`fish:${s.id}`, 'fish', s.id, s.fr, s.price, 'poisson', s.lvl, s.water, FISH);
  for (const f of FOODS) push(`food:${f.id}`, 'food', f.id, f.fr, f.price, `${f.pkg} g`, 1, undefined, SMALL);
  for (const c of CONSUMABLES) if (!sup.consGroups || sup.consGroups.includes(c.group)) push(`cons:${c.id}`, 'consumable', c.id, c.fr, c.price, `${c.qty} ${c.unit}`, c.lvl, w(c.water), SMALL);
  for (const e of EQUIPMENT) if (!sup.eqKinds || sup.eqKinds.includes(e.kind)) push(`eq:${e.id}`, 'equip', e.id, e.fr, e.price, 'pièce', e.lvl, w(e.water), GEAR);
  for (const e of EQUIPMENT) push(`part:${e.id}`, 'part', e.id, `Pièce de rechange — ${e.fr}`, r2(e.price * PART_RATIO), 'pièce', e.lvl, w(e.water), SMALLPARTS);
  for (const p of PLANTS) push(`plant:${p.id}`, 'plant', p.id, p.fr, p.price, 'plant', p.lvl, w(p.water), PLANT);
  for (const h of HARDSCAPE) h.sizes.forEach((sz, i) => push(`hard:${h.id}:${i}`, 'hard', h.id, `${h.fr} (${sz.label.toLowerCase()})`, sz.price, 'pièce', h.lvl, w(h.water), HARD, i));
  return out;
}

export interface Quote { ok: boolean; msg: string; goods: number; shipping: number; total: number; hours: number; lines: OrderLine[] }
export function quote(g: Game, now: number, req: { lines: { offerId: string; qty: number }[]; tank?: Tank; express?: boolean; supplier?: string }): Quote {
  const bad = (msg: string): Quote => ({ ok: false, msg, goods: 0, shipping: 0, total: 0, hours: 0, lines: [] });
  if (!req.lines.length) return bad('Le panier est vide.');
  const sup = supplierById(req.supplier ?? SUPPLIER); const cat = new Map(catalogue(g, now, sup.id).map((o) => [o.id, o])); const lines: OrderLine[] = []; let goods = 0; let hours = 0; const seen = new Set<string>();
  for (const l of req.lines) {
    const o = cat.get(l.offerId); if (!o) return bad('Produit inconnu.');
    if (seen.has(l.offerId)) return bad('Produit en double dans le panier.'); seen.add(l.offerId);
    if (!Number.isInteger(l.qty) || l.qty < 1 || l.qty > 50) return bad(`Quantité invalide pour ${o.name} (1 à 50).`);
    if (!hasUnlocked(g, o.lvl)) return bad(`${o.name} : débloqué au niveau ${o.lvl}.`);
    if (o.stock <= 0) return bad(`${o.name} : en rupture de stock aujourd’hui.`);
    if (l.qty > o.stock) return bad(`${o.name} : ${o.stock} en stock seulement.`);
    if (o.kind === 'fish') {
      if (!req.tank) return bad('Choisissez l’aquarium de livraison.');
      if (o.water && o.water !== req.tank.waterType) return bad(`${o.name} ne vit pas en eau ${req.tank.waterType === 'salt' ? 'de mer' : 'douce'} : « ${req.tank.name} » n’est pas adapté.`);
    }
    goods += o.price * l.qty; hours = Math.max(hours, DELIVERY_H[o.kind]); lines.push({ offerId: o.id, kind: o.kind, defId: o.defId, name: o.name, qty: l.qty, unit: o.price, size: o.size });
  }
  goods = r2(goods); const express = !!req.express;
  const shipping = r2((goods >= sup.freeOver ? 0 : sup.fee) + (express ? SHIPPING.expressFee : 0));
  return { ok: true, msg: '', goods, shipping, total: r2(goods + shipping), hours: (hours + sup.extraH) * (express ? SHIPPING.expressFactor : 1), lines };
}

export function placeOrder(g: Game, now: number, req: { lines: { offerId: string; qty: number }[]; tank?: Tank; express?: boolean; acclimate?: boolean; supplier?: string }): { ok: boolean; msg: string; order?: Order } {
  const q = quote(g, now, req); if (!q.ok) return { ok: false, msg: q.msg };
  if (g.money < q.total) return { ok: false, msg: `Il manque ${r2(q.total - g.money)} €.` };
  spend(g, q.total); const m = market(g, now); for (const l of q.lines) m.sold[l.offerId] = (m.sold[l.offerId] ?? 0) + l.qty;
  const eta = now + q.hours * HOUR;
  const o: Order = { id: uid('cmd'), supplier: supplierById(req.supplier ?? SUPPLIER).id, tank: req.tank?.id, acclimate: req.acclimate !== false, lines: q.lines, goods: q.goods, shipping: q.shipping, express: !!req.express, placed: now, shipAt: now + (eta - now) * SHIPPING.shipFraction, eta, status: 'commandee' };
  (g.orders = g.orders ?? []).push(o);
  logTo(g, 'info', `Commande ${o.id.slice(-5)} confirmée (${q.total.toFixed(2)} € dont ${q.shipping.toFixed(2)} € de port) : livraison prévue dans ${q.hours >= 1 ? `${q.hours.toFixed(q.hours % 1 ? 1 : 0)} h` : `${Math.round(q.hours * 60)} min`} (temps réel).`, req.tank, now);
  return { ok: true, msg: `Commande confirmée : ${q.total.toFixed(2)} €.`, order: o };
}

const refund = (g: Game, x: number) => { g.money += x; g.ledger.spent = Math.max(0, g.ledger.spent - x); };
export function cancelOrder(g: Game, id: string, now: number): { ok: boolean; msg: string } {
  const o = g.orders?.find((x) => x.id === id); if (!o) return { ok: false, msg: 'Commande introuvable.' };
  if (o.status !== 'commandee') return { ok: false, msg: 'Le colis est déjà expédié : annulation impossible.' };
  refund(g, o.goods + o.shipping); o.status = 'annulee'; o.note = 'Annulée avant expédition : remboursée en totalité.';
  const m = g.market; if (m && m.day === dayIndex(o.placed)) for (const l of o.lines) m.sold[l.offerId] = Math.max(0, (m.sold[l.offerId] ?? 0) - l.qty);
  logTo(g, 'info', `Commande ${o.id.slice(-5)} annulée avant expédition : remboursée.`, g.tanks.find((t) => t.id === o.tank), now);
  return { ok: true, msg: 'Commande annulée et remboursée.' };
}

/** Fait avancer les commandes jusqu'à `now` (appelée par simulate : fonctionne aussi après une absence). */
export function processOrders(g: Game, now: number) {
  if (!g.orders?.length) return;
  for (const o of g.orders) {
    if (o.status === 'commandee' && now >= o.shipAt) { o.status = 'expediee'; logTo(g, 'info', `Commande ${o.id.slice(-5)} expédiée.`, g.tanks.find((t) => t.id === o.tank), o.shipAt); }
    if (o.status !== 'expediee' || now < o.eta) continue;
    const t = g.tanks.find((x) => x.id === o.tank); const notes: string[] = []; let returned = 0;
    for (const l of o.lines) {
      if (l.kind === 'fish') {
        const r = t && t.filled ? buyFish(g, t, l.defId, l.qty, o.acclimate !== false, true) : { ok: false, msg: t ? `« ${t.name} » n’est pas rempli d’eau` : 'aquarium introuvable' };
        if (!r.ok) { const v = l.unit * l.qty; refund(g, v); returned += v; notes.push(`${l.qty} × ${l.name} renvoyé(s) au fournisseur et remboursé(s) (${r.msg.replace(/\.$/, '')})`); }
      } else if (l.kind === 'equip' || l.kind === 'plant' || l.kind === 'hard' || l.kind === 'part') {
        const d = (g.depot = g.depot ?? []); const ex = d.find((x) => x.kind === l.kind && x.defId === l.defId && x.size === l.size);
        if (ex) ex.qty += l.qty; else d.push({ kind: l.kind, defId: l.defId, size: l.size, name: l.name, qty: l.qty });
      } else {
        const f = FOODS.find((x) => x.id === l.defId); const c = CONSUMABLES.find((x) => x.id === l.defId); const per = f ? f.pkg : c ? c.qty : 0;
        g.inv[l.defId] = (g.inv[l.defId] ?? 0) + per * l.qty;
      }
    }
    o.status = returned >= o.goods - 1e-9 ? 'retournee' : 'livree'; o.note = notes.join(' ; ') || undefined;
    logTo(g, returned ? 'warn' : 'good', `Commande ${o.id.slice(-5)} ${returned ? 'livrée avec problème' : 'livrée'}${notes.length ? ` : ${notes.join(' ; ')}` : ''}.`, t, o.eta);
  }
  const fin = g.orders.filter((o) => o.status === 'livree' || o.status === 'annulee' || o.status === 'retournee');
  if (fin.length > 40) { const drop = new Set(fin.slice(0, fin.length - 40).map((o) => o.id)); g.orders = g.orders.filter((o) => !drop.has(o.id)); }
}

/** Installe un colis du dépôt dans un bac, avec les règles normales du moteur (compatibilité, substrat, doublons). Un refus laisse le colis intact. */
export function installFromDepot(g: Game, t: Tank, index: number): { ok: boolean; msg: string } {
  const it = g.depot?.[index]; if (!it || it.qty < 1) return { ok: false, msg: 'Colis introuvable.' };
  if (it.kind === 'part') { const r = repairWithPart(g, t, it.defId); if (r.ok && --it.qty < 1) g.depot!.splice(index, 1); return r; }
  const r = it.kind === 'equip' ? addEquipment(g, t, it.defId, true) : it.kind === 'plant' ? addPlant(g, t, it.defId, true) : addHardscape(g, t, it.defId, it.size ?? 0, true);
  if (r.ok && --it.qty < 1) g.depot!.splice(index, 1);
  return r;
}
