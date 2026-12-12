// Catalogue commun, commandes et livraisons. UN SEUL catalogue, UNE SEULE économie : tout passe par g.money, g.inv et les mêmes fonctions du moteur
// (buyFish pour les animaux). Les sites fictifs ne sont que des vitrines de ce module (règle d'architecture du Master Prompt V3.0, §55).
// ⚠ Les délais, frais, stocks et promotions ci-dessous sont des PARAMÈTRES DE CONCEPTION, pas des observations du marché réel : à équilibrer.
//   Stocks et promotions sont tirés d'une graine par jour (identiques pour tous les sites et rechargements d'une même journée).
import type { Game, Order, OrderLine, Tank, UsedInfo } from '../core/types';
import { CONSUMABLES, EQUIPMENT, FOODS } from '../data/equipment';
import { HARDSCAPE, PLANTS, SUBSTRATES, kgLabel } from '../data/materials';
import { CORALS, CORAL_FLAGS } from '../data/corals';
import { SPECIES } from '../data/species';
import { uid, fr2 } from '../core/util';
import { addCoral, addEquipment, addHardscape, addPlant, buyFish, hasUnlocked, spend } from './game';
import { PART_RATIO, repairWithPart } from './service';
import { logTo } from './step';
import { reputation } from './reputation';

export const HOUR = 3_600_000;
/** Heures RÉELLES de livraison par type de produit (le jeu court plus vite que le temps réel). */
export const DELIVERY_H = { fish: 2, food: 1, consumable: 1, plant: 2, hard: 3, equip: 4, part: 3, substrate: 5, coral: 3 } as const;
/** Substrat commandé : sacs de 10 L, 8 % moins cher que l'achat immédiat à l'installation (paramètres de conception). Le stock livré est consommé en premier à l'installation (g.inv['sub:<id>'], en litres). */
export const SUB_BAG_L = 10; export const SUB_ORDER_FACTOR = 0.92; export const subKey = (id: string) => 'sub:' + id;
export const SHIPPING = { fee: 4.9, freeOver: 60, expressFee: 6, expressFactor: 0.25, shipFraction: 0.25 } as const;
export const SUPPLIER = 'fishland';

/** Fournisseurs fictifs. Même catalogue de données, mais assortiment, prix, frais, délais et jour d'arrivage propres.
 *  ⚠ Tous ces chiffres sont des PARAMÈTRES DE CONCEPTION (pas des observations de marché) : leur but est de créer un vrai choix
 *  (le spécialiste est moins cher et mieux approvisionné sur son métier, mais plus lent et plus cher au port), à équilibrer. */
export interface Supplier { id: string; name: string; kinds: OrderLine['kind'][]; waters?: ('fresh' | 'salt')[]; subIds?: string[]; eqKinds?: string[]; consGroups?: string[]; price: Partial<Record<OrderLine['kind'], number>>; fee: number; freeOver: number; extraH: number; arrivalDow: number; arrivalKinds: OrderLine['kind'][]; prefix: string;
  /** Provenance sanitaire des poissons vendus : multiplicateur de la probabilité qu'un poisson soit porteur d'un agent pathogène (1 = référence du jeu). PARAMÈTRE DE CONCEPTION, aucune donnée de marché. */
  carrier?: number; health?: string }
export const SUPPLIERS: Supplier[] = [
  { id: 'fishland', name: 'FishLand', carrier: 1, health: 'Grossiste généraliste : arrivages directs, aucun isolement particulier avant la vente.', kinds: ['fish', 'food', 'consumable', 'equip', 'part', 'plant', 'hard', 'substrate'], price: {}, fee: 4.9, freeOver: 60, extraH: 0, arrivalDow: 4, arrivalKinds: ['fish'], prefix: '' },
  { id: 'plantfish', name: 'PlantFish', kinds: ['plant', 'hard', 'equip', 'consumable', 'substrate'], subIds: ['quartz', 'gravel', 'aquasoil'], eqKinds: ['light', 'co2'], consGroups: ['engrais'], price: { plant: 0.9, hard: 0.95, equip: 1, consumable: 0.95, substrate: 0.95 }, fee: 6.9, freeOver: 45, extraH: 1, arrivalDow: 2, arrivalKinds: ['plant'], prefix: 'pf:' },
  // ReefLand : spécialiste de l'eau de mer (poissons, sel, tests, écumeur, éclairage récif…). Pas de coraux : ils n'existent pas encore dans le jeu.
  { id: 'reefland', name: 'ReefLand', carrier: 0.6, health: 'Spécialiste de l’eau de mer : les poissons passent par un bac d’isolement avant la vente (moins de porteurs, mais jamais zéro).', kinds: ['fish', 'food', 'consumable', 'equip', 'substrate', 'coral'], waters: ['salt'], subIds: ['aragonite', 'coral'], eqKinds: ['skimmer', 'light', 'chiller', 'pump', 'probe', 'ato', 'ro', 'uv'], price: { fish: 0.92, consumable: 0.95, food: 1.05, equip: 1.03, substrate: 0.97, coral: 1 }, fee: 7.9, freeOver: 90, extraH: 2, arrivalDow: 5, arrivalKinds: ['fish', 'coral'], prefix: 'rl:' },
  // LeBonFish : petites annonces entre particuliers (occasion). Annonces du jour, une seule pièce chacune, vendu en l'état, sans retour.
  { id: 'lebonfish', name: 'LeBonFish', kinds: ['fish', 'equip'], price: {}, fee: 5.5, freeOver: 1e9, extraH: 8, arrivalDow: -1, arrivalKinds: [], prefix: 'lb:' },
];
export const supplierById = (id: string) => SUPPLIERS.find((s) => s.id === id) ?? SUPPLIERS[0];

