/** Souches de couleur (« robes ») de la campagne 3, pack A2 : une carte de couleur KTX2 remplace celle du modèle de base,
 *  sans changer l'anatomie ni les aptitudes (« Souche visuelle, anatomie et aptitudes du modèle de base inchangées », manifestes de Codex).
 *  Les robes propres à un sexe (guppy mâle ornemental, femelle sauvage) ne s'affichent que sur ce sexe ; l'autre garde la robe de base. */
/** `model` : variante de forme (modèle complet de Codex, pour les sexes de `sex`) ; `morph` : cible de déformation mise à 1 sur ce modèle. */
export interface Robe { id: string; fr: string; m?: string; f?: string; any?: string; model?: string; morph?: string; sex?: 'm' | 'f' }
export const ROBES: Record<string, Robe[]> = {
  guppy: [
    { id: 'cobra', fr: 'Cobra', m: 'variant_guppy_m_cobra' },
    { id: 'mosaique', fr: 'Mosaïque', m: 'variant_guppy_m_mosaique' },
    { id: 'tuxedo', fr: 'Tuxedo', m: 'variant_guppy_m_tuxedo' },
    { id: 'blue_grass', fr: 'Blue grass', m: 'variant_guppy_m_blue_grass' },
    { id: 'albinos', fr: 'Albinos', m: 'variant_guppy_m_albinos', f: 'variant_guppy_f_albinos' },
    { id: 'full_red', fr: 'Full red', m: 'variant_guppy_m_full_red', f: 'variant_guppy_f_full_red' },
    { id: 'sauvage_gris', fr: 'Sauvage gris', f: 'variant_guppy_f_sauvage_gris' },
  ],
  betta: [
    { id: 'koi', fr: 'Koi', m: 'variant_betta_koi' },
    { id: 'halfmoon', fr: 'Halfmoon', model: 'variant_betta_tail_halfmoon', sex: 'm' },
    { id: 'plakat', fr: 'Plakat', model: 'variant_betta_tail_plakat', sex: 'm' },
    { id: 'crowntail', fr: 'Crowntail', model: 'variant_betta_tail_crowntail', sex: 'm' },
    { id: 'dumbo', fr: 'Dumbo (oreilles)', model: 'variant_betta_dumbo', sex: 'm' },
  ],
  poisson_rouge: [
    { id: 'comete', fr: 'Comète', model: 'goldfish_comet' },
    { id: 'fantail', fr: 'Fantail', model: 'goldfish_fantail' },
    { id: 'ranchu', fr: 'Ranchu', model: 'goldfish_ranchu' },
    { id: 'oranda', fr: 'Oranda (wen)', model: 'goldfish_fantail', morph: 'wen' },
    { id: 'telescope', fr: 'Télescope', model: 'goldfish_fantail', morph: 'eyes_telescope' },
  ],
  discus: [
    { id: 'pigeon_blood', fr: 'Pigeon blood', any: 'variant_discus_pigeon_blood' },
    { id: 'turquoise', fr: 'Turquoise', any: 'variant_discus_turquoise' },
    { id: 'red_melon', fr: 'Red melon', any: 'variant_discus_red_melon' },
    { id: 'blue_diamond', fr: 'Blue diamond', any: 'variant_discus_blue_diamond' },
  ],
  caridina: [
    { id: 'crystal_red', fr: 'Crystal Red', any: 'variant_caridina_crystal_red' },
  ],
  neocaridina: [
    { id: 'yellow', fr: 'Jaune', any: 'variant_neocaridina_yellow' },
    { id: 'orange', fr: 'Orange', any: 'variant_neocaridina_orange' },
    { id: 'blue_dream', fr: 'Blue dream', any: 'variant_neocaridina_blue_dream' },
    { id: 'rili', fr: 'Rili', any: 'variant_neocaridina_rili' },
    { id: 'chocolate', fr: 'Chocolat', any: 'variant_neocaridina_chocolate' },
  ],
};
/** Dossier de la carte de couleur à appliquer à un individu (undefined = robe de base). */
export function robeDir(sp: string, robe: string | undefined, sex: 'm' | 'f'): string | undefined {
  if (!robe) return undefined; const r = ROBES[sp]?.find((x) => x.id === robe); return r ? r.any ?? r[sex] : undefined;
}
/** Modèle complet et déformation fixe d'une variante de forme (undefined = modèle de base du sexe). */
export function robeModel(sp: string, robe: string | undefined, sex: 'm' | 'f'): { key: string; morph?: string } | undefined {
  if (!robe) return undefined; const r = ROBES[sp]?.find((x) => x.id === robe); if (!r?.model || (r.sex && r.sex !== sex)) return undefined; return { key: r.model, morph: r.morph };
}
export const robeFile = (dir: string) => `models/${dir}/${dir}_baseColor.ktx2`;
