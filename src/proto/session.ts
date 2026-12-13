// Session de jeu du prototype 3D : démonstration (bac déjà rempli, par défaut) ou vraie partie (?partie=...).
//   ?partie=nouvelle[&capital=4000]  → nouvelle partie de zéro (écrase la sauvegarde, après copie de secours)
//   ?partie=reprise                  → reprend la sauvegarde ; sans sauvegarde, démarre une partie de zéro
// La partie a sa propre clé de sauvegarde : elle ne touche ni l'ancien jeu 2D ni le fond d'écran.
import type { Game } from '../core/types';
import { setTimeScale } from '../core/types';
import { CAPITAL_STANDARD, load, newGameEmpty, simulate, useSaveKey } from '../sim/game';
import { buildShowTank } from '../sim/preset';
import { markLoaded } from '../core/store';

export const PARTIE_KEY = 'aquascape.partie.v1';
const qp = new URLSearchParams(location.search);
// Sur le domaine, sans paramètre : c'est la VRAIE partie (reprise, ou départ avec le choix eau douce / eau de mer). La démonstration reste accessible avec ?demo
// (et pour les outils de développement : ?studio, ?nohome, ?ecran2).
const isDemo = ['demo', 'studio', 'nohome', 'ecran2', 'glb'].some((k) => qp.has(k));
const mode = qp.get('partie') ?? (isDemo ? null : 'reprise');

export interface Session { g: Game; mode: 'demo' | 'partie'; needsTank: boolean; overwrites: boolean; resumedAfterS: number }

function boot(): Session {
  if (mode === null) return { g: buildShowTank('fresh'), mode: 'demo', needsTank: false, overwrites: false, resumedAfterS: 0 };
  useSaveKey(PARTIE_KEY);
  const existing = localStorage.getItem(PARTIE_KEY);
  let g: Game | null = null; let overwrites = false; let resumedAfterS = 0;
  if (mode === 'nouvelle') { if (existing) { overwrites = true; localStorage.setItem(PARTIE_KEY + '.avantNouvelle', existing); markLoaded(PARTIE_KEY); } }   // remplacement confirmé : on repart de la révision stockée, sinon la 1re sauvegarde est refusée comme « conflit »
  else { g = load(); }
  if (!g) {
    const cap = qp.get('capital'); g = newGameEmpty({ capital: cap === null ? CAPITAL_STANDARD : +cap });
    g.settings.timeScale = 'hybrid';   // temps hybride : choix principal du Master Prompt
  } else {
    // rattrapage : le temps a passé pendant que le jeu était fermé ; la simulation le rejoue sans aucune protection
    resumedAfterS = Math.max(0, (Date.now() - g.lastSeen) / 1000);
  }
  setTimeScale(g.settings.timeScale);
  if (g && resumedAfterS > 60 && g.tanks.length) simulate(g, resumedAfterS, g.lastSeen, false);
  return { g, mode: 'partie', needsTank: g.tanks.length === 0, overwrites, resumedAfterS };
}
export const session = boot();