export interface Offer { id: string; kind: OrderLine['kind']; defId: string; name: string; base: number; price: number; promo: number; stock: number; unit: string; water?: 'fresh' | 'salt'; lvl: number; size?: number; supplier: string; arrival?: boolean; used?: UsedInfo }

const DAYMS = 86_400_000;
export const dayIndex = (now: number) => Math.floor(now / DAYMS);
function hash(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0; }
const r2 = (x: number) => Math.round(x * 100) / 100;

function market(g: Game, now: number) { const d = dayIndex(now); if (!g.market || g.market.day !== d) g.market = { day: d, sold: {} }; return g.market; }

/** Catalogue du jour (même pour tous les sites). `now` fixe la journée, donc stocks et promotions. */
export function catalogue(g: Game, now: number, supplierId: string = SUPPLIER): Offer[] {
  const sup = supplierById(supplierId); if (sup.id === 'lebonfish') return usedListings(g, now); const m = market(g, now); const day = dayIndex(now); const out: Offer[] = []; const arrivalDay = day % 7 === sup.arrivalDow;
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
  for (const sd of SUBSTRATES) if (!sup.subIds || sup.subIds.includes(sd.id)) push(`sub:${sd.id}`, 'substrate', sd.id, sd.fr, r2(sd.price * SUB_BAG_L * SUB_ORDER_FACTOR), `sac de ${SUB_BAG_L} L`, sd.lvl, w(sd.water === 'both' ? undefined : sd.water), HARD);
  if (CORAL_FLAGS.shop) for (const c of CORALS) if (!CORAL_FLAGS.modeled || CORAL_FLAGS.modeled.includes(c.id)) push(`coral:${c.id}`, 'coral', c.id, `${c.fr} (bouture)`, c.price, 'bouture', c.lvl, 'salt', PLANT);
  for (const p of PLANTS) push(`plant:${p.id}`, 'plant', p.id, p.fr, p.price, 'plant', p.lvl, w(p.water), PLANT);
  for (const h of HARDSCAPE) h.sizes.forEach((sz, i) => push(`hard:${h.id}:${i}`, 'hard', h.id, `${h.fr} (${sz.label.toLowerCase()}, ${kgLabel(sz.mass)})`, sz.price, 'pièce', h.lvl, w(h.water), HARD, i));
  return out;
}


// ───────── Occasion (LeBonFish)
/** Vendeurs fictifs (pseudonymes inventés). Leur fiabilité est fixe (tirée de leur nom) : c'est un PARAMÈTRE DE CONCEPTION, jamais affichée telle quelle — le joueur ne voit que la note et le texte de l'annonce. */
const SELLERS = ['Marc_Récif', 'Aqua_Léa', 'Pierre83', 'Nano_Jo', 'Mme Garrigue', 'Tonton Cichlidé', 'Sam_Plantes', 'Karine & les killis', 'DiscusFan75', 'Le_Vieux_Bac', 'Yann Marin', 'Lucie_Guppy', 'Dr Écumeur', 'Zébulon'];
export const sellerReliability = (name: string) => (hash('seller|' + name) % 1000) / 1000;
const u01 = (key: string) => (hash(key) % 10000) / 10000;

/** Effet de la note du joueur-vendeur sur ce qu'on lui propose en occasion. ⚠ PARAMÈTRES DE CONCEPTION (non observés sur un vrai marché) :
 *  à partir de 3 avis, chaque étoile au-dessus de 3,5 baisse les prix de 4 % (plafonné à ±6 %) et augmente de 10 % le nombre d'annonces du jour (plafonné à ±15 %).
 *  Avant 3 avis ou sans avis : aucun effet. La fiabilité cachée des vendeurs et les défauts des annonces ne changent JAMAIS avec la note. */
