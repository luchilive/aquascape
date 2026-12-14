// Cartes de couleurs du bac (vert / jaune / rouge) : où le brassage est bon, faible ou nul ; où la lumière arrive ; si la température convient aux animaux présents.
// Lecture seule : aucune règle nouvelle, tout vient du champ de courant (`flow.ts`), de l'éclairement (`coralEnvFor`) et des fiches d'espèces.
// Les SEUILS DE COULEUR sont des repères de lecture (paramètres de conception, non sourcés), pas des limites biologiques.
import type { Tank } from '../core/types';
import { derive, waterHeight } from './tank';
import { coralEnvFor, lamps } from './step';
import { speciesById } from '../data/species';
import { coralById } from '../data/corals';
import { FX, FY, flowAt } from './flow';

export type CarteMode = 'brassage' | 'lumiere' | 'temperature';
export interface Bande { couleur: 'vert' | 'jaune' | 'rouge'; texte: string }
export interface Carte {
  mode: CarteMode; w: number; h: number;
  /** 0 = rouge, 0,5 = jaune, 1 = vert ; une valeur par cellule (rangée du haut en premier : y décroissant). NaN = hors de l'eau. */
  score: Float32Array;
  titre: string; bandes: Bande[]; note: string; resume: string;
}
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
/** Rampe continue : 0 → rouge, 0,5 → jaune, 1 → vert (le point milieu est exactement la limite des bandes jaune et verte de la légende). */
export const rampe = (s: number): [number, number, number] => {
  const k = clamp01(s);
  const R: [number, number, number] = [214, 78, 70], J: [number, number, number] = [232, 190, 60], V: [number, number, number] = [76, 175, 106];
  const [a, b, u] = k < 0.5 ? [R, J, k / 0.5] : [J, V, (k - 0.5) / 0.5];
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
};

/** Vitesse locale (cm/s, échelle du moteur) → score : < 2 rouge (eau calme, le seuil « stagnant » du moteur), 2–4 jaune, 4–25 vert, > 25 orange puis rouge (trop fort). */
export function scoreBrassage(v: number): number {
  if (v < 2) return 0.33 * (v / 2);
  if (v < 4) return 0.33 + 0.17 * ((v - 2) / 2);
  if (v < 7) return 0.5 + 0.5 * ((v - 4) / 3);
  if (v <= 25) return 1;
  return Math.max(0, 1 - (v - 25) / 15 * 0.8);
}

