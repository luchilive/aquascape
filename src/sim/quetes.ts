// Missions quotidiennes, hebdomadaires, mensuelles et mission de lancement.
// Principes : (1) la progression se lit uniquement dans des compteurs d'ACTES RÉELS du joueur (g.learned) ou dans l'état de la partie, jamais dans un compteur propre aux missions ;
// (2) la sélection du jour/semaine/mois est déterministe (graine = clé de la période) : tout le monde a les mêmes, un rechargement ne les change pas ;
// (3) la récompense est de l'XP ET de l'argent (décision de Lucas, 13 déc. : le jeu est trop dur sans revenu ; la vente de poissons et de boutures reste l'autre source) ; XP et cibles sont des PARAMÈTRES DE CONCEPTION à équilibrer ;
// (4) une mission n'est proposée que si elle est faisable dans la partie (ex. nourrir : il faut des poissons).
import type { Game, QuetePeriode, Serie, Tank } from '../core/types';
import { awardXP, earn } from './game';
import { logTo } from './step';
import { guideSteps } from '../proto/guide';
import { eqById } from '../data/equipment';

export type Per = 'd' | 'w' | 'm';
export const PER_LABEL: Record<Per, string> = { d: 'Quotidiennes', w: 'Hebdomadaires', m: 'Mensuelles' };
export const PER_XP: Record<Per, number> = { d: 5, w: 20, m: 60 };
/** Argent versé par mission réussie (€) : PARAMÈTRES DE CONCEPTION, à équilibrer (3 quotidiennes ≈ 45 €/jour). */
export const PER_EUR: Record<Per, number> = { d: 15, w: 60, m: 180 };
export const LANCEMENT_EUR = 250, LANCEMENT_ETAPE_EUR = 25, SERIE_EUR_PAR_XP = 3;
export const PER_COUNT: Record<Per, number> = { d: 3, w: 3, m: 2 };

const pad = (n: number) => String(n).padStart(2, '0');
/** Clé et fin de période, en heure locale. Semaine = ISO (lundi → dimanche). */
export function periodOf(per: Per, now: number): { key: string; start: number; end: number } {
  const d = new Date(now); const y = d.getFullYear(), mo = d.getMonth(), da = d.getDate();
  if (per === 'd') return { key: `${y}-${pad(mo + 1)}-${pad(da)}`, start: new Date(y, mo, da).getTime(), end: new Date(y, mo, da + 1).getTime() };
  if (per === 'm') return { key: `${y}-${pad(mo + 1)}`, start: new Date(y, mo, 1).getTime(), end: new Date(y, mo + 1, 1).getTime() };
  const dow = (d.getDay() + 6) % 7; const mon = new Date(y, mo, da - dow); const thu = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 3);   // jeudi de la semaine ISO
  const jan1 = new Date(thu.getFullYear(), 0, 1); const wk = Math.floor((thu.getTime() - jan1.getTime()) / 86_400_000 / 7) + 1;
  return { key: `${thu.getFullYear()}-S${pad(wk)}`, start: mon.getTime(), end: new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 7).getTime() };
}

interface Def { id: string; titre: string; pourquoi: string; metric: string; target: Partial<Record<Per, number>>; needs?: (t: Tank) => boolean; state?: (g: Game) => number }
const hasFish = (t: Tank) => t.fish.some((f) => f.state !== 'dead');
const hasPlants = (t: Tank) => t.items.some((i) => i.kind === 'plant');
const hasGear = (t: Tank) => t.items.some((i) => i.kind === 'equip' && eqById(i.def).mtbf < 1e8);
const filled = (t: Tank) => t.filled;
const DEFS: Def[] = [
  { id: 'feed', titre: 'Nourrir les poissons', pourquoi: 'Des repas réguliers et mesurés valent mieux qu’un gros repas.', metric: 'feed', target: { d: 2, w: 10, m: 40 }, needs: hasFish },
  { id: 'test', titre: 'Tester l’eau', pourquoi: 'Seuls vos tests montrent l’état chimique de l’eau.', metric: 'tests', target: { d: 2, w: 6, m: 20 }, needs: filled },
  { id: 'wc', titre: 'Changer l’eau', pourquoi: 'Souvent et peu : un petit changement régulier garde l’eau stable.', metric: 'wc', target: { d: 1, w: 2, m: 8 }, needs: filled },
  { id: 'siphon', titre: 'Siphonner le fond', pourquoi: 'Les déchets du fond nourrissent les algues.', metric: 'siphon', target: { d: 1, w: 2, m: 6 }, needs: filled },
  { id: 'glass', titre: 'Nettoyer les vitres', pourquoi: 'Le film d’algues se retire avant qu’il ne s’installe.', metric: 'glass', target: { d: 1, w: 2, m: 6 }, needs: filled },
  { id: 'trim', titre: 'Tailler les plantes', pourquoi: 'Une plante taillée repart mieux et ne prive pas ses voisines de lumière.', metric: 'trim', target: { d: 1, w: 2, m: 4 }, needs: hasPlants },
  { id: 'service', titre: 'Entretenir un appareil', pourquoi: 'Un filtre ou une pompe entretenu tombe moins souvent en panne.', metric: 'service', target: { d: 1, w: 1, m: 3 }, needs: hasGear },
  { id: 'stable', titre: 'Garder une eau stable (jours de suite)', pourquoi: 'La stabilité compte plus que la valeur exacte de chaque paramètre.', metric: 'stable', target: { m: 14 }, needs: filled, state: (g) => Math.max(0, ...g.tanks.map((t) => t.stats.stableDays)) },
  { id: 'clean', titre: 'Tenir le bac propre (jours de suite)', pourquoi: 'Un bac propre résiste mieux aux à-coups.', metric: 'clean', target: { w: 5 }, needs: filled, state: (g) => Math.max(0, ...g.tanks.map((t) => t.stats.cleanDays)) },
];

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const COUNTERS = ['feed', 'tests', 'wc', 'siphon', 'glass', 'trim', 'service'];
const snapshot = (g: Game) => Object.fromEntries(COUNTERS.map((k) => [k, g.learned[k] ?? 0]));

