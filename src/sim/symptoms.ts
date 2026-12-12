import type { Fish } from '../core/types';

/**
 * Diagnostic par symptômes (référentiel des incidents §08 : un symptôme n'est pas un diagnostic).
 * Le joueur voit des SIGNES et des HYPOTHÈSES, jamais l'identifiant interne de la maladie ni sa gravité chiffrée.
 * Les seuils de gravité qui font apparaître un signe sont des paramètres de présentation (conception), pas des données scientifiques.
 */
export interface Observation { signs: string[]; hypotheses: string[]; level: 'léger' | 'marqué' | 'sévère' }

export function observe(f: Fish): Observation | null {
  const d = f.disease; if (!d) return null;
  const level = d.sev < 0.3 ? 'léger' : d.sev < 0.6 ? 'marqué' : 'sévère';
  const signs: string[] = [];
  if (d.id === 'finrot') {
    signs.push(d.sev < 0.3 ? 'bord des nageoires un peu terne' : 'nageoires effilochées, bord blanchâtre');
    if (d.sev >= 0.6) signs.push('nage mollement, reste à l’écart');
    return { signs, hypotheses: ['infection bactérienne des nageoires, souvent liée à une eau dégradée ou à du stress', 'lésions mécaniques (harcèlement, décor)'], level };
  }
  if (d.id === 'velvet') {
    signs.push(d.sev < 0.3 ? 'respiration un peu plus rapide, reflet terne' : 'voile fin, poussiéreux, sur le dos et les nageoires');
    if (d.sev >= 0.3) signs.push('frottements, ouïes qui battent vite, reste près de la surface ou du courant');
    if (d.sev >= 0.6) signs.push('nage faible, évite la nourriture');
    return { signs, hypotheses: ['parasite externe des branchies et de la peau (par exemple velours)', 'manque d’oxygène ou eau de mauvaise qualité (à vérifier par des tests)'], level };
  }
  signs.push(d.sev < 0.3 ? 'quelques frottements contre le décor' : 'petits points blancs sur le corps et les nageoires');
  if (d.sev >= 0.3) signs.push('frottements fréquents, respiration plus rapide');
  if (d.sev >= 0.6) signs.push('nage faible, évite la nourriture');
  return { signs, hypotheses: ['parasite externe (par exemple points blancs)', 'irritation par une eau de mauvaise qualité (à vérifier par des tests)'], level };
}