export function construireCarte(t: Tank, mode: CarteMode, hour = 13): Carte {
  const D = derive(t), vide = !t.filled || t.water.L < 5, wh = vide ? D.innerH : waterHeight(t);   // bac pas rempli : carte indicative sur toute la hauteur
  const w = 56, h = 28; const score = new Float32Array(w * h).fill(NaN);
  const cellule = (i: number, j: number) => ({ x: (i + 0.5) / w * D.innerL, y: (1 - (j + 0.5) / h) * D.innerH });
  let titre = '', bandes: Bande[] = [], note = '', resume = '';
  if (mode === 'brassage') {
    titre = 'Brassage';
    bandes = [{ couleur: 'rouge', texte: 'eau calme (< 2 cm/s) ou courant trop fort (> 35 cm/s)' }, { couleur: 'jaune', texte: 'brassage faible (2 à 4 cm/s)' }, { couleur: 'vert', texte: 'bon brassage (4 à 25 cm/s)' }];
    note = 'Vitesses de l’échelle du moteur (pas des mesures) ; seuils de couleur = repères de lecture. Coupe vue de face : le courant est le même sur toute la profondeur.';
    let n = 0, calme = 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const c = cellule(i, j); if (c.y > wh) continue;
      const v = flowAt(D.flow, D.innerL, D.innerH, c.x, c.y).sp; score[j * w + i] = scoreBrassage(v); n++; if (v < 2) calme++;
    }
    resume = n ? `${Math.round(calme / n * 100)} % du bac est calme (< 2 cm/s).` : '';
    if (!D.flow.jets.length) resume = 'Aucune pompe ni filtre en marche : pas de brassage.';
  } else if (mode === 'lumiere') {
    titre = 'Lumière';
    bandes = [{ couleur: 'rouge', texte: 'peu de lumière (moins de 20 % de la zone la plus éclairée)' }, { couleur: 'jaune', texte: 'lumière moyenne (20 à 50 %)' }, { couleur: 'vert', texte: 'bien éclairé (plus de 50 %)' }];
    // à pleine puissance : milieu de la plage d'allumage de la première rampe, pour que la carte ne soit pas noire la nuit
    const l = D.eq.find((e) => e.def.kind === 'light'); const h0 = l ? ((l.st.on_h ?? 8) + (l.st.off_h ?? 20)) / 2 : hour;
    const env = coralEnvFor(t, h0); const val = new Float32Array(w * h).fill(NaN); let max = 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = cellule(i, j); if (c.y > wh) continue; const p = env.parAt(c.x, c.y); val[j * w + i] = p; if (p > max) max = p; }
    note = 'Éclairement relatif, à pleine puissance (milieu de la plage d’allumage), atténué par la profondeur, les algues et les tanins. Le jeu ne dessine pas les ombres des décors dans cette carte. Seuils = repères de lecture.';
    if (max <= 0.01 || !lamps(t, h0).length) { for (let k = 0; k < val.length; k++) if (!Number.isNaN(val[k])) score[k] = 0; resume = 'Aucune lampe en marche : le bac n’est pas éclairé.'; }
    else {
      for (let k = 0; k < val.length; k++) if (!Number.isNaN(val[k])) { const r = val[k] / max; score[k] = r >= 0.5 ? 0.5 + 0.5 * clamp01((r - 0.5) / 0.25) : r >= 0.2 ? 0.33 + 0.17 * ((r - 0.2) / 0.3) : 0.33 * (r / 0.2); }
      let sombre = 0, n = 0; for (const v of val) if (!Number.isNaN(v)) { n++; if (v / max < 0.2) sombre++; }
      resume = `${Math.round(sombre / Math.max(1, n) * 100)} % du bac reçoit moins de 20 % de la lumière maximale.`;
    }
  } else {
    titre = 'Température';
    bandes = [{ couleur: 'rouge', texte: 'hors de la plage d’au moins une espèce présente' }, { couleur: 'jaune', texte: 'à moins de 1 °C d’une limite' }, { couleur: 'vert', texte: 'dans la plage de toutes les espèces présentes' }];
    const T = t.water.temp; const lim: { lo: number; hi: number }[] = [];
    for (const f of t.fish) if (f.state !== 'dead') { const s = speciesById(f.sp); lim.push({ lo: s.temp[0], hi: s.temp[2] }); }
    for (const c of t.corals ?? []) { const d = coralById(c.def); lim.push({ lo: d.temp[0], hi: d.temp[1] }); }
    let marge = Infinity; for (const x of lim) marge = Math.min(marge, T - x.lo, x.hi - T);
    const s = !lim.length ? 1 : marge < 0 ? 0 : marge < 1 ? 0.33 + 0.17 * marge : 0.5 + 0.5 * clamp01((marge - 1) / 1);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = cellule(i, j); if (c.y <= wh) score[j * w + i] = s; }
    note = 'Le moteur ne modélise qu’une seule température pour tout le bac (pas de zone chaude près du chauffage) : la carte est donc uniforme. Elle compare la température de l’eau aux plages des fiches (provisoires) des animaux présents.';
    resume = `Eau à ${T.toFixed(1)} °C` + (lim.length ? ` ; marge avec la limite la plus proche : ${marge < 0 ? 'dépassée de ' + (-marge).toFixed(1) : marge.toFixed(1)} °C.` : ' ; aucun animal dans le bac.');
  }
  if (vide) resume = 'Le bac n’est pas encore rempli d’eau : carte indicative, calculée comme s’il l’était. ' + resume;
  return { mode, w, h, score, titre, bandes, note, resume };
}
export const FLOW_GRID = [FX, FY] as const;

/** Part du volume d'eau (coupe de face) par catégorie de brassage, pour suivre le réglage en direct : vert = score ≥ 0,5 (≥ 4 cm/s et pas trop fort), calme = < 2 cm/s, fort = > 25 cm/s. */
export function couvertureBrassage(t: Tank, D = derive(t)): { vert: number; calme: number; fort: number; score: number } {
  const wh = !t.filled || t.water.L < 5 ? D.innerH : waterHeight(t); let n = 0, vert = 0, calme = 0, fort = 0, tot = 0;
  for (let j = 0; j < FY; j++) for (let i = 0; i < FX; i++) {
    if ((j + 0.5) / FY * D.innerH > wh) continue;
    const v = D.flow.sp[j * FX + i], s = scoreBrassage(v); n++; tot += s; if (s >= 0.5) vert++; if (v < 2) calme++; if (v > 25) fort++;
  }
  const k = Math.max(1, n); return { vert: vert / k, calme: calme / k, fort: fort / k, score: tot / k };
}
