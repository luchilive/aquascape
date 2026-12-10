// Second écran : UNE seule simulation fait autorité (la fenêtre principale). Le second écran (?ecran2) ne simule rien et n'écrit aucune sauvegarde :
// il reçoit l'état de la partie par BroadcastChannel (même navigateur, même machine, aucun serveur, aucun coût) et l'affiche.
// Limites assumées : seul l'état de la simulation est partagé (population, santé, eau, décor) ; les positions de nage sont recalculées par
// chaque fenêtre et diffèrent donc d'un écran à l'autre. Fonctionne pour une vraie partie (?partie=…), pas pour la démonstration (décor aléatoire).
import type { Game, Tank } from '../core/types';

export const viewer = new URLSearchParams(location.search).has('ecran2');
const NAME = 'aquascape.ecran2';
const ch = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(NAME) : null;

/** Fenêtre principale : diffuse l'état tant qu'un second écran manifeste sa présence (sinon rien n'est sérialisé). */
export function startPrimary(getG: () => Game) {
  if (!ch) return; let lastHello = 0;
  ch.onmessage = (e) => { if (e.data?.k === 'hello') { lastHello = Date.now(); send(); } };
  const send = () => { try { ch.postMessage({ k: 'state', t: Date.now(), json: JSON.stringify(getG()) }); } catch { /* clone impossible : ignoré */ } };
  setInterval(() => { if (Date.now() - lastHello < 8000) send(); }, 1500);
}

export type ViewerStatus = 'attente' | 'ok' | 'different';
/** Second écran : demande l'état, l'applique sur la partie locale (jamais l'inverse). */
export function startViewer(g: Game, tank: Tank, onStatus: (s: ViewerStatus) => void) {
  if (!ch) { onStatus('attente'); return; }
  let last = 0;
  ch.onmessage = (e) => {
    if (e.data?.k !== 'state') return;
    const snap = JSON.parse(e.data.json) as Game; const t2 = snap.tanks.find((x) => x.id === tank.id);
    if (!t2 || t2.dims.l !== tank.dims.l || t2.dims.h !== tank.dims.h || t2.dims.d !== tank.dims.d) { onStatus('different'); return; }
    const { tanks: _tanks, ...rest } = snap; void _tanks;
    Object.assign(g, rest); Object.assign(tank, t2); last = Date.now(); onStatus('ok');
  };
  const hello = () => { ch.postMessage({ k: 'hello' }); if (Date.now() - last > 6000) onStatus('attente'); };
  hello(); setInterval(hello, 3000);
}
