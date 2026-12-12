// Missions pédagogiques de la partie de zéro : un parcours d'apprentissage dans l'ordre naturel de l'installation.
// Chaque leçon se valide à partir de ce que le joueur a RÉELLEMENT fait ou mesuré (état du bac, journal d'apprentissage),
// jamais en cochant une case ; aucune ne bloque un achat (décision 2 du Master Prompt V3.0).
// Récompenses (XP, euros) : propositions à équilibrer, comme celles des missions existantes.
import type { Game, Tank } from '../core/types';
import { eqById } from '../data/equipment';
import { speciesById } from '../data/species';

export interface Lesson { id: string; t: string; d: string; apprend: string; v: number; goal: number; xp: number; eur: number; unit?: string }

export function lessons(g: Game, t: Tank): Lesson[] {
  const salt = t.waterType === 'salt';
  const equip = t.items.filter((i) => i.kind === 'equip');
  const kinds = new Set(equip.map((i) => eqById(i.def).kind));
  const on = (k: string) => equip.some((i) => eqById(i.def).kind === k && i.eq?.on);
  const alive = t.fish.filter((f) => f.state !== 'dead');
  const tests = Object.keys(t.tests);
  const nh = t.tests.nh?.v, no2 = t.tests.no2?.v, no3 = t.tests.no3?.v;
  const mature = nh !== undefined && no2 !== undefined && no3 !== undefined && nh <= 0.1 && no2 <= 0.1 && no3 > 0;
  const school = alive.some((f) => { const s = speciesById(f.sp); return s.school >= 4 && alive.filter((x) => x.sp === f.sp).length >= s.school; });
  const L = (id: string, t_: string, d: string, apprend: string, v: number, goal: number, xp: number, eur: number, unit?: string): Lesson => ({ id: 'l_' + id, t: t_, d, apprend, v: Math.min(v, goal), goal, xp, eur, unit });
  return [
    salt
      ? L('bases', 'Poser les bases', 'Installer brassage et écumeur, puis remplir le bac d’eau de mer.', 'Pourquoi on équipe avant de peupler : en mer, la roche filtre, l’écumeur épure et les pompes brassent.', (kinds.has('pump') && kinds.has('skimmer') ? 1 : 0) + (t.filled ? 1 : 0), 2, 20, 10)
      : L('bases', 'Poser les bases', 'Installer une filtration et remplir le bac d’eau.', 'Pourquoi on équipe avant de peupler, et ce que font filtre et conditionneur.', (kinds.has('filter') ? 1 : 0) + (t.filled ? 1 : 0), 2, 20, 10),
    salt
      ? L('marche', 'Tout mettre en marche', 'Faire tourner pompes et écumeur dans un bac rempli.', 'Sans brassage, l’eau stagne et la roche s’étouffe.', t.filled && on('pump') && on('skimmer') ? 1 : 0, 1, 10, 5)
      : L('marche', 'Tout mettre en marche', 'Faire tourner le filtre dans un bac rempli.', 'Un filtre arrêté étouffe ses bactéries.', t.filled && on('filter') ? 1 : 0, 1, 10, 5),
    L('mesures', 'Premières mesures', 'Mesurer pH, ammoniac, nitrites et nitrates avec vos tests.', 'Ce qu’on ne voit pas ne se corrige pas : seuls vos tests montrent l’état chimique.', ['ph', 'nh', 'no2', 'no3'].filter((k) => tests.includes(k)).length, 4, 30, 15),
    L('mature', 'Un bac prêt à accueillir', 'Obtenir, par vos mesures, ammoniac et nitrites bas et des nitrates présents.', 'Le cycle de l’azote : aucune durée fixe, c’est la mesure qui décide.', mature ? 1 : 0, 1, 60, 40),
    L('banc', 'Un banc au complet', 'Faire vivre ensemble le nombre minimal d’individus d’une espèce de banc.', 'Les poissons grégaires se stressent quand ils sont trop peu.', school ? 1 : 0, 1, 40, 25),
    L('eau', 'Premier changement d’eau', 'Effectuer un changement d’eau avec conditionneur.', 'Mieux vaut souvent et peu : l’entretien régulier évite les accumulations.', Math.min(1, g.learned.wc ?? 0), 1, 20, 10),
    L('fond', 'Premier nettoyage du fond', 'Siphonner le fond du bac.', 'Les déchets s’accumulent et nourrissent les algues et les bactéries.', Math.min(1, g.learned.siphon ?? 0), 1, 20, 10),
    L('stable', 'Une semaine tranquille', 'Garder une eau stable pendant 7 jours.', 'La stabilité compte plus que la valeur exacte de chaque paramètre.', t.stats.stableDays, 7, 50, 30, ' j'),
    L('naissance', 'Voir naître la vie', 'Obtenir la naissance d’un alevin dans votre bac.', 'La reproduction dépend des conditions, de la nourriture et de l’abri.', Math.min(1, t.stats.births), 1, 60, 40),
  ];
}