export interface Quete { id: string; titre: string; pourquoi: string; per: Per; val: number; cible: number; fait: boolean; xp: number; eur: number; etat: boolean }
/** Missions d'une période pour le bac actif : déterministes (graine = clé de période), filtrées par faisabilité. */
export function questsOf(g: Game, t: Tank | undefined, per: Per, now = Date.now()): Quete[] {
  const p = periodOf(per, now); const q = g.quetes?.[per]; const base = q && q.key === p.key ? q.base : snapshot(g); const done = q && q.key === p.key ? q.done : [];
  if (!t) return [];
  const pool = DEFS.filter((d) => d.target[per] !== undefined && (!d.needs || d.needs(t)));
  const picked = pool.map((d) => ({ d, k: hash(`${p.key}|${per}|${d.id}`) })).sort((a, b) => a.k - b.k).slice(0, PER_COUNT[per]).map((x) => x.d);
  return picked.map((d) => {
    const cible = d.target[per]!; const val = d.state ? d.state(g) : Math.max(0, (g.learned[d.metric] ?? 0) - (base[d.metric] ?? 0));
    const id = `${per}:${d.id}`; return { id, titre: d.titre, pourquoi: d.pourquoi, per, val: Math.min(val, cible), cible, fait: val >= cible || done.includes(id), xp: PER_XP[per], eur: PER_EUR[per], etat: !!d.state };
  });
}

/** Ouvre les périodes qui ont changé et récompense (XP, une seule fois) les missions terminées. À appeler régulièrement. Renvoie les missions récompensées. */
export function tickQuetes(g: Game, now = Date.now()): Quete[] {
  g.quetes = g.quetes ?? {}; const rewarded: Quete[] = []; const t = g.tanks.find((x) => x.id === g.active) ?? g.tanks[0];
  for (const per of ['d', 'w', 'm'] as Per[]) {
    const p = periodOf(per, now); let q = g.quetes[per];
    if (!q || q.key !== p.key) { q = { key: p.key, base: snapshot(g), done: [] } as QuetePeriode; g.quetes[per] = q; }
    const qs = questsOf(g, t, per, now);
    for (const m of qs) if (m.fait && !q.done.includes(m.id)) { q.done.push(m.id); awardXP(g, m.xp, `Mission : ${m.titre}`); earn(g, m.eur); logTo(g, 'good', `+${m.eur} € — mission accomplie`); rewarded.push(m); }
    if (per === 'd' && qs.length > 0 && qs.every((m) => q.done.includes(m.id))) creditSerie(g, p.key);
  }
  return rewarded;
}

// ───────── Série de jours (motivation, pas pression)
// Une série compte les jours où TOUTES les missions quotidiennes sont terminées. Elle pardonne : un « joker » couvre un jour de repos (1 au départ, +1 tous les 7 jours de série, 2 au plus).
// Rien n'est perdu à la rupture sauf la série elle-même ; les paliers donnent un peu d'XP (aucun argent : pas d'économie parallèle). Valeurs = PARAMÈTRES DE CONCEPTION.
// Le mode vacances n'est volontairement pas relié à la série (décision de Lucas) : seuls les jokers couvrent une absence ; le panneau « Mode vacances » l'indique au joueur.
export const SERIE_PALIERS: Record<number, number> = { 3: 10, 7: 25, 14: 50, 30: 120, 60: 250, 100: 400 };
export const JOKERS_MAX = 2;
const dayNum = (key: string) => { const [y, m, d] = key.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86_400_000); };

