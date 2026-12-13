// Simulation des coraux (eau de mer). Les coraux sont posés sur une roche (Tank.corals) et ne touchent pas à Tank.items.
// ⚠ Tous les coefficients sont des PARAMÈTRES DE CONCEPTION (voir src/data/corals.ts) : ils donnent un comportement cohérent et lisible,
// pas une prédiction scientifique. Non modélisés dans cette version : compétition et agression entre coraux, ombrage mutuel, bouturage,
// variations rapides d'alcalinité (seule la valeur instantanée compte), nourrissage ciblé par le joueur, parasites et prédateurs, effet du
// courant sur la croissance au-delà de la plage tolérée, lumière nocturne (lune).
import type { Coral, Tank, Water } from '../core/types';
import { clamp } from '../core/util';
import { coralById, type CoralDef, type Range } from '../data/corals';
import { caco3Exchange } from './chem';
import { derive, floorAt } from './tank';

export interface CoralEnv {
  w: Water; V: number; hb: number;
  parAt: (x: number, y: number) => number;      // éclairement au point (unités de lampe, atténué par la profondeur)
  flowAt: (x: number, y: number) => number;     // courant local, cm/s
  food: number;                                 // 0..1 : matière en suspension disponible
  medTox: number;                               // somme (concentration × toxicité invertébrés) des traitements présents
}
const harm = (v: number, r: Range, tol: number) => v < r[0] ? clamp((r[0] - v) / tol, 0, 1) : v > r[1] ? clamp((v - r[1]) / tol, 0, 1) : 0;

export interface CoralDiag { thermal: number; light: number; flow: number; chem: number; nutrients: number; meds: number; toxic: number; starve: number; energy: number }
/** Détail des contraintes pour une valeur d'eau donnée (utile à l'affichage et aux tests). Chaque terme va de 0 (aucune gêne) à 1 (létal à terme). */
export function coralDiag(c: Coral, d: CoralDef, e: CoralEnv): CoralDiag {
  const w = e.w, par = e.parAt(c.x, c.y), fl = e.flowAt(c.x, c.y);
  const k = d.hard; const thermal = harm(w.temp, d.temp, 3 * k);
  const light = d.photo > 0 && par > d.light[1] ? clamp((par - d.light[1]) / (d.light[1] * 0.6 * k), 0, 1) : 0;
  // courant : le manque (eau stagnante, détritus, peu de nourriture apportée) pèse plus que l'excès, que les colonies supportent mieux
  const flow = (fl < d.flow[0] ? 0.7 * (d.flow[0] - fl) / d.flow[0] : fl > d.flow[1] ? 0.45 * (fl - d.flow[1]) / d.flow[1] : 0) / k;
  const chem = Math.max(harm(w.sal, d.sal, 4 * k), harm(w.alk, d.alk, 4 * k), 0.6 * harm(w.ca, d.ca, 150 * k), 0.4 * harm(w.mg, d.mg, 400 * k));
  const nutrients = Math.max(w.no3 > d.no3max ? (w.no3 - d.no3max) / (d.no3max * 3 * k) : 0, w.po4 > d.po4max ? (w.po4 - d.po4max) / (d.po4max * 3 * k) : 0);
  const meds = clamp(e.medTox * 2, 0, 1);
  const toxic = clamp((w.tan + w.no2) / 0.5, 0, 1);
  const fL = d.photo > 0 ? Math.pow(clamp(par / Math.max(1, d.light[0]), 0, 1), 0.8) : 0;
  const energy = d.photo * fL * (1 - c.bleach) + (1 - d.photo) * e.food;
  const starve = 0.6 * clamp((0.3 - energy) / 0.3, 0, 1);
  return { thermal, light, flow: clamp(flow, 0, 1), chem, nutrients: clamp(nutrients, 0, 1), meds, toxic, starve, energy };
}
export const coralStressTarget = (g: CoralDiag) => Math.max(g.thermal, g.light, g.flow, g.chem, g.nutrients, g.meds, g.toxic, g.starve);