export function repStanding(g: Game): { stars: number | null; n: number; active: boolean; price: number; avail: number } {
  const r = reputation(g); const active = r.stars != null && r.n >= 3; const d = active ? (r.stars as number) - 3.5 : 0;
  return { stars: r.stars, n: r.n, active, price: Math.min(1.06, Math.max(0.94, 1 - 0.04 * d)), avail: Math.min(1.15, Math.max(0.85, 1 + 0.1 * d)) };
}

function usedListings(g: Game, now: number): Offer[] {
  const rs = repStanding(g); const m = market(g, now); const day = dayIndex(now); const out: Offer[] = [];
  const mk = (rawId: string, kind: 'fish' | 'equip', defId: string, name: string, base: number, price: number, unit: string, lvl: number, water: Offer['water'], used: UsedInfo) => {
    const id = 'lb:' + rawId; out.push({ id, kind, defId, name, base: r2(base), price: r2(Math.max(0.5, price * rs.price)), promo: 0, stock: Math.max(0, 1 - (m.sold[id] ?? 0)), unit, water, lvl, supplier: 'lebonfish', used });
  };
  const seller = (key: string) => { const name = SELLERS[hash('who|' + key) % SELLERS.length]; const r = sellerReliability(name); const sales = 3 + (hash('n|' + name) % 70);
    const rating = Math.min(5, Math.max(2.4, 2.6 + 2.4 * r + (u01('rt|' + name) - 0.5) * 0.7)); return { name, r, sales, rating: Math.round(rating * 10) / 10 }; };
  for (const e of EQUIPMENT) {
    const key = `${day}|eq|${e.id}`; if (u01('has|' + key) > 0.2 * rs.avail || e.price < 20) continue;
    const sl = seller(key); const wear = 0.08 + 0.72 * u01('wear|' + key); const hours = Math.round(wear * 9000 * (0.7 + 0.6 * u01('h|' + key)));
    const pDefect = Math.min(0.6, 0.03 + 0.5 * (1 - sl.r) * (0.3 + wear)); const defect = u01('def|' + key) < pDefect ? (u01('dk|' + key) < 0.6 ? 'dead' as const : 'stuck' as const) : undefined;
    // ce que dit l'annonce : un vendeur sérieux dit vrai (et avoue la panne) ; un vendeur peu fiable minimise l'usure et ne parle pas de la panne
    const says = sl.r > 0.6 ? wear + (u01('s1|' + key) - 0.5) * 0.1 : sl.r > 0.3 ? wear - u01('s2|' + key) * 0.15 : wear - 0.1 - u01('s3|' + key) * 0.25;
    const avowed = defect && sl.r > 0.6 && u01('av|' + key) < 0.7;
    const pct = Math.round(Math.max(0, Math.min(1, says)) * 100);
    const claim = avowed ? `En panne, vendu pour pièces. Usure réelle ≈ ${Math.round(wear * 100)} %.` : `Fonctionne très bien, usure estimée ≈ ${pct} % (${Math.round(hours / 24 / 30)} mois d'usage). Vendu en l'état.`;
    const price = avowed ? e.price * 0.15 : e.price * (1 - wear * 0.85) * 0.85 * (0.9 + 0.2 * u01('pr|' + key));
    mk(`eq:${e.id}:${day}`, 'equip', e.id, `${e.fr} (occasion)`, e.price, price, 'pièce', e.lvl, e.water === 'both' ? undefined : e.water, { seller: sl.name, rating: sl.rating, sales: sl.sales, claim, wear, hours, defect });
  }
  for (const sp of SPECIES) {
    if (sp.invert) continue; const key = `${day}|fish|${sp.id}`; if (u01('has|' + key) > 0.18 * rs.avail) continue;
    const sl = seller(key); const lenFrac = 0.72 + 0.28 * u01('len|' + key); const pCar = Math.min(0.55, 0.08 + 0.4 * (1 - sl.r));
    const carrier = u01('car|' + key) < pCar; const knows = carrier && sl.r > 0.6 && u01('kn|' + key) < 0.5;
    const claim = `${sp.fr} adulte, ≈ ${(sp.adult * lenFrac).toFixed(1)} cm, ${knows ? 'soigné récemment pour une maladie (points blancs), maintenant rétabli' : sl.r > 0.3 ? 'en bonne santé, aucun souci connu' : 'quarantaine faite, aucun souci'}. Cession pour manque de place. Vendu en l'état.`;
    mk(`fish:${sp.id}:${day}`, 'fish', sp.id, `${sp.fr} adulte (occasion)`, sp.price, sp.price * 0.7 * (0.85 + 0.3 * u01('pf|' + key)), 'poisson', sp.lvl, sp.water, { seller: sl.name, rating: sl.rating, sales: sl.sales, claim, carrier, lenFrac });
  }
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
    goods += o.price * l.qty; hours = Math.max(hours, DELIVERY_H[o.kind]); lines.push({ offerId: o.id, kind: o.kind, defId: o.defId, name: o.name, qty: l.qty, unit: o.price, size: o.size, ...(o.used ? { used: o.used } : {}) });
  }
  goods = r2(goods); const express = !!req.express;
  const shipping = r2((goods >= sup.freeOver ? 0 : sup.fee) + (express ? SHIPPING.expressFee : 0));
  return { ok: true, msg: '', goods, shipping, total: r2(goods + shipping), hours: (hours + sup.extraH) * (express ? SHIPPING.expressFactor : 1), lines };
}

