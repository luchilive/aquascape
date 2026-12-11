// Réputation du joueur-vendeur sur LeBonFish (occasion). Pas de seconde économie : l'argent passe par g.money (earn), le poisson sort de son bac à la vente.
// ⚠ Tous les coefficients ci-dessous (marge d'occasion, délais, poids des défauts, effet de la note) sont des PARAMÈTRES DE CONCEPTION, pas des observations de marché.
//   Les acheteurs sont fictifs et leurs décisions sont tirées d'une graine (annonce + date), donc reproductibles.
import type { Fish, Game, Listing, RepEntry, Tank } from '../core/types';
import { speciesById } from '../data/species';
import { uid } from '../core/util';
import { earn } from './game';
import { logTo } from './step';

export const HOUR = 3_600_000;
export const MAX_ACTIVE = 6;
export const QUARANTINE_DAYS = 21;
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0; };
const u01 = (k: string) => (hash(k) % 10000) / 10000;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** Valeur d'occasion « juste » d'un poisson : prix neuf × 0,7, selon la taille atteinte, la santé et le stress. */
export function fairValue(f: Fish): number {
  const s = speciesById(f.sp);
  return Math.max(1, Math.round(s.price * 0.7 * Math.pow(clamp(f.len / s.adult, 0.2, 1.1), 1.2) * clamp(f.health / 100, 0.4, 1) * (1 - clamp(f.stress / 100, 0, 1) * 0.25) * 100) / 100);
}
/** Défauts que le joueur peut voir sur sa fiche (maladie déclarée, santé basse, stress élevé). Le portage d'une maladie reste invisible. */
export function visibleIssues(f: Fish): string[] {
  const out: string[] = []; if (f.disease) out.push('maladie en cours'); if (f.health < 70) out.push(`santé basse (${Math.round(f.health)} %)`); if (f.stress > 60) out.push(`très stressé (${Math.round(f.stress)} %)`); return out;
}
export const quarantineDone = (f: Fish) => (f.quarantineH ?? 0) >= QUARANTINE_DAYS * 24;

/** Note moyenne des 20 derniers avis (null = nouveau vendeur). */
export function reputation(g: Game): { stars: number | null; n: number; last: RepEntry[] } {
  const r = g.rep ?? []; const last = r.slice(-20); return { stars: last.length ? Math.round((last.reduce((a, x) => a + x.stars, 0) / last.length) * 10) / 10 : null, n: r.length, last: r.slice(-5).reverse() };
}
const effStars = (g: Game) => reputation(g).stars ?? 3.5;   // un nouveau vendeur est traité comme moyen

/** Prix maximal qu'un acheteur accepte de payer pour une annonce donnée (hors aléa) : monte avec la note du vendeur. */
export const buyerCeiling = (g: Game, fair: number) => fair * clamp(0.9 + 0.1 * (effStars(g) - 3), 0.7, 1.15);

export function listFish(g: Game, t: Tank, fishId: number, price: number, honest: boolean, now: number): { ok: boolean; msg: string; listing?: Listing } {
  const f = t.fish.find((x) => x.id === fishId); if (!f || f.state === 'dead') return { ok: false, msg: 'Poisson introuvable ou mort.' };
  const ls = (g.listings = g.listings ?? []);
  if (ls.some((l) => l.status === 'active' && l.tank === t.id && l.fishId === fishId)) return { ok: false, msg: 'Ce poisson a déjà une annonce.' };
  if (ls.filter((l) => l.status === 'active').length >= MAX_ACTIVE) return { ok: false, msg: `${MAX_ACTIVE} annonces actives au plus.` };
  if (!(price >= 1 && price <= 5000)) return { ok: false, msg: 'Prix : entre 1 et 5 000 €.' };
  const id = uid('ann'); const wait = (4 + 20 * u01('wait|' + id)) * (1.2 - 0.05 * effStars(g));   // heures réelles
  const l: Listing = { id, tank: t.id, fishId, sp: f.sp, len: f.len, price: Math.round(price * 100) / 100, honest, placed: now, resolveAt: now + wait * HOUR, status: 'active' };
  ls.push(l); logTo(g, 'info', `Annonce publiée : ${speciesById(f.sp).fr} à ${l.price.toFixed(2)} €${honest ? '' : ' (défauts non mentionnés)'}.`, t, now);
  return { ok: true, msg: `Annonce publiée à ${l.price.toFixed(2)} €. Réponse d'un acheteur sous ${Math.round(wait)} h environ (temps réel).`, listing: l };
}
export function cancelListing(g: Game, id: string): { ok: boolean; msg: string } {
  const l = g.listings?.find((x) => x.id === id); if (!l || l.status !== 'active') return { ok: false, msg: 'Annonce introuvable.' };
  l.status = 'annulee'; l.note = 'Retirée par vous.'; return { ok: true, msg: 'Annonce retirée.' };
}

