// Contrats d'intégration 3D des invertébrés et des coraux (proposition à valider avec Lucas et Codex).
// Les invertébrés et les coraux n'utilisent PAS le squelette des poissons : voir docs/CONTRAT_INVERTEBRES_CORAUX.md.
// Ce fichier fixe (1) les noms exacts des animations et paramètres, (2) les budgets, (3) un validateur de livraison,
// afin de contrôler automatiquement ce que Codex livre. Il ne décrit AUCUN comportement biologique : les paramètres
// scientifiques des coraux (lumière, courant, calcium, etc.) restent à rechercher et à valider.

export type MobileKind = 'shrimp' | 'snail' | 'hermit' | 'urchin' | 'clam' | 'anemone' | 'crab';
export type CoralGroup = 'soft' | 'xenia' | 'zoanthid' | 'euphyllia' | 'goniopora' | 'montipora' | 'acropora' | 'tubastraea';

/** Clips d'animation obligatoires, par type d'invertébré (24 i/s, boucles sauf mention). */
export const INVERT_CLIPS: Record<MobileKind, readonly string[]> = {
  shrimp: ['walk', 'swim', 'idle_antennae', 'feed', 'flick_escape', 'molt', 'dead'],
  snail: ['crawl', 'idle_retracted', 'feed', 'dead'],
  hermit: ['walk', 'idle', 'retract', 'feed', 'shell_swap', 'dead'],
  urchin: ['walk_slow', 'idle', 'dead'],
  clam: ['open', 'close', 'idle_open', 'dead'],
  anemone: ['sway', 'open', 'contracted', 'dead'],
  crab: ['walk', 'idle', 'feed', 'retract', 'dead'],
};

/** Paramètres visuels envoyés par le moteur à chaque corail (tous entre 0 et 1). Aucun os : tout passe par shader et morph. */
export interface CoralVisual {
  growth: number;       // 0 = bouture, 1 = colonie adulte (mélange entre stades young / mature / dense)
  polypOpen: number;    // 0 = polypes rétractés, 1 = pleinement ouverts
  bleach: number;       // 0 = coloré, 1 = blanchi (le shader désature et éclaircit ; pas de seconde texture)
  tissueLoss: number;   // 0 = intact, 1 = squelette nu (dépérissement depuis les pointes)
  flow: number;         // intensité du courant locale ressentie (balancement)
}
export const CORAL_VISUAL_KEYS = ['growth', 'polypOpen', 'bleach', 'tissueLoss', 'flow'] as const;
export const clampCoralVisual = (v: Partial<CoralVisual>): CoralVisual => {
  const c = (x: number | undefined, d: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : d);
  return { growth: c(v.growth, 0.3), polypOpen: c(v.polypOpen, 0.8), bleach: c(v.bleach, 0), tissueLoss: c(v.tissueLoss, 0), flow: c(v.flow, 0.3) };
};

/** Codage des couleurs de sommet imposé aux coraux : R = poids de balancement, G = masque des polypes, B = hauteur depuis la base (dépérissement des pointes vers la base). */
export const CORAL_VERTEX_COLORS = { R: 'sway', G: 'polyps', B: 'height' } as const;
export const CORAL_STAGES = ['young', 'mature', 'dense'] as const;

