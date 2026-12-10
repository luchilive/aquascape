// Missions quotidiennes, hebdomadaires, mensuelles et mission de lancement.
// Principes : (1) la progression se lit uniquement dans des compteurs d'ACTES RÉELS du joueur (g.learned) ou dans l'état de la partie, jamais dans un compteur propre aux missions ;
// (2) la sélection du jour/semaine/mois est déterministe (graine = clé de la période) : tout le monde a les mêmes, un rechargement ne les change pas ;
// (3) la récompense est uniquement de l'XP (pas d'argent : aucune économie parallèle, le jeu ne donne pas de revenu passif) ; XP et cibles sont des PARAMÈTRES DE CONCEPTION à équilibrer ;
// (4) une mission n'est proposée que si elle est faisable dans la partie (ex. nourrir : il faut des poissons).
import type { Game, QuetePeriode, Tank } from '../core/types';
import { awardXP } from './game';
import { guideSteps } from '../proto/guide';
import { eqById } from '../data/equipment';

export type Per = 'd' | 'w' | 'm';
export const PER_LABEL: Record<Per, string> = { d: 'Quotidiennes', w: 'Hebdomadaires', m: 'Mensuelles' };
export const PER_XP: Record<Per, number> = { d: 5, w: 20, m: 60 };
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

export interface Quete { id: string; titre: string; pourquoi: string; per: Per; val: number; cible: number; fait: boolean; xp: number; etat: boolean }
/** Missions d'une période pour le bac actif : déterministes (graine = clé de période), filtrées par faisabilité. */
export function questsOf(g: Game, t: Tank | undefined, per: Per, now = Date.now()): Quete[] {
  const p = periodOf(per, now); const q = g.quetes?.[per]; const base = q && q.key === p.key ? q.base : snapshot(g); const done = q && q.key === p.key ? q.done : [];
  if (!t) return [];
  const pool = DEFS.filter((d) => d.target[per] !== undefined && (!d.needs || d.needs(t)));
  const picked = pool.map((d) => ({ d, k: hash(`${p.key}|${per}|${d.id}`) })).sort((a, b) => a.k - b.k).slice(0, PER_COUNT[per]).map((x) => x.d);
  return picked.map((d) => {
    const cible = d.target[per]!; const val = d.state ? d.state(g) : Math.max(0, (g.learned[d.metric] ?? 0) - (base[d.metric] ?? 0));
    const id = `${per}:${d.id}`; return { id, titre: d.titre, pourquoi: d.pourquoi, per, val: Math.min(val, cible), cible, fait: val >= cible || done.includes(id), xp: PER_XP[per], etat: !!d.state };
  });
}

/** Ouvre les périodes qui ont changé et récompense (XP, une seule fois) les missions terminées. À appeler régulièrement. Renvoie les missions récompensées. */
export function tickQuetes(g: Game, now = Date.now()): Quete[] {
  g.quetes = g.quetes ?? {}; const rewarded: Quete[] = []; const t = g.tanks.find((x) => x.id === g.active) ?? g.tanks[0];
  for (const per of ['d', 'w', 'm'] as Per[]) {
    const p = periodOf(per, now); let q = g.quetes[per];
    if (!q || q.key !== p.key) { q = { key: p.key, base: snapshot(g), done: [] } as QuetePeriode; g.quetes[per] = q; }
    for (const m of questsOf(g, t, per, now)) if (m.fait && !q.done.includes(m.id)) { q.done.push(m.id); awardXP(g, m.xp, `Mission : ${m.titre}`); rewarded.push(m); }
  }
  return rewarded;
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
/** Récompense unique de la mission de lancement (XP). */
export function tickLancement(g: Game, t: Tank): boolean {
  g.quetes = g.quetes ?? {}; if (g.quetes.lancement || !lancementFini(g, t)) return false; g.quetes.lancement = true; awardXP(g, 40, 'Mission de lancement accomplie'); return true;
}