/** Note de l'acheteur : tient compte de la franchise sur les défauts visibles, du portage caché, de la quarantaine et du prix demandé. */
export function buyerRating(f: Fish, l: Listing, fair: number): { stars: number; note: string } {
  let st = 5; const why: string[] = []; const iss = visibleIssues(f);
  if (iss.length) { if (l.honest) { st -= 0.8; why.push(`défauts annoncés (${iss.join(', ')})`); } else { st -= 3.4; why.push(`défauts cachés dans l'annonce : ${iss.join(', ')}`); } }
  if (f.carrier && !quarantineDone(f)) { st -= 1.5; why.push('a contaminé mon bac (porteur non mis en quarantaine)'); }
  else if (f.carrier) { st -= 0.4; why.push('porteur malgré la quarantaine'); }
  else if (quarantineDone(f)) { st += 0.2; why.push('quarantaine de 21 jours faite'); }
  const ratio = l.price / fair; if (ratio > 1.25) { st -= 1; why.push('trop cher pour ce que c’est'); } else if (ratio < 0.85) { st += 0.3; why.push('bon prix'); }
  st += (u01('rt|' + l.id) - 0.5) * 0.6;
  const stars = clamp(Math.round(st * 2) / 2, 1, 5);
  return { stars, note: why.length ? why.join(' ; ') : 'RAS, conforme à l’annonce' };
}

/** Résout les annonces échues (appelée par simulate : fonctionne aussi après une absence). */
export function processListings(g: Game, now: number) {
  if (!g.listings?.length) return;
  for (const l of g.listings) {
    if (l.status !== 'active' || now < l.resolveAt) continue;
    const t = g.tanks.find((x) => x.id === l.tank); const f = t?.fish.find((x) => x.id === l.fishId);
    if (!t || !f || f.state === 'dead') { l.status = 'annulee'; l.note = 'Le poisson n’est plus disponible.'; continue; }
    const fair = fairValue(f); const buyerMax = buyerCeiling(g, fair) * (0.9 + 0.2 * u01('b|' + l.id));
    if (l.price > buyerMax) { l.status = 'expiree'; l.note = 'Aucun acheteur à ce prix.'; logTo(g, 'info', `Annonce ${speciesById(l.sp).fr} : aucun acheteur à ${l.price.toFixed(2)} €.`, t, l.resolveAt); continue; }
    const r = buyerRating(f, l, fair); t.fish = t.fish.filter((x) => x.id !== f.id); earn(g, l.price);
    l.status = 'vendue'; l.rating = r.stars; l.note = r.note; (g.rep = g.rep ?? []).push({ t: l.resolveAt, stars: r.stars, sp: l.sp, note: r.note });
    if (g.rep.length > 60) g.rep.splice(0, g.rep.length - 60);
    logTo(g, r.stars >= 4 ? 'good' : r.stars >= 3 ? 'info' : 'warn', `${speciesById(l.sp).fr} vendu ${l.price.toFixed(2)} € — avis ${r.stars} ★ : ${r.note}.`, t, l.resolveAt);
  }
  const done = g.listings.filter((l) => l.status !== 'active'); if (done.length > 30) { const drop = new Set(done.slice(0, done.length - 30).map((x) => x.id)); g.listings = g.listings.filter((x) => !drop.has(x.id)); }
}
