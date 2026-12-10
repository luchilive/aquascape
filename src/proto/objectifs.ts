// Objectifs de long terme (ex-panneau « Missions » du dock), fusionnés dans le panneau Missions de gauche.
import type { Game, Tank } from '../core/types';
import { awardXP, earn } from '../sim/game';
import { lessons } from './lessons';
export interface M { id: string; t: string; d: string; v: number; goal: number; unit?: string; xp: number; eur: number }
// Récompenses PROPOSÉES (à ajuster) : l'XP fait monter de niveau, l'argent est un bonus modeste.
const REW: Record<string, [number, number]> = { cycle: [60, 50], banc: [40, 30], stable: [80, 60], propre: [50, 40], naissance: [70, 50], commu: [40, 30], jardin: [30, 25], pertes: [60, 40], pop: [100, 80], nitrates: [20, 10] };
export function objectifs(g: Game, t: Tank): M[] {
  const lessonList = g.emptyStart ? lessons(g, t).map((l) => ({ ...l, t: l.t, d: `${l.d} <i>Vous apprendrez : ${l.apprend}</i>` })) : [];
    return [...lessonList, ...(() => {
      const alive = t.fish.filter((x) => x.state !== 'dead'); const neon = alive.filter((x) => x.sp === 'neon' && x.health > 80).length;
      const plants = t.items.filter((i) => i.kind === 'plant').length; const sp = new Set(alive.map((x) => x.sp)).size;
      return [
        { id: 'cycle', xp: REW.cycle[0], eur: REW.cycle[1], t: 'Premier cycle', d: 'Faire s’installer les bactéries nitrifiantes : ammonium et nitrites à zéro, nitrates présents.', v: t.stats.cycled ? 1 : 0, goal: 1 },
        { id: 'banc', xp: REW.banc[0], eur: REW.banc[1], t: 'Banc harmonieux', d: 'Entretenir 12 néons en bonne santé (plus de 80 %).', v: neon, goal: 12 },
        { id: 'stable', xp: REW.stable[0], eur: REW.stable[1], t: 'Eau stable', d: 'Garder une eau stable pendant 14 jours.', v: t.stats.stableDays, goal: 14, unit: ' j' },
        { id: 'propre', xp: REW.propre[0], eur: REW.propre[1], t: 'Bac impeccable', d: 'Tenir le bac propre pendant 7 jours.', v: t.stats.cleanDays, goal: 7, unit: ' j' },
        { id: 'naissance', xp: REW.naissance[0], eur: REW.naissance[1], t: 'Première naissance', d: 'Voir naître un alevin dans le bac.', v: Math.min(1, t.stats.births), goal: 1 },
        { id: 'commu', xp: REW.commu[0], eur: REW.commu[1], t: 'Communauté', d: 'Faire cohabiter 6 espèces différentes.', v: sp, goal: 6 },
        { id: 'jardin', xp: REW.jardin[0], eur: REW.jardin[1], t: 'Jardin dense', d: 'Planter 20 plantes.', v: plants, goal: 20 },
        { id: 'pertes', xp: REW.pertes[0], eur: REW.pertes[1], t: 'Aucune perte', d: 'Avoir hébergé des poissons sans aucune mort depuis la création du bac.', v: t.stats.deaths === 0 && t.stats.maxPop > 0 ? 1 : 0, goal: 1 },
        { id: 'pop', xp: REW.pop[0], eur: REW.pop[1], t: 'Grande population', d: 'Atteindre 60 poissons simultanés.', v: t.stats.maxPop, goal: 60 },
        { id: 'nitrates', xp: REW.nitrates[0], eur: REW.nitrates[1], t: 'Nitrates maîtrisés', d: 'Nitrates sous 10 mg/L en ce moment, avec des poissons dans le bac.', v: t.water.no3 < 10 && t.fish.length > 0 ? 1 : 0, goal: 1 },
      ] as M[];
    })()];
}
/** Réclamation d'un objectif accompli : XP + petit bonus d'argent (une seule fois, mémorisée dans g.ach). */
export function reclamer(g: Game, m: M): boolean {
  const id = 'm:' + m.id; if (m.v < m.goal || g.ach.includes(id)) return false;
  g.ach.push(id); awardXP(g, m.xp, 'objectif accompli'); earn(g, m.eur); return true;
}