export function placeOrder(g: Game, now: number, req: { lines: { offerId: string; qty: number }[]; tank?: Tank; express?: boolean; acclimate?: boolean; supplier?: string }): { ok: boolean; msg: string; order?: Order } {
  const q = quote(g, now, req); if (!q.ok) return { ok: false, msg: q.msg };
  if (g.money < q.total) return { ok: false, msg: `Il manque ${fr2(q.total - g.money)} €.` };
  spend(g, q.total); const m = market(g, now); for (const l of q.lines) m.sold[l.offerId] = (m.sold[l.offerId] ?? 0) + l.qty;
  const eta = now + q.hours * HOUR;
  const o: Order = { id: uid('cmd'), supplier: supplierById(req.supplier ?? SUPPLIER).id, tank: req.tank?.id, acclimate: req.acclimate !== false, lines: q.lines, goods: q.goods, shipping: q.shipping, express: !!req.express, placed: now, shipAt: now + (eta - now) * SHIPPING.shipFraction, eta, status: 'commandee' };
  (g.orders = g.orders ?? []).push(o);
  logTo(g, 'info', `Commande ${o.id.slice(-5)} confirmée (${fr2(q.total)} € dont ${fr2(q.shipping)} € de port) : livraison prévue dans ${q.hours >= 1 ? `${q.hours.toFixed(q.hours % 1 ? 1 : 0)} h` : `${Math.round(q.hours * 60)} min`} (temps réel).`, req.tank, now);
  return { ok: true, msg: `Commande confirmée : ${fr2(q.total)} €.`, order: o };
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
        const r = t && t.filled ? buyFish(g, t, l.defId, l.qty, o.acclimate !== false, true, l.used ? { carrier: l.used.carrier, lenFrac: l.used.lenFrac } : { carrierMul: supplierById(o.supplier).carrier ?? 1 }) : { ok: false, msg: t ? `« ${t.name} » n’est pas rempli d’eau` : 'aquarium introuvable' };
        if (!r.ok) { const v = l.unit * l.qty; refund(g, v); returned += v; notes.push(`${l.qty} × ${l.name} renvoyé(s) au fournisseur et remboursé(s) (${r.msg.replace(/\.$/, '')})`); }
      } else if (l.kind === 'equip' || l.kind === 'plant' || l.kind === 'hard' || l.kind === 'part' || l.kind === 'coral') {
        const d = (g.depot = g.depot ?? []); const ex = l.used ? undefined : d.find((x) => !x.used && x.kind === l.kind && x.defId === l.defId && x.size === l.size);
        if (ex) ex.qty += l.qty; else d.push({ kind: l.kind, defId: l.defId, size: l.size, name: l.name, qty: l.qty, ...(l.used ? { used: l.used } : {}) });
      } else if (l.kind === 'substrate') {
        g.inv[subKey(l.defId)] = (g.inv[subKey(l.defId)] ?? 0) + SUB_BAG_L * l.qty;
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
export function installFromDepot(g: Game, t: Tank, index: number, opts?: { rock?: string }): { ok: boolean; msg: string } {
  const it = g.depot?.[index]; if (!it || it.qty < 1) return { ok: false, msg: 'Colis introuvable.' };
  if (it.kind === 'part') { const r = repairWithPart(g, t, it.defId); if (r.ok && --it.qty < 1) g.depot!.splice(index, 1); return r; }
  const r = it.kind === 'equip' ? addEquipment(g, t, it.defId, true) : it.kind === 'plant' ? addPlant(g, t, it.defId, true) : it.kind === 'coral' ? addCoral(g, t, it.defId, true, opts?.rock) : addHardscape(g, t, it.defId, it.size ?? 0, true);
  if (r.ok && it.used && it.kind === 'equip') { const added = [...t.items].reverse().find((i) => i.kind === 'equip' && i.def === it.defId && i.eq); if (added?.eq) { added.eq.wear = it.used.wear ?? added.eq.wear; added.eq.hours = it.used.hours ?? added.eq.hours; if (it.used.defect) { added.eq.broken = it.used.defect; added.eq.on = false; } } }
  if (r.ok && --it.qty < 1) g.depot!.splice(index, 1);
  return r;
}
