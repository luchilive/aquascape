// Personnalité individuelle : trois traits stables par poisson (appétit `app`, audace `bold`, sociabilité `soc`, tirés une fois à la naissance et sauvegardés avec le poisson).
// La faim et le stress modulent la RÉACTION du moment (valeurs « effectives »), jamais les traits eux-mêmes.
// Réservé aux espèces qui déclarent `persona` (commencé par le néon bleu). Tous les seuils ci-dessous sont des PARAMÈTRES DE CONCEPTION, non sourcés.
import type { Fish, PlacedItem, Tank } from '../core/types';
import { gauss } from '../core/util';
import { hardById } from '../data/materials';

export const persoTrait = (sd: number) => Math.min(1.7, Math.max(0.45, 1 + sd * gauss()));
export const NOVEL_WINDOW_MS = 5 * 60_000;   // un décor posé ou déplacé reste « nouveau » 5 minutes réelles

/** Anciennes parties : étire une seule fois les traits d'un poisson d'espèce à personnalité (l'ordre entre individus est conservé). */
export function widenOnce(f: Fish) {
  if (f.pers) return; f.pers = true;
  for (const k of ['bold', 'soc', 'app'] as const) f.traits[k] = Math.min(1.7, Math.max(0.45, 1 + (f.traits[k] - 1) * 1.8));
}

export interface Eff { bold: number; app: number; soc: number }
/** Valeurs effectives du moment : la faim rend plus hardi et plus pressé, le stress rend plus craintif et plus grégaire. `fullness` = remplissage du tube digestif (0..1+). */
export function effective(f: Fish, fullness: number): Eff {
  const hungry = Math.min(1, Math.max(0, 0.6 - fullness) / 0.6), stress = Math.min(1, Math.max(0, f.stress / 100));
  return { bold: f.traits.bold * (1 + 0.25 * hungry) * (1 - 0.4 * stress), app: f.traits.app * (1 + 0.3 * hungry), soc: f.traits.soc * (1 + 0.4 * stress) };
}

/** Décor récent vers lequel ce poisson peut aller : les plus audacieux y vont les premiers, les timides jamais. */
export function novelFor(t: Tank, e: Eff, now: number): PlacedItem | null {
  if (e.bold < 0.85) return null;
  const delay = (20 + 120 * Math.min(1, Math.max(0, 1.3 - e.bold))) * 1000;   // audace 1,3 → 20 s ; 1,0 → 56 s ; 0,85 → 74 s
  let best: PlacedItem | null = null;
  for (const it of t.items) {
    if (!it.since) continue; const age = Math.max(0, now - it.since);
    if (age < delay || age > NOVEL_WINDOW_MS) continue;
    if (!best || it.since > best.since!) best = it;
  }
  return best;
}
export function itemCenter(it: PlacedItem): { x: number; y: number } {
  if (it.kind === 'rock' || it.kind === 'wood') { const h = hardById(it.def); return { x: it.x, y: it.y + h.sizes[it.size].h * 0.5 }; }
  return { x: it.x, y: it.y + (it.kind === 'equip' ? -6 : 8) };
}
/** Demi-largeur d'un décor (cm) : les poissons sont repoussés par les roches, ils viennent donc se placer sur le flanc, pas au centre. */
export function itemHalfWidth(it: PlacedItem): number {
  if (it.kind === 'rock' || it.kind === 'wood') return hardById(it.def).sizes[it.size].w * 0.55;
  return it.kind === 'equip' ? 6 : 8;
}

/** Description lisible de la personnalité (fiche du poisson) : seuls les traits marqués sont cités. */
export function describePerso(f: Fish): string {
  const w: string[] = []; const T = f.traits;
  if (T.app >= 1.25) w.push('gourmand'); else if (T.app <= 0.8) w.push('petit mangeur');
  if (T.bold >= 1.25) w.push('curieux et audacieux'); else if (T.bold <= 0.8) w.push('timide');
  if (T.soc >= 1.25) w.push('très sociable'); else if (T.soc <= 0.8) w.push('solitaire');
  return w.length ? w.join(', ') : 'tempérament moyen';
}
