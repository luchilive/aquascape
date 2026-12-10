// Garantie, SAV et pièces détachées (proposition 40 du Master Prompt V3.0).
// Chaque appareil installé porte une référence et une date d'installation (heures de bac). En cas de panne : diagnostic, réparation personnelle
// (immédiate, déjà dans game.ts), pièce de rechange commandée (délai de livraison), ou retour au fournisseur (gratuit sous garantie, payant sinon, délai réel).
// ⚠ Durée de garantie, ratios de prix et délais sont des PARAMÈTRES DE CONCEPTION, non observés sur le marché réel. Les anciennes parties n'ont pas de date
//   d'installation : leur garantie est « inconnue » (jamais inventée).
import type { EquipState, Game, PlacedItem, Tank, Ticket } from '../core/types';
import { eqById } from '../data/equipment';
import { uid } from '../core/util';
import { logTo } from './step';
import { spend, canAfford } from './game';
import { markDirty } from './tank';

export const HOUR = 3_600_000;
/** Garantie : 365 jours de bac (heures de simulation du bac, pas heures réelles). */
export const WARRANTY_H = 365 * 24;
export const PART_RATIO = 0.18;        // prix d'une pièce de rechange / prix de l'appareil
export const SELF_REPAIR_RATIO = 0.35; // réparation personnelle immédiate (déjà dans game.ts)
export const SAV_PAID_RATIO = 0.25;    // retour SAV hors garantie
export const SAV_DELAY_H = 6;          // heures réelles aller-retour
export const PART_WEAR = 0.3;          // usure après pose d'une pièce (la réparation personnelle laisse jusqu'à 0,4)

export type Warranty = { state: 'sous' | 'hors' | 'inconnue'; daysLeft: number };
export function warrantyOf(t: Tank, st: EquipState): Warranty {
  if (st.boughtH == null) return { state: 'inconnue', daysLeft: 0 };
  const left = WARRANTY_H - (t.gameH - st.boughtH);
  return left > 0 ? { state: 'sous', daysLeft: Math.ceil(left / 24) } : { state: 'hors', daysLeft: 0 };
}
export function diagnostic(st: EquipState): string {
  if (st.sav) return 'Chez le fournisseur (dossier SAV en cours).';
  if (st.broken === 'dead') return 'Ne fonctionne plus : à réparer ou à remplacer.';
  if (st.broken === 'stuck') return 'Bloqué en marche (chauffage) : risque de surchauffe, à débrancher et à réparer.';
  if (st.wear > 0.8) return 'Très usé : une panne est probable, un entretien est conseillé.';
  return 'Aucune panne constatée.';
}
export function repairOptions(g: Game, t: Tank, it: PlacedItem) {
  const d = eqById(it.def), st = it.eq!; const w = warrantyOf(t, st);
  const parts = (g.depot ?? []).find((x) => x.kind === 'part' && x.defId === it.def)?.qty ?? 0;
  return { warranty: w, selfRepair: Math.round(d.price * SELF_REPAIR_RATIO * 100) / 100, part: Math.round(d.price * PART_RATIO * 100) / 100, partsInDepot: parts, sav: w.state === 'sous' ? 0 : Math.round(d.price * SAV_PAID_RATIO * 100) / 100, savHours: SAV_DELAY_H };
}

/** Pose d'une pièce du dépôt sur un appareil en panne de ce bac (le premier compatible, hors SAV). */
export function repairWithPart(g: Game, t: Tank, defId: string): { ok: boolean; msg: string } {
  const it = t.items.find((i) => i.kind === 'equip' && i.def === defId && i.eq?.broken && !i.eq.sav);
  if (!it) return { ok: false, msg: `Aucun appareil « ${eqById(defId).fr} » en panne dans ce bac : la pièce reste au dépôt.` };
  const st = it.eq!; st.broken = null; st.hours = 0; st.wear = Math.min(st.wear, PART_WEAR); markDirty(t);
  const m = `${eqById(defId).fr} remis en état avec une pièce de rechange.`; logTo(g, 'good', m, t); return { ok: true, msg: m };
}

/** Retour au fournisseur : l'appareil quitte le bac (hors service) jusqu'au retour ; gratuit sous garantie, payant sinon. */
export function sendToSav(g: Game, t: Tank, uidv: string, now = Date.now()): { ok: boolean; msg: string } {
  const it = t.items.find((i) => i.uid === uidv && i.kind === 'equip'); if (!it?.eq) return { ok: false, msg: 'Appareil introuvable.' };
  if (it.eq.sav) return { ok: false, msg: 'Déjà chez le SAV.' };
  if (!it.eq.broken) return { ok: false, msg: 'Le SAV ne reprend que les appareils en panne.' };
  const d = eqById(it.def); const w = warrantyOf(t, it.eq); const cost = w.state === 'sous' ? 0 : Math.round(d.price * SAV_PAID_RATIO * 100) / 100;
  if (cost > 0 && !canAfford(g, cost)) return { ok: false, msg: `Il manque ${(cost - g.money).toFixed(2)} €.` };
  if (cost > 0) spend(g, cost);
  const tk: Ticket = { id: uid('sav'), tank: t.id, uid: uidv, defId: it.def, name: d.fr, warranty: w.state === 'sous', cost, placed: now, eta: now + SAV_DELAY_H * HOUR, status: 'en_cours' };
  (g.tickets = g.tickets ?? []).push(tk); it.eq.sav = tk.id; it.eq.broken = 'dead'; it.eq.on = false; markDirty(t);
  const m = `${d.fr} renvoyé au SAV (${w.state === 'sous' ? 'sous garantie : gratuit' : w.state === 'hors' ? `hors garantie : ${cost.toFixed(2)} €` : `garantie inconnue : ${cost.toFixed(2)} €`}) — retour dans ${SAV_DELAY_H} h (temps réel).`;
  logTo(g, 'info', m, t, now); return { ok: true, msg: m };
}

/** Avance les dossiers SAV (appelée par simulate : fonctionne aussi après une absence). */
export function processService(g: Game, now: number) {
  for (const tk of g.tickets ?? []) {
    if (tk.status !== 'en_cours' || now < tk.eta) continue;
    const t = g.tanks.find((x) => x.id === tk.tank); const it = t?.items.find((i) => i.uid === tk.uid);
    if (!t || !it?.eq || it.eq.sav !== tk.id) {   // l'appareil a été retiré du bac pendant le SAV : le fournisseur rembourse ce qui a été payé
      tk.status = 'annule'; tk.note = 'Appareil retiré du bac pendant le SAV : dossier clos, frais remboursés.'; if (tk.cost > 0) { g.money += tk.cost; g.ledger.spent = Math.max(0, g.ledger.spent - tk.cost); }
      logTo(g, 'info', `SAV ${tk.name} : ${tk.note}`, t, tk.eta); continue;
    }
    const st = it.eq; st.sav = undefined; st.broken = null; st.hours = 0; st.wear = tk.warranty ? 0 : PART_WEAR; st.on = true; markDirty(t);
    tk.status = 'termine'; tk.note = tk.warranty ? 'Remplacé sous garantie.' : 'Réparé.';
    logTo(g, 'good', `SAV ${tk.name} : de retour (${tk.note.toLowerCase().replace(/\.$/, '')}).`, t, tk.eta);
  }
  if (g.tickets && g.tickets.length > 40) g.tickets = g.tickets.filter((x) => x.status === 'en_cours').concat(g.tickets.filter((x) => x.status !== 'en_cours').slice(-30));
}