/** Crédite le jour `key` (appelé quand toutes les missions du jour sont faites). Sans effet s'il l'est déjà. Renvoie l'XP de palier éventuel. */
export function creditSerie(g: Game, key: string): number {
  g.quetes = g.quetes ?? {}; const s: Serie = (g.quetes.serie = g.quetes.serie ?? { n: 0, best: 0, jokers: 1, day: '' });
  if (s.day === key) return 0;
  const gap = s.day ? dayNum(key) - dayNum(s.day) - 1 : 0;
  if (!s.day || gap < 0) s.n = 1; else if (gap === 0) s.n += 1; else if (gap <= s.jokers) { s.jokers -= gap; s.n += 1; } else { s.n = 1; }
  s.day = key; s.best = Math.max(s.best, s.n);
  if (s.n % 7 === 0) s.jokers = Math.min(JOKERS_MAX, s.jokers + 1);
  const xp = SERIE_PALIERS[s.n] ?? 0; if (xp) { awardXP(g, xp, `Série de ${s.n} jours`); earn(g, xp * SERIE_EUR_PAR_XP); logTo(g, 'good', `+${xp * SERIE_EUR_PAR_XP} € — série de ${s.n} jours`); }
  return xp;
}
export interface SerieInfo { n: number; best: number; jokers: number; etat: 'aucune' | 'faite' | 'a-poursuivre' | 'joker' | 'rompue'; prochain?: { jours: number; xp: number } }
/** Série telle que le joueur la voit à l'instant `now` (une série dont les jours manqués dépassent les jokers est affichée comme rompue). */
export function serieInfo(g: Game, now = Date.now()): SerieInfo {
  const s = g.quetes?.serie; if (!s || !s.day) return { n: 0, best: s?.best ?? 0, jokers: s?.jokers ?? 1, etat: 'aucune' };
  const gap = dayNum(periodOf('d', now).key) - dayNum(s.day);   // 0 = déjà créditée aujourd'hui
  const etat: SerieInfo['etat'] = gap <= 0 ? 'faite' : gap === 1 ? 'a-poursuivre' : gap - 1 <= s.jokers ? 'joker' : 'rompue';
  const n = etat === 'rompue' ? 0 : s.n; const nxt = Object.keys(SERIE_PALIERS).map(Number).find((k) => k > n);
  return { n, best: s.best, jokers: s.jokers, etat, prochain: nxt ? { jours: nxt - n, xp: SERIE_PALIERS[nxt] } : undefined };
}

export interface Lancement { id: string; titre: string; pourquoi: string; fait: boolean; ou: string; optionnel: boolean }
/** Mission de lancement : partir de zéro (sol, pierres, matériel, eau, mise en marche, mesures, premiers poissons). Lue dans l'état du bac, jamais dans les valeurs internes. */
export function lancement(g: Game, t: Tank): Lancement[] {
  const base = guideSteps(g, t).filter((s) => s.id !== 'entretien');
  const out: Lancement[] = []; const deco = t.items.some((i) => i.kind === 'rock' || i.kind === 'wood'); const plants = t.items.some((i) => i.kind === 'plant');
  for (const s of base) {
    out.push({ id: s.id, titre: s.titre, pourquoi: s.pourquoi, fait: s.etat === 'fait', ou: s.ou, optionnel: s.etat === 'conseil' });
    if (s.id === 'sol') { out.push({ id: 'pierres', titre: 'Poser des pierres ou des racines', pourquoi: 'Le décor crée des cachettes et des territoires : des poissons qui se cachent sont des poissons moins stressés. Posez-le avant de remplir.', fait: deco, ou: 'sol', optionnel: false }); out.push({ id: 'plantes', titre: 'Planter (facultatif mais conseillé)', pourquoi: 'Les plantes boivent les nitrates et concurrencent les algues.', fait: plants, ou: 'internet', optionnel: true }); }
  }
  return out;
}
export const lancementFini = (g: Game, t: Tank) => lancement(g, t).filter((s) => !s.optionnel).every((s) => s.fait);
/** Récompenses de la mission de lancement : 25 € par étape obligatoire réussie (une seule fois chacune), puis XP et 250 € à la fin. Les parties où le lancement est déjà soldé ne reçoivent rien de rétroactif. */
export function tickLancement(g: Game, t: Tank): boolean {
  g.quetes = g.quetes ?? {}; if (g.quetes.lancement) return false; let changed = false;
  const paid = (g.quetes.lancementPaid = g.quetes.lancementPaid ?? []);
  for (const s of lancement(g, t)) if (s.fait && !s.optionnel && !paid.includes(s.id)) { paid.push(s.id); earn(g, LANCEMENT_ETAPE_EUR); logTo(g, 'good', `+${LANCEMENT_ETAPE_EUR} € — étape réussie : ${s.titre}`); changed = true; }
  if (!lancementFini(g, t)) return changed;
  g.quetes.lancement = true; awardXP(g, 40, 'Mission de lancement accomplie'); earn(g, LANCEMENT_EUR); logTo(g, 'good', `+${LANCEMENT_EUR} € — mission de lancement accomplie`); return true;
}
