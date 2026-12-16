// Stades visibles d'un poisson : larve à sac vitellin → juvénile (silhouette de sa famille) → adulte (modèle de l'espèce).
// Les seuils sont des PARAMÈTRES DE CONCEPTION (aucune mesure de croissance n'a été fournie avec les modèles de Codex) ; la taille, l'âge et le mode de ponte viennent de la simulation.
import { speciesById } from '../data/species';
import type { Fish } from '../core/types';

export type FryFamily = 'characin' | 'cyprinid' | 'livebearer' | 'cichlid' | 'catfish' | 'anabantoid' | 'pomacentrid' | 'goby_blenny' | 'marine_generic';

/** Famille taxonomique (champ `family` de la fiche) → silhouette de juvénile. La loche (Cobitidés, allongée) prend la silhouette de fond allongée, pas celle du poisson-chat. */
const BY_FAMILY: Record<string, FryFamily> = {
  'Characidés': 'characin', 'Serrasalmidés': 'characin', 'Cyprinidés': 'cyprinid', 'Poeciliidés': 'livebearer', 'Cichlidés': 'cichlid',
  'Callichthyidés': 'catfish', 'Loricariidés': 'catfish', 'Osphronémidés': 'anabantoid', 'Pomacentridés': 'pomacentrid',
  'Lebiasinidés': 'characin', 'Opistognathidés': 'goby_blenny', 'Mélanotaeniidés': 'characin', 'Goodéidés': 'livebearer', 'Cobitidés': 'goby_blenny', 'Gobiidés': 'goby_blenny', 'Gobiidés (Ptereleotridés)': 'goby_blenny', 'Blenniidés': 'goby_blenny', 'Callionymidés': 'goby_blenny',
};
export const fryFamily = (sp: string): FryFamily => BY_FAMILY[speciesById(sp).family] ?? 'marine_generic';

/** Jusqu'à cette fraction de la longueur adulte, le poisson garde la silhouette juvénile de sa famille. */
export const JUV_FRAC = 0.25;
/** Une larve à sac vitellin n'existe que chez les espèces qui pondent, et seulement les premières heures de biologie après l'éclosion. */
export const LARVA_H = 96;

export interface Stade { key: string; stage: 'larva' | 'juvenile' | 'adult' }
/** Clé de modèle à afficher pour ce poisson ; `adultKey` = clé du modèle adulte (déjà calculée avec le sexe). */
export function stadeOf(f: Pick<Fish, 'sp' | 'len' | 'ageH' | 'lenMax'>, adultKey: string): Stade {
  const s = speciesById(f.sp);
  if (s.invert) return { key: adultKey, stage: 'adult' };   // développement direct : miniature de l'adulte
  const lays = s.repro.type !== 'livebearer' && s.repro.type !== 'none' && s.repro.type !== 'egg-carry';
  if (lays && f.ageH < LARVA_H && f.len < 0.7) return { key: f.len < 0.28 ? 'larva_yolksac_s' : f.len < 0.45 ? 'larva_yolksac_m' : 'larva_yolksac_l', stage: 'larva' };
  if (f.len < JUV_FRAC * f.lenMax) return { key: 'fry_' + fryFamily(f.sp), stage: 'juvenile' };
  return { key: adultKey, stage: 'adult' };
}
