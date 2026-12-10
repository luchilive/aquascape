// Médicaments : propriétés par substance (une substance = un produit du catalogue).
// ATTENTION — NATURE DES VALEURS : les coefficients ci-dessous sont des PARAMÈTRES DE CONCEPTION, pas des données mesurées.
// Ils encodent des ordres de grandeur qualitatifs (un antiparasitaire du commerce est en général dangereux pour les crustacés
// et les mollusques ; un antibiotique l'est moins mais peut gêner le filtre biologique). Aucun n'est sourcé : confiance « faible »,
// à remplacer par une recherche par molécule (voir docs/RECHERCHES_MEDICAMENTS.md). Information de jeu, pas une prescription vétérinaire.
import type { TankBio as Bio } from '../core/types';

export interface MedDef {
  id: string; fr: string;
  cible: 'parasites' | 'bacteries';
  /** Efficacité sur la maladie ciblée (1 = comportement historique du jeu). */
  efficacite: number;
  /** Toxicité pour les invertébrés par unité de concentration (1 = comportement historique : très toxique ; 0 = inoffensif). */
  toxInvertebres: number;
  /** Gêne du filtre biologique (1 = comportement historique). */
  gene_filtre: number;
  nature: 'paramètre de conception'; confiance: 'faible';
  note: string;
}
export const MEDS: Record<string, MedDef> = {
  med_ich: { id: 'med_ich', fr: 'Traitement anti-parasitaire', cible: 'parasites', efficacite: 1, toxInvertebres: 1, gene_filtre: 1, nature: 'paramètre de conception', confiance: 'faible',
    note: 'Valeurs historiques du jeu : dangereux pour les invertébrés et le filtre. À traiter en bac de soin.' },
  med_bact: { id: 'med_bact', fr: 'Traitement antibactérien', cible: 'bacteries', efficacite: 1, toxInvertebres: 0.12, gene_filtre: 0.35, nature: 'paramètre de conception', confiance: 'faible',
    note: 'Moins dangereux pour les invertébrés que l’antiparasitaire, mais pas inoffensif ; peut ralentir le filtre. Valeurs non sourcées.' },
};
export const isMed = (id: string) => id in MEDS;

/** Concentrations par substance (compatibilité avec les anciennes sauvegardes qui n'avaient qu'une concentration unique). */
export function medsOf(b: Pick<Bio, 'med' | 'medKind'> & { meds?: Record<string, number> }): Record<string, number> {
  if (b.meds) return b.meds;
  return b.med > 0 && b.medKind ? { [b.medKind]: b.med } : {};
}
/** Remet la concentration totale et la substance dominante à jour (champs historiques lus par l'interface et les tests). */
export function syncMeds(b: Bio) {
  const m = b.meds ?? {}; let tot = 0, top = '', topV = 0;
  for (const k in m) { if (m[k] < 0.01) { delete m[k]; continue; } tot += m[k]; if (m[k] > topV) { topV = m[k]; top = k; } }
  b.meds = m; b.med = tot; b.medKind = top;
}

/** Décroissance de la concentration d'un traitement : 0,006 par heure de bac (paramètre de conception, non sourcé). */
export const MED_DECAY_PER_H = 0.006;
/** Concentration minimale pour qu'un traitement agisse sur une maladie (paramètre de conception). */
export const MED_EFFECT_MIN = 0.08;
export const MED_CONC_MAX = 1.6;
export interface MedLine { id: string; fr: string; conc: number; hEffective: number; hGone: number }
/** Temps restant (en heures de bac) avant que chaque traitement présent cesse d'agir, puis disparaisse : déduit des mêmes constantes que le moteur. */
export function medTimeline(b: Bio): MedLine[] {
  const m = medsOf(b); return Object.keys(m).filter((k) => m[k] > 0.01 && MEDS[k]).map((k) => ({ id: k, fr: MEDS[k].fr, conc: m[k], hEffective: Math.max(0, (m[k] - MED_EFFECT_MIN) / MED_DECAY_PER_H), hGone: m[k] / MED_DECAY_PER_H }));
}