/** Budgets de triangles et de poids, par catégorie : [LOD0, LOD1, LOD2]. Valeurs proposées, à confirmer par Codex. */
export const BUDGETS = {
  invertSmall: { tris: [3000, 1200, 400], maxBytes: 400_000 },     // crevette, escargot, bernard-l'ermite
  // Crevette pilote (Neocaridina, validée par Lucas le 2026-12-10) : exceptions acceptées pour CE modèle (LOD2 ≤ 1052 tri., 3 GLB autonomes ≤ 1,2 Mo, 2 matériaux : cuticule MASK + membranes BLEND).
  // Ne change pas les enveloppes générales ci-dessus ; une prochaine crevette doit viser invertSmall.
  invertShrimpPilot: { tris: [8000, 3000, 1052], maxBytes: 1_200_000, maxMaterials: 2 },
  // Néritine pilote (Codex, validée par Lucas le 2026-12-11) : exceptions acceptées pour CE modèle (LOD2 ≤ 1000 tri., 3 GLB autonomes ≤ 1 Mo, 1 matériau opaque). Ne change pas l'enveloppe générale.
  invertSnailPilot: { tris: [3000, 1200, 1000], maxBytes: 1_000_000 },
  // Bernard-l'ermite pilote (Codex, validé par Lucas le 2026-12-11) : budget propre à l'ASSEMBLAGE animal + coquille (LOD2 ≤ 1000 tri. au total), 9 GLB autonomes + manifeste ≤ 1 Mo,
  // un matériau par fichier. N'élargit pas l'enveloppe générale ni les exceptions crevette/néritine.
  invertHermitPilot: { tris: [6000, 2500, 1000], maxBytes: 1_000_000 },
  invertMedium: { tris: [8000, 3000, 1000], maxBytes: 400_000 },   // oursin, bénitier, anémone
  coralFrag: { tris: [6000, 2500, 800], maxBytes: 500_000 },       // bouture ou petite colonie
  coralColony: { tris: [12000, 5000, 1500], maxBytes: 600_000 },
} as const;

export interface AssetEntry {
  id: string; category: 'invert' | 'coral'; kind: string; budget: keyof typeof BUDGETS;
  triangles: number[]; sizeBytes: number; materials: number; clips?: string[];
  vertexColors?: string[]; stages?: string[]; fragPoints?: number; footprintCm?: number; unitIsCm?: boolean;
}

/** Contrôle une livraison de Codex. Renvoie la liste des problèmes (vide = conforme au contrat). */
export function validateAsset(a: AssetEntry): string[] {
  const bad: string[] = []; const B = BUDGETS[a.budget];
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(a.id)) bad.push('identifiant : minuscules et tirets uniquement');
  if (a.triangles.length !== 3) bad.push('3 niveaux de détail attendus');
  else a.triangles.forEach((n, i) => { if (n > B.tris[i]) bad.push(`LOD${i} : ${n} triangles pour un budget de ${B.tris[i]}`); });
  if (a.sizeBytes > B.maxBytes) bad.push(`poids ${a.sizeBytes} o > ${B.maxBytes} o`);
  const maxMat = (B as { maxMaterials?: number }).maxMaterials ?? 1;
  if (a.materials > maxMat) bad.push(maxMat === 1 ? 'un seul matériau attendu (maillage fusionné)' : `${maxMat} matériaux au plus`);
  if (a.unitIsCm !== true) bad.push('1 unité = 1 cm requis');
  if (a.category === 'invert') {
    const need = INVERT_CLIPS[a.kind as MobileKind];
    if (!need) bad.push(`type d'invertébré inconnu : ${a.kind}`);
    else for (const c of need) if (!(a.clips ?? []).includes(c)) bad.push(`animation manquante : ${c}`);
  } else {
    for (const ch of ['R', 'G', 'B']) if (!(a.vertexColors ?? []).includes(ch)) bad.push(`couleur de sommet ${ch} manquante (${CORAL_VERTEX_COLORS[ch as 'R' | 'G' | 'B']})`);
    for (const s of CORAL_STAGES) if (!(a.stages ?? []).includes(s)) bad.push(`stade manquant : ${s}`);
    if (!(a.fragPoints && a.fragPoints >= 1)) bad.push('au moins un point de bouturage (frag_point_01…) attendu');
    if (!(a.footprintCm && a.footprintCm > 0)) bad.push('emprise au sol (footprintCm) requise pour les collisions');
    if (a.clips && a.clips.length) bad.push('les coraux n\'ont pas de clips squelettiques : animation par shader et morph uniquement');
  }
  return bad;
}