/** Un pas de simulation pour tous les coraux du bac. Modifie les coraux et l'eau (calcium et alcalinité consommés par la calcification). */
/** Fenêtre pendant laquelle une bouture n'est pas encore fixée (h) et probabilité horaire de la déloger par oursin : paramètres de conception. */
const URCHIN_FRAG_H = 168, URCHIN_RATE = 0.02;
export function stepCorals(t: Tank, e: CoralEnv): { died: Coral[] } {
  const died: Coral[] = []; const list = t.corals; if (!list || !list.length || t.waterType !== 'salt') return { died };
  const w = e.w, hb = e.hb;
  // L'oursin déloge les boutures pas encore fixées (7 premiers jours) : elles tombent au sol près de leur roche. Pas de tirage sans oursin vivant.
  const urchins = t.fish.filter((f) => f.sp === 'mespilia' && f.state !== 'dead').length;
  if (urchins) for (const c of list) if (!c.dead && !c.fallen && c.ageH < URCHIN_FRAG_H && Math.random() < 1 - Math.exp(-URCHIN_RATE * urchins * hb)) { c.fallen = true; c.y = floorAt(t, c.z) + 1; c.x = clamp(c.x + (Math.random() - 0.5) * 24, 6, derive(t).innerL - 6); }
  for (const c of list) {
    const d = coralById(c.def); c.ageH += hb; if (c.dead) { c.open = 0; continue; }
    const dg = coralDiag(c, d, e); const target = coralStressTarget(dg);
    c.stress += (target - c.stress) * Math.min(1, 0.15 * hb);
    // blanchiment : chaleur ou lumière excessive, seulement pour les espèces à photosymbiontes ; retour lent quand les conditions redeviennent bonnes
    if (d.photo > 0) {
      const drive = Math.max(clamp((w.temp - d.temp[1]) / 2, 0, 1) * (0.5 + 0.5 * d.heat), dg.light);
      c.bleach = clamp(c.bleach + (drive > 0.1 ? 0.0044 * drive / (d.hard * d.hard) : -0.003 * (1 - c.stress)) * hb, 0, 1);
    }
    // tissu vivant : se dégrade sous contrainte forte ou blanchiment avancé, se reconstitue très lentement quand tout va bien
    const dH = c.stress > 0.45 ? (-0.0030 * ((c.stress - 0.45) / 0.55) - 0.0020 * Math.max(0, c.bleach - 0.6) / 0.4) / d.hard : c.stress < 0.3 ? 0.0006 * (1 - c.stress) : 0;
    c.health = clamp(c.health + dH * hb, 0, 1);
    // croissance et calcification
    const gain = d.growth / 24 * clamp(dg.energy, 0, 1) * Math.pow(1 - c.stress, 2) * c.health * Math.max(0, 1 - c.size / 1.0) * hb;
    c.size = clamp(c.size + gain, 0.05, 1.15);
    if (gain > 0 && d.skeletonG > 0 && e.V > 0) { const mg = gain * d.skeletonG * 1000; const x = caco3Exchange(mg / e.V); w.ca = Math.max(0, w.ca - x.dCa); w.alk = Math.max(0.1, w.alk - x.dAlk); }
    // polypes : ouverts quand tout va bien et que le courant convient ; fermés sous contrainte
    const fitFlow = 1 - dg.flow; c.open += (clamp((1 - 1.2 * c.stress) * fitFlow * c.health, 0, 1) - c.open) * Math.min(1, 0.5 * hb);
    if (c.health <= 0.02) { c.dead = true; c.open = 0; died.push(c); t.bio.detS += Math.max(5, c.size * d.adultCm * 100); }
  }
  return { died };
}

/** Sorties pour le rendu (contrat CoralVisual, voir docs/CONTRAT_INVERTEBRES_CORAUX.md §3). Aucun modèle 3D n'existe encore : ces valeurs sont prêtes pour le shader. */
export function coralVisual(c: Coral, d: CoralDef, flowCmS = 0): { growth: number; polypOpen: number; bleach: number; tissueLoss: number; flow: number } {
  return { growth: clamp(c.size, 0, 1), polypOpen: c.dead ? 0 : clamp(c.open, 0, 1), bleach: clamp(c.bleach, 0, 1), tissueLoss: c.dead ? 1 : clamp((0.6 - c.health) / 0.6, 0, 1), flow: clamp(flowCmS / Math.max(1, d.flow[1]), 0, 1) };
}

/** Causes probables, formulées par catégories que le joueur peut vérifier lui-même (aucune valeur interne non mesurée n'est révélée : la chimie se teste). */
export function coralIssues(c: Coral, d: CoralDef, e: CoralEnv): string[] {
  const g = coralDiag(c, d, e); const out: [number, string][] = [];
  if (g.thermal > 0.2) out.push([g.thermal, e.w.temp > d.temp[1] ? 'Eau trop chaude : lisez le thermomètre.' : 'Eau trop froide : lisez le thermomètre.']);
  if (g.light > 0.2) out.push([g.light, 'Éclairement trop fort pour cette espèce : baissez la puissance ou placez-la plus bas.']);
  if (g.flow > 0.2) out.push([g.flow, e.flowAt(c.x, c.y) < d.flow[0] ? 'Courant insuffisant à cet endroit : ajoutez une pompe ou déplacez la bouture.' : 'Courant trop violent à cet endroit.']);
  if (g.chem > 0.2) out.push([g.chem, 'Chimie de l’eau hors plage (salinité, KH, calcium ou magnésium) : testez l’eau.']);
  if (g.nutrients > 0.2) out.push([g.nutrients, 'Nutriments trop élevés (nitrates ou phosphates) : testez l’eau.']);
  if (g.toxic > 0.2) out.push([g.toxic, 'Ammoniaque ou nitrites présents : testez l’eau.']);
  if (g.meds > 0.2) out.push([g.meds, 'Un traitement toxique pour les invertébrés est présent dans l’eau.']);
  if (g.starve > 0.15) out.push([g.starve, d.photo > 0 ? 'Pas assez de lumière à cet endroit.' : 'Pas assez de nourriture en suspension (espèce non photosynthétique).']);
  return out.sort((a, b) => b[0] - a[0]).map((x) => x[1]);
}

export type Level = 'faible' | 'correct' | 'fort';
/** Repère qualitatif de la lumière et du courant reçus par un corail, par rapport à ce que SON espèce demande (jamais un chiffre). La lumière est sans objet pour une espèce sans photosymbiontes. */
export function coralLevels(c: Coral, d: CoralDef, e: CoralEnv): { light: Level | null; flow: Level } {
  const par = e.parAt(c.x, c.y), fl = e.flowAt(c.x, c.y);
  const lv = (v: number, r: Range): Level => v < r[0] ? 'faible' : v > r[1] ? 'fort' : 'correct';
  return { light: d.photo > 0 ? lv(par, d.light) : null, flow: lv(fl, d.flow) };
}
