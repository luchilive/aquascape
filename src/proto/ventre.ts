import type { Fish, Tank } from '../core/types';
import { speciesById } from '../data/species';

const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Remplissage du ventre (cible `belly`) et de la gorge (cible `throat`) de 0 à 1, d'après l'état du moteur (campagne 3, pack A1).
 *  - vivipare : la gestation en cours (`preg`) ; le ventre commence à s'arrondir à 20 % et est plein à 100 %.
 *  - ovipare : indication de volume, pas de gestation : femelle mûre prête à pondre (délai écoulé, réserves ≥ 0,55) ; la courbe est un paramètre de conception.
 *  - incubation buccale : gorge pleine dès la prise des œufs, puis de plus en plus tendue jusqu'à l'éclosion. */
export function ventre(f: Fish, t: Tank): { belly: number; throat: number } {
  if (f.state === 'dead') return { belly: 0, throat: 0 };
  const s = speciesById(f.sp); const rp = s.repro;
  let throat = 0;
  for (const c of t.clutches ?? []) if (c.carried && c.by === f.id) { throat = Math.max(throat, 0.55 + 0.45 * (1 - c.t / Math.max(1, c.t0 ?? c.t))); }
  let belly = 0;
  if (f.sex === 'f') {
    if (f.preg && rp.gestDays) belly = ss(0.2, 1, 1 - f.preg.t / (rp.gestDays * 24));
    else if (rp.implemented && rp.eggs && rp.type !== 'mouth' && !f.cd && f.ageH > rp.matDays * 24 && f.len >= f.lenMax * 0.85) belly = ss(0.45, 0.95, f.reserve) * 0.85;
  }
  return { belly: Math.min(1, belly), throat: Math.min(1, throat) };
}
